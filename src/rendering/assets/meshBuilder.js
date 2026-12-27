// Builds flat-shaded, vertex-coloured triangle lists. No Three.js, so assets are testable in Node
// and many objects can be merged into one draw call.
import { PALETTE } from './palette.js';

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const cache = new Map();

/** Palette name to linear RGB, which is what vertex colours expect. */
function rgb(name) {
  if (!cache.has(name)) {
    const hex = PALETTE[name];
    if (hex === undefined) throw new Error(`Unknown palette colour "${name}"`);
    cache.set(name, [16, 8, 0].map((shift) => toLinear(((hex >> shift) & 255) / 255)));
  }
  return cache.get(name);
}

const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (v) => {
  const length = Math.hypot(...v);
  return length > 1e-9 ? v.map((n) => n / length) : null;
};

const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_VERTICES = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI],
  [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(normalize);
const ICO_FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4],
  [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8],
  [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

export class MeshBuilder {
  positions = [];
  normals = [];
  colors = [];
  frame = { x: 0, y: 0, z: 0, yaw: 0, cos: 1, sin: 0 };

  get triangleCount() {
    return this.positions.length / 9;
  }

  /** Draws in a local frame offset by (x, y, z) and turned by `yaw`. Frames nest. */
  at(x, y, z, yaw, draw) {
    const parent = this.frame;
    const [px, py, pz] = this.toWorld([x, y, z]);
    const total = parent.yaw + yaw;
    this.frame = { x: px, y: py, z: pz, yaw: total, cos: Math.cos(total), sin: Math.sin(total) };
    draw(this);
    this.frame = parent;
  }

  toWorld([x, y, z]) {
    const f = this.frame;
    return [f.x + x * f.cos + z * f.sin, f.y + y, f.z - x * f.sin + z * f.cos];
  }

  /** Counter-clockwise seen from the visible side. */
  triangle(a, b, c, color) {
    const points = [this.toWorld(a), this.toWorld(b), this.toWorld(c)];
    const normal = normalize(cross(subtract(points[1], points[0]), subtract(points[2], points[0])));
    if (!normal) return;
    const colour = rgb(color);
    for (const point of points) {
      this.positions.push(...point);
      this.normals.push(...normal);
      this.colors.push(...colour);
    }
  }

  quad(a, b, c, d, color) {
    this.triangle(a, b, c, color);
    this.triangle(a, c, d, color);
  }

  /** Box centred on (x, y, z). The underside is omitted: the camera never sees it. */
  box(x, y, z, width, height, depth, color, { yaw = 0, top = color } = {}) {
    this.at(x, y, z, yaw, () => {
      const [w, h, d] = [width / 2, height / 2, depth / 2];
      this.quad([w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d], color);
      this.quad([-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d], color);
      this.quad([-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d], color);
      this.quad([w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d], color);
      this.quad([-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d], top);
    });
  }

  /** Horizontal rectangle facing up. */
  flat(x, y, z, width, depth, color, yaw = 0) {
    this.at(x, y, z, yaw, () => {
      const [w, d] = [width / 2, depth / 2];
      this.quad([-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d], color);
    });
  }

  /** Tapered prism between two points; `r1 = 0` makes a cone. */
  tube(from, to, r0, r1, sides, color, { turn = 0 } = {}) {
    const axis = normalize(subtract(to, from));
    const u = normalize(cross(Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], axis));
    const v = cross(axis, u);
    const ring = (centre, radius, i) => {
      const angle = turn + (i / sides) * Math.PI * 2;
      return centre.map((n, k) => n + (u[k] * Math.cos(angle) + v[k] * Math.sin(angle)) * radius);
    };
    for (let i = 0; i < sides; i += 1) {
      const a = ring(from, r0, i);
      const b = ring(from, r0, i + 1);
      const c = ring(to, r1, i + 1);
      const d = ring(to, r1, i);
      this.quad(a, b, c, d, color);
      this.triangle(to, d, c, color);
      this.triangle(from, b, a, color);
    }
  }

  /** Upright cylinder or cone standing on height `y`. */
  cylinder(x, y, z, r0, r1, height, sides, color, options) {
    this.tube([x, y, z], [x, y + height, z], r0, r1, sides, color, options);
  }

  /** Pitched roof with its ridge along X, sitting on height `y`. */
  gable(x, y, z, width, depth, rise, color, endColor) {
    const [w, d] = [width / 2, depth / 2];
    const sw = [x - w, y, z + d];
    const se = [x + w, y, z + d];
    const ne = [x + w, y, z - d];
    const nw = [x - w, y, z - d];
    const west = [x - w, y + rise, z];
    const east = [x + w, y + rise, z];
    this.quad(sw, se, east, west, color);
    this.quad(ne, nw, west, east, color);
    this.triangle(se, ne, east, endColor);
    this.triangle(nw, sw, west, endColor);
  }

  /** Lumpy icosahedron for foliage and rubble. */
  blob(x, y, z, rx, ry, rz, color, seed = 0) {
    const vertex = (i) => {
      const wobble = 0.82 + 0.3 * Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233));
      const [vx, vy, vz] = ICO_VERTICES[i];
      return [x + vx * rx * wobble, y + vy * ry * wobble, z + vz * rz * wobble];
    };
    for (const [a, b, c] of ICO_FACES) this.triangle(vertex(a), vertex(b), vertex(c), color);
  }
}

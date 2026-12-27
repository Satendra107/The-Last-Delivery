import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMERA } from '../src/config/camera.js';
import { VAN } from '../src/config/vehicle.js';
import { buildEntity, composeScene } from '../src/rendering/assets/composeScene.js';
import { MeshBuilder } from '../src/rendering/assets/meshBuilder.js';
import { collidersFor } from '../src/world/colliders.js';
import { WORLD } from '../src/world/layout.js';
import { insideRect, touchesSolid } from '../src/world/placement.js';
import { isAlongX, sidewalks } from '../src/world/roads.js';

const scene = composeScene(WORLD);
const describe = (s) => `${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`;

// --- Drivability ---------------------------------------------------------------------------

const CELL = 0.5;
const CLEARANCE = VAN.size.width / 2 + 0.2;
const { minX, maxX, minZ, maxZ } = WORLD.bounds;
const columns = Math.round((maxX - minX) / CELL);
const rows = Math.round((maxZ - minZ) / CELL);
const index = (x, z) => Math.floor((z - minZ) / CELL) * columns + Math.floor((x - minX) / CELL);

/** Cells where the van's centre can be without touching anything. */
function freeCells() {
  const free = new Uint8Array(columns * rows).fill(1);
  for (const solid of WORLD.solids) {
    const reach =
      (solid.shape === 'cylinder' ? solid.radius : Math.hypot(solid.width, solid.depth) / 2) +
      CLEARANCE;
    for (let z = Math.max(minZ, solid.z - reach); z < Math.min(maxZ, solid.z + reach); z += CELL) {
      for (let x = Math.max(minX, solid.x - reach); x < Math.min(maxX, solid.x + reach); x += CELL) {
        const i = index(x, z);
        const cx = minX + ((i % columns) + 0.5) * CELL;
        const cz = minZ + (Math.floor(i / columns) + 0.5) * CELL;
        if (touchesSolid(cx, cz, CLEARANCE, solid)) free[i] = 0;
      }
    }
  }
  return free;
}

function flood(free, start) {
  const seen = new Uint8Array(free.length);
  const queue = [start];
  seen[start] = 1;
  while (queue.length) {
    const i = queue.pop();
    for (const next of [i - 1, i + 1, i - columns, i + columns]) {
      if (next >= 0 && next < free.length && free[next] && !seen[next]) {
        seen[next] = 1;
        queue.push(next);
      }
    }
  }
  return seen;
}

/** Sample points across a road, one cross-section per metre. */
function crossSections(road) {
  const alongX = isAlongX(road);
  const length = alongX ? road.width : road.depth;
  const width = alongX ? road.depth : road.width;
  const sections = [];
  for (let a = -length / 2 + 1.5; a < length / 2 - 1.5; a += 1) {
    const points = [];
    for (let c = -width / 2 + 0.25; c < width / 2; c += CELL) {
      points.push(alongX ? [road.x + a, road.z + c] : [road.x + c, road.z + a]);
    }
    sections.push(points);
  }
  return sections;
}

test('the whole road network can be driven from the garage without leaving the road', () => {
  const free = freeCells();
  assert.ok(free[index(WORLD.spawn.x, WORLD.spawn.z)], 'spawn is clear');
  // Restrict to roads plus the forecourt the van starts on.
  const forecourt = { x: -19, z: -10, width: 8, depth: 9 };
  for (let i = 0; i < free.length; i += 1) {
    const x = minX + ((i % columns) + 0.5) * CELL;
    const z = minZ + (Math.floor(i / columns) + 0.5) * CELL;
    if (![forecourt, ...WORLD.roads].some((r) => insideRect(x, z, r))) free[i] = 0;
  }
  const seen = flood(free, index(WORLD.spawn.x, WORLD.spawn.z));
  for (const road of WORLD.roads) {
    for (const points of crossSections(road)) {
      assert.ok(points.some(([x, z]) => seen[index(x, z)]), `${road.name} cut off near ${points[0]}`);
    }
  }
});

test('every road keeps at least 4 m clear past each hazard', () => {
  for (const road of WORLD.roads) {
    for (const points of crossSections(road)) {
      let run = 0;
      let widest = 0;
      for (const [x, z] of points) {
        run = WORLD.solids.some((s) => touchesSolid(x, z, 0, s)) ? 0 : run + CELL;
        widest = Math.max(widest, run);
      }
      assert.ok(widest >= 4, `${road.name} only ${widest} m clear near ${points[0]}`);
    }
  }
});

// --- Placement -----------------------------------------------------------------------------

function corners(s, shrink) {
  const half = s.shape === 'cylinder' ? [s.radius, s.radius] : [s.width / 2, s.depth / 2];
  const [w, d] = half.map((h) => h - shrink);
  const cos = Math.cos(s.yaw);
  const sin = Math.sin(s.yaw);
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [
    s.x + x * cos + z * sin,
    s.z - x * sin + z * cos,
  ]);
}

/** Separating-axis test for two rotated rectangles. */
function overlap(a, b) {
  const [p, q] = [corners(a, 0.03), corners(b, 0.03)];
  for (const shape of [p, q]) {
    for (let i = 0; i < 2; i += 1) {
      const axis = [shape[i + 1][0] - shape[i][0], shape[i + 1][1] - shape[i][1]];
      const project = (points) => points.map(([x, z]) => x * axis[0] + z * axis[1]);
      const [u, v] = [project(p), project(q)];
      if (Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)) return false;
    }
  }
  return true;
}

test('solid objects do not intersect each other', () => {
  const linear = (s) => s.kind === 'fence' || s.kind === 'wall';
  const problems = [];
  WORLD.solids.forEach((a, i) => {
    for (const b of WORLD.solids.slice(i + 1)) {
      if (a.entity === b.entity || (linear(a) && linear(b))) continue;
      if (overlap(a, b)) problems.push(`${describe(a)} x ${describe(b)}`);
    }
  });
  assert.deepEqual(problems, []);
});

test('only deliberate hazards are on the road', () => {
  const problems = [];
  for (const solid of WORLD.solids.filter((s) => !s.onRoad)) {
    for (const road of WORLD.roads) {
      const asSolid = { ...road, shape: 'box', yaw: 0 };
      if (overlap(solid, asSolid)) problems.push(`${describe(solid)} on ${road.name}`);
    }
  }
  assert.deepEqual(problems, []);
});

test('buildings do not spill onto the pavement', () => {
  const buildings = new Set(['house', 'shop', 'garage', 'factory', 'warehouse', 'ruin', 'clockTower']);
  for (const solid of WORLD.solids.filter((s) => buildings.has(s.kind))) {
    for (const walk of sidewalks()) {
      assert.ok(!overlap(solid, { ...walk, shape: 'box', yaw: 0 }), describe(solid));
    }
  }
});

// --- Collision matches what you see --------------------------------------------------------

/** Points spread over the surface of a mesh, within the van's height band. */
function surfacePoints(mesh, spacing = 0.25) {
  const points = [];
  const p = mesh.positions;
  for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((o) => p.slice(i + o, i + o + 3));
    const longest = Math.max(...[[a, b], [b, c], [c, a]].map(([u, v]) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])));
    const n = Math.max(1, Math.ceil(longest / spacing));
    for (let u = 0; u <= n; u += 1) {
      for (let v = 0; v <= n - u; v += 1) {
        const point = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * u + (c[k] - a[k]) * v) / n);
        if (point[1] > 0.45 && point[1] < 2) points.push(point);
      }
    }
  }
  return points;
}

test('nothing visible at van height sticks out of its collider', () => {
  const problems = new Set();
  for (const entity of WORLD.entities) {
    const mesh = new MeshBuilder();
    buildEntity(mesh, entity);
    const parts = collidersFor(entity);
    for (const [x, , z] of surfacePoints(mesh)) {
      if (!parts.some((s) => touchesSolid(x, z, 0.36, s))) {
        problems.add(describe(entity));
        break;
      }
    }
  }
  assert.deepEqual([...problems], []);
});

test('no invisible walls: each collider is filled by its mesh', () => {
  const problems = new Set();
  for (const entity of WORLD.entities) {
    const mesh = new MeshBuilder();
    buildEntity(mesh, entity);
    const points = surfacePoints(mesh);
    for (const part of collidersFor(entity)) {
      const cos = Math.cos(part.yaw);
      const sin = Math.sin(part.yaw);
      const local = points
        .filter(([x, , z]) => touchesSolid(x, z, 0.36, part))
        .map(([x, , z]) => [(x - part.x) * cos - (z - part.z) * sin, (x - part.x) * sin + (z - part.z) * cos]);
      const size = part.shape === 'cylinder' ? [part.radius * 2, part.radius * 2] : [part.width, part.depth];
      size.forEach((expected, axis) => {
        const values = local.map((v) => v[axis]);
        const actual = values.length
          ? values.reduce((m, v) => Math.max(m, v), -Infinity) - values.reduce((m, v) => Math.min(m, v), Infinity)
          : 0;
        if (actual < expected * 0.75) problems.add(`${describe(entity)}: ${actual.toFixed(2)} of ${expected}`);
      });
    }
  }
  assert.deepEqual([...problems], []);
});

// --- Camera readability --------------------------------------------------------------------

function hits(origin, direction, triangle) {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = triangle;
  const e1 = [bx - ax, by - ay, bz - az];
  const e2 = [cx - ax, cy - ay, cz - az];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const h = cross(direction, e2);
  const det = dot(e1, h);
  if (Math.abs(det) < 1e-9) return false;
  const s = [origin[0] - ax, origin[1] - ay, origin[2] - az];
  const u = dot(s, h) / det;
  if (u < 0 || u > 1) return false;
  const q = cross(s, e1);
  const v = dot(direction, q) / det;
  return v >= 0 && u + v <= 1 && dot(e2, q) / det > 0;
}

test('buildings and props hide very little of the road from the camera', (t) => {
  const { azimuth, elevation } = CAMERA;
  const toCamera = [
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
    Math.cos(elevation) * Math.cos(azimuth),
  ];
  const triangles = [];
  for (const chunk of scene.chunks) {
    for (let i = 0; i < chunk.positions.length; i += 9) {
      const tri = chunk.positions.slice(i, i + 9);
      if (Math.max(tri[1], tri[4], tri[7]) > 1.2) triangles.push(tri);
    }
  }
  let total = 0;
  let hidden = 0;
  for (const road of WORLD.roads) {
    for (const points of crossSections(road).filter((_, i) => i % 3 === 0)) {
      for (const [x, z] of [points[3], points[Math.floor(points.length / 2)], points.at(-4)]) {
        total += 1;
        if (triangles.some((tri) => hits([x, 1.2, z], toCamera, tri))) hidden += 1;
      }
    }
  }
  t.diagnostic(`${((100 * hidden) / total).toFixed(1)}% of ${total} road points hidden`);
  assert.ok(hidden / total < 0.05);
});

// --- Geometry and budget -------------------------------------------------------------------

test('primitives face outward, so back-face culling does not hollow them out', () => {
  const outward = (draw, centre) => {
    const mesh = new MeshBuilder();
    draw(mesh);
    for (let i = 0; i < mesh.positions.length; i += 9) {
      const middle = [0, 1, 2].map((k) => (mesh.positions[i + k] + mesh.positions[i + 3 + k] + mesh.positions[i + 6 + k]) / 3);
      const facing = [0, 1, 2].reduce((sum, k) => sum + mesh.normals[i + k] * (middle[k] - centre[k]), 0);
      assert.ok(facing > 0, `triangle ${i / 9}`);
    }
  };
  outward((m) => m.box(1, 1, 1, 2, 2, 2, 'brick', { yaw: 0.7 }), [1, 1, 1]);
  outward((m) => m.cylinder(0, 0, 0, 1, 0.5, 2, 8, 'brick'), [0, 1, 0]);
  outward((m) => m.tube([0, 0, 0], [3, 1, 2], 0.4, 0.4, 6, 'brick'), [1.5, 0.5, 1]);
  outward((m) => m.blob(0, 0, 0, 1, 1, 1, 'brick', 3), [0, 0, 0]);
  outward((m) => m.gable(0, 0, 0, 4, 3, 1, 'brick', 'brick'), [0, 0.2, 0]);
});

test('geometry is well formed and within budget', (t) => {
  const meshes = [scene.ground, ...scene.chunks, ...scene.instances.map((g) => g.prototype)];
  for (const mesh of meshes) {
    assert.ok(mesh.positions.every(Number.isFinite));
    assert.equal(mesh.positions.length, mesh.normals.length);
    assert.equal(mesh.positions.length, mesh.colors.length);
  }
  const triangles =
    scene.ground.triangleCount +
    scene.chunks.reduce((sum, c) => sum + c.triangleCount, 0) +
    scene.instances.reduce((sum, g) => sum + g.prototype.triangleCount * g.items.length, 0);
  const batches = 1 + scene.chunks.length + scene.instances.length;
  t.diagnostic(`${triangles} triangles, ${batches} environment batches, ${WORLD.solids.length} colliders`);
  assert.ok(triangles < 200_000);
  assert.ok(batches <= 45);
});

test('both districts are populated and the spawn faces open ground', () => {
  const count = (kind, west) => WORLD.entities.filter((e) => e.kind === kind && e.x < 0 === west).length;
  assert.ok(count('house', true) >= 12 && count('shop', true) >= 5 && count('garage', true) === 1);
  assert.ok(count('warehouse', false) >= 3 && count('container', false) >= 6 && count('factory', false) === 1);
  for (const solid of WORLD.solids) {
    assert.ok(!touchesSolid(WORLD.spawn.x, WORLD.spawn.z + 4, 1.5, solid), describe(solid));
  }
});

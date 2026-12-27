// Warehouses, the foundry, yard equipment and rail stock.
import { signText } from './signText.js';

/** Creepers spreading along the foot of a south-facing wall and climbing in places. */
function creepers(m, x0, z, count, height, seed) {
  for (let i = 0; i < count; i += 1) {
    const y = 0.35 + (i % 4) * (height / 7);
    m.blob(x0 + i * 0.42, y, z, 0.5, 0.45 + (i % 3) * 0.12, 0.2, i % 2 ? 'ivy' : 'leafDark', seed + i);
  }
}

/** Vertical ribs that suggest corrugated sheeting on the two visible faces. */
function ribs(m, w, d, h, color) {
  for (let x = -w / 2 + 1.2; x < w / 2 - 0.6; x += 2) m.box(x, h / 2, d / 2 + 0.04, 0.18, h, 0.08, color);
  for (let z = -d / 2 + 1.2; z < d / 2 - 0.6; z += 2) m.box(w / 2 + 0.04, h / 2, z, 0.08, h, 0.18, color);
}

export function warehouse(m, e) {
  const { width: w, depth: d, height: h, wall, dock } = e;
  const front = d / 2;
  m.box(0, h / 2, 0, w, h, d, wall);
  ribs(m, w, d, h, 'steel');
  m.gable(0, h, 0, w + 0.6, d + 0.6, 1.5, 'roofFlat', wall);
  for (let x = -w / 2 + 4; x < w / 2 - 3; x += 7) m.box(x, h + 1, 0, 1.4, 1.2, 1.4, 'steel');

  const doors = w > 20 ? [-0.27, 0.03, 0.32] : [-0.22, 0.22];
  const sill = dock ? 1.1 : 0;
  doors.forEach((at, i) => {
    const x = at * w;
    m.box(x, sill + 1.7, front + 0.1, 3.6, 3.4, 0.08, i === 1 ? 'dark' : 'steelBlue');
    m.box(x, sill + 3.55, front + 0.16, 4, 0.3, 0.12, 'yellow');
  });
  if (dock) {
    m.box(0, 0.55, front + 1, w * 0.8, 1.1, 2, 'concrete', { top: 'curb' });
    for (let x = -w * 0.36; x <= w * 0.36; x += w * 0.18) m.box(x, 0.7, front + 2.05, 0.6, 0.5, 0.14, 'dark');
  }
  m.box(-w * 0.3, h * 0.75, front + 0.1, 3.4, 1.4, 0.04, 'rust');
  if (!dock) creepers(m, -w / 2 + 0.6, front + 0.06, 9, h, 21);
  for (const at of [-0.38, 0.14]) m.box(w * at, h - 0.9, front + 0.09, 0.5, 1.8, 0.03, 'rust');
}

export function factory(m, e) {
  const { width: w, depth: d, height: h, sign } = e;
  m.box(0, h / 2, 0, w, h, d, 'brick');
  // Saw-tooth roof with north lights
  const bays = 4;
  const bay = w / bays;
  for (let i = 0; i < bays; i += 1) {
    const x0 = -w / 2 + i * bay;
    const x1 = x0 + bay;
    const low = h;
    const high = h + 2.2;
    m.quad([x0, low, d / 2], [x1, high, d / 2], [x1, high, -d / 2], [x0, low, -d / 2], 'roofSlate');
    m.quad([x1, low, d / 2], [x1, low, -d / 2], [x1, high, -d / 2], [x1, high, d / 2], 'glass');
    m.triangle([x0, low, d / 2], [x1, low, d / 2], [x1, high, d / 2], 'brick');
    m.triangle([x1, low, -d / 2], [x0, low, -d / 2], [x1, high, -d / 2], 'brick');
  }
  for (let x = -w / 2 + 2.2; x < w / 2 - 1; x += 3.6) m.box(x, 5, d / 2 + 0.04, 2, 2.4, 0.06, 'glass');
  for (let z = -d / 2 + 2.2; z < d / 2 - 1; z += 3.6) m.box(w / 2 + 0.04, 5, z, 0.06, 2.4, 2, 'glass');
  m.box(-w * 0.25, 1.7, d / 2 + 0.05, 3.4, 3.4, 0.1, 'steelBlue');
  m.tube([w / 2 + 0.2, 3, -d / 2], [w / 2 + 0.2, 3, d / 2], 0.18, 0.18, 6, 'rust');
  creepers(m, w / 2 - 4.5, d / 2 + 0.06, 9, h, 31);
  if (sign) {
    m.box(w * 0.18, 2.9, d / 2 + 0.1, sign.length * 1.1 + 0.6, 1.5, 0.12, 'dark');
    signText(m, sign, w * 0.18, 2.9, d / 2 + 0.22, 0.25, 'white');
  }
}

export function chimney(m, e) {
  const { radius: r, height: h } = e;
  m.cylinder(0, 0, 0, r, r * 0.72, h, 10, 'brick');
  const radiusAt = (y) => r - (r * 0.28 * y) / h;
  for (const [y, colour] of [[h - 3.6, 'white'], [h - 2.4, 'red'], [h - 1.2, 'white']]) {
    m.cylinder(0, y, 0, radiusAt(y) + 0.05, radiusAt(y + 1.2) + 0.05, 1.2, 10, colour);
  }
  m.cylinder(0, h, 0, r * 0.8, r * 0.8, 0.3, 10, 'dark');
}

export function tank(m, e) {
  const { radius: r, height: h } = e;
  m.cylinder(0, 0, 0, r, r, h, 12, 'sheet');
  m.cylinder(0, h, 0, r, 0, r * 0.35, 12, 'steel');
  for (const y of [0.25, h * 0.55, h - 0.25]) m.cylinder(0, y, 0, r + 0.06, r + 0.06, 0.16, 12, 'rust');
  for (const x of [-0.35, 0.35]) m.box(x, h / 2, r + 0.08, 0.08, h, 0.08, 'dark');
  for (let y = 0.5; y < h; y += 0.5) m.box(0, y, r + 0.08, 0.7, 0.06, 0.06, 'dark');
}

export function waterTower(m) {
  for (const x of [-2.2, 2.2]) {
    for (const z of [-2.2, 2.2]) m.cylinder(x, 0, z, 0.28, 0.22, 10, 6, 'steel');
  }
  for (const y of [4, 8]) {
    for (const s of [-2.2, 2.2]) {
      m.box(0, y, s, 4.4, 0.18, 0.18, 'steel');
      m.box(s, y, 0, 0.18, 0.18, 4.4, 'steel');
    }
  }
  m.cylinder(0, 10, 0, 3.2, 3.2, 4, 10, 'rust');
  m.cylinder(0, 14, 0, 3.4, 0, 1.6, 10, 'roofSlate');
}

export function crane(m, e) {
  const [w, d] = [e.span / 2, e.depth / 2];
  for (const x of [-w, w]) {
    for (const z of [-d, d]) {
      m.box(x, 4.25, z, 0.8, 8.5, 0.8, 'yellow');
      m.box(x, 0.3, z, 0.9, 0.6, 0.9, 'dark');
    }
    m.box(x, 8.7, 0, 0.8, 0.5, e.depth + 0.8, 'yellow');
  }
  for (const z of [-d, d]) m.box(0, 9.2, z, e.span + 1.6, 0.6, 0.5, 'yellow');
  m.box(-3, 9.7, 0, 2.4, 0.8, e.depth + 1, 'rust');
  m.box(-3, 7.3, 0, 0.08, 3.8, 0.08, 'dark');
  m.box(-3, 5.3, 0, 0.5, 0.5, 0.5, 'dark');
}

export function container(m, e) {
  const { color, stack } = e;
  for (let level = 0; level < stack; level += 1) {
    const y = level * 2.6;
    const colour = level % 2 ? 'containerGrey' : color;
    m.box(0, y + 1.3, 0, 12, 2.56, 2.6, colour);
    for (let x = -5.4; x <= 5.4; x += 0.9) m.box(x, y + 1.3, 1.33, 0.22, 2.3, 0.06, colour);
    for (const z of [-0.62, 0.62]) m.box(6.02, y + 1.3, z, 0.05, 2.3, 1.15, 'steel');
  }
}

export function machine(m, e) {
  const { width: w, depth: d } = e;
  m.box(0, 0.25, 0, w, 0.5, d, 'dark');
  m.box(-w * 0.18, 1.3, 0, w * 0.55, 1.6, d * 0.8, 'olive');
  m.cylinder(w * 0.28, 0.5, -d * 0.18, d * 0.22, d * 0.22, 1.7, 8, 'rust');
  m.box(w * 0.26, 1, d * 0.24, w * 0.3, 1, d * 0.3, 'steel');
  m.tube([-w * 0.1, 2.1, 0], [w * 0.28, 2.3, -d * 0.18], 0.14, 0.14, 5, 'steel');
}

export function wagon(m, e) {
  m.box(0, 0.95, 0, 2.6, 0.35, 11, 'dark');
  m.box(0, 2.3, 0, 3, 2.4, 10.6, e.color);
  m.box(0, 3.55, 0, 3.1, 0.18, 10.8, 'roofFlat');
  for (let z = -4.6; z <= 4.6; z += 1.15) m.box(1.53, 2.3, z, 0.06, 2.3, 0.14, 'steel');
  m.box(1.56, 2.15, 0, 0.06, 2.1, 2.2, 'rust');
  for (const z of [-3.9, -2.7, 2.7, 3.9]) {
    for (const x of [-1.15, 1.15]) m.tube([x - 0.14, 0.5, z], [x + 0.14, 0.5, z], 0.48, 0.48, 8, 'dark');
  }
}

// What Old Town gains at each restoration stage. Pure geometry laid over the existing
// buildings: nothing is rebuilt and nothing here is solid. Level 0 is always shown.
import { houseShape, roofHole } from './buildings.js';
import { MeshBuilder } from './meshBuilder.js';
import { signText } from './signText.js';

const LEVELS = [0, 1, 2, 3];

// Buildings brought back to life at each stage, by their position in the layout.
const HOMES = {
  1: [[-61, -48], [-49.5, -47.5]],
  2: [[-99, 14], [-87, 14.5], [-23, 50.5]],
  3: [[-99, -48], [-87, -47.5], [-99, 43], [-87, 43.5], [-11, 51], [-21, -47]],
};
const SHOPS = {
  1: [[-84, -16.5]], // clinic
  2: [[-101, -16], [-24, 14.5], [-61.5, 16.5]], // food, diner, mart
  3: [[-92, -16], [-12.5, 14.5]],
};
const GARDENS = {
  2: [[-61, -41], [-49.5, -41], [-99, 21], [-87, 21]],
  3: [[-99, -41], [-87, -41], [-99, 50], [-87, 50]],
};
const PEOPLE = {
  1: [[-55, -14], [-63, -20], [-80, -10.5]],
  2: [[-52.5, -19], [-56, -21.5], [-44, 12.5], [-96, -9.5], [-19, 21]],
  3: [[-50, -13], [-64, -13], [-58, -12], [-94.5, 21], [-55, -38.5], [-15, -37]],
};

function lamp(solid, glow, x, z, lamps) {
  lamps.push({ x, z });
  solid.cylinder(x, 0, z, 0.1, 0.07, 3, 5, 'dark');
  solid.box(x, 3.32, z, 0.6, 0.1, 0.6, 'dark');
  glow.box(x, 3.05, z, 0.38, 0.42, 0.38, 'glow');
}

function litWindow(glow, x, y, z, width) {
  glow.box(x, y, z, width, 1.08, 0.04, 'glow');
  glow.box(x, y, z + 0.03, 0.08, 1.08, 0.02, 'door');
  glow.box(x, y, z + 0.03, width, 0.08, 0.02, 'door');
}

function home(solid, glow, e) {
  const { width: w, depth: d, height: h, roof } = e;
  const { seed, rise, holed } = houseShape(e);
  solid.at(e.x, 0, e.z, e.yaw ?? 0, (m) => {
    if (holed) roofHole(m, -w * 0.2, h, d + 0.9, rise, 1, roof, 0.08); // patched
    const doorX = (seed % 2 ? -1 : 1) * w * 0.18;
    m.box(doorX, 0.06, d / 2 + 0.6, 1.5, 0.12, 0.9, 'curb'); // swept step
    for (const side of [-1, 1]) {
      m.box(side * w * 0.32, 0.96, d / 2 + 0.22, 1.3, 0.2, 0.28, 'wood');
      m.blob(side * w * 0.32, 1.12, d / 2 + 0.24, 0.55, 0.2, 0.18, side > 0 ? 'awningRed' : 'yellow', seed);
    }
  });
  glow.at(e.x, 0, e.z, e.yaw ?? 0, (m) => {
    for (const side of [-1, 1]) litWindow(m, side * w * 0.32, 1.7, d / 2 + 0.13, 1.14);
    if (h > 4) for (const side of [-1, 1]) litWindow(m, side * w * 0.25, h - 0.95, d / 2 + 0.13, 0.94);
  });
}

function openShop(solid, glow, e) {
  const { width: w, depth: d } = e;
  const front = d / 2;
  glow.at(e.x, 0, e.z, e.yaw ?? 0, (m) => {
    m.box(-w * 0.12, 1.35, front + 0.16, w * 0.54, 1.85, 0.04, 'glow');
    m.box(w * 0.32, 1.65, front + 0.09, 0.8, 0.8, 0.04, 'glow');
  });
  solid.at(e.x, 0, e.z, e.yaw ?? 0, (m) => {
    m.box(-w * 0.12, 1.35, front + 0.2, 0.1, 1.85, 0.04, 'door');
    m.box(-w * 0.12, 0.75, front + 0.2, w * 0.54, 0.1, 0.04, 'door');
    for (let i = 0; i < 3; i += 1) {
      const x = -w * 0.34 + i * 0.75;
      m.box(x, 0.25, front + 0.75, 0.62, 0.5, 0.55, 'wood');
      m.blob(x, 0.55, front + 0.75, 0.25, 0.14, 0.2, ['awningRed', 'yellow', 'leaf'][i], i);
    }
  });
}

function garden(solid, x, z, flowers) {
  for (let row = -1; row <= 1; row += 1) {
    solid.box(x, 0.12, z + row * 1.4, 7.6, 0.2, 0.7, 'soil');
    for (let i = 0; i < 8; i += 1) {
      const px = x - 3.3 + i * 0.94;
      solid.blob(px, 0.34, z + row * 1.4, 0.28, 0.24, 0.28, i % 3 ? 'bush' : 'leaf', i + row + 3);
      if (flowers && i % 2) {
        solid.blob(px, 0.6, z + row * 1.4, 0.14, 0.12, 0.14, ['awningRed', 'yellow', 'white'][(i + row + 3) % 3], i);
      }
    }
  }
}

function stall(solid, x, z, awning) {
  solid.box(x, 0.5, z, 2.6, 1, 1.1, 'wood');
  for (const side of [-1.2, 1.2]) solid.box(x + side, 1.3, z - 0.45, 0.12, 2.6, 0.12, 'wood');
  for (let i = 0; i < 6; i += 1) {
    solid.box(x - 1.25 + i * 0.5, 2.55, z, 0.5, 0.12, 1.5, i % 2 ? 'white' : awning);
  }
  for (let i = 0; i < 4; i += 1) {
    solid.blob(x - 0.9 + i * 0.6, 1.14, z + 0.1, 0.22, 0.18, 0.22, i % 2 ? 'orange' : 'leaf', i);
  }
}

function noticeBoard(solid, x, z) {
  for (const side of [-1.3, 1.3]) solid.box(x + side, 0.9, z, 0.16, 1.8, 0.16, 'wood');
  solid.box(x, 1.75, z, 2.9, 1.1, 0.14, 'dark');
  signText(solid, 'TOWN', x, 1.75, z + 0.12, 0.13, 'white');
  solid.box(x, 2.4, z, 3.1, 0.14, 0.45, 'roofRed');
}

function bunting(solid, x0, x1, z, height) {
  const count = Math.round(x1 - x0);
  for (const x of [x0, x1]) solid.cylinder(x, 0, z, 0.08, 0.06, height + 0.2, 5, 'wood');
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const x = x0 + (x1 - x0) * t;
    const y = height - Math.sin(t * Math.PI) * 0.7;
    const colour = ['awningRed', 'yellow', 'awningBlue', 'white'][i % 4];
    solid.triangle([x - 0.3, y, z], [x, y - 0.6, z], [x + 0.3, y, z], colour);
    solid.triangle([x + 0.3, y, z], [x, y - 0.6, z], [x - 0.3, y, z], colour); // back face
  }
}

/** A survivor's body and head; `coat` is a palette colour. Limbs are separate so they can move. */
export function survivor(coat) {
  const m = new MeshBuilder();
  m.box(0, 1.03, 0, 0.56, 0.68, 0.34, coat);
  m.blob(0, 1.58, 0, 0.22, 0.24, 0.22, 'skin', 1);
  m.blob(0, 1.74, -0.03, 0.22, 0.14, 0.22, 'wood', 3);
  return m;
}

/** A leg or arm hanging from its joint at the origin. */
export function limb(width, length, color) {
  const m = new MeshBuilder();
  m.box(0, -length / 2, 0, width, length, width + 0.04, color);
  return m;
}

export const COATS = ['awningRed', 'awningBlue', 'olive'];

/**
 * `entities` is the world layout; `board` the settlement's notice-board spot.
 * Returns one { level, solid, glow } layer per level, plus who stands and what smokes where.
 */
export function buildRestoration(entities, board) {
  const find = (kind, [x, z]) => entities.find((e) => e.kind === kind && e.x === x && e.z === z);
  const layers = LEVELS.map((level) => ({ level, solid: new MeshBuilder(), glow: new MeshBuilder() }));
  const chimneys = [];
  const lamps = [];

  for (const { level, solid, glow } of layers) {
    for (const at of HOMES[level] ?? []) {
      const e = find('house', at);
      if (!e) continue; // the building was moved in the layout: skip it rather than float
      home(solid, glow, e);
      chimneys.push({ level, x: e.x + e.width * 0.28, y: e.height + 2.4, z: e.z - e.depth * 0.2 });
    }
    for (const at of SHOPS[level] ?? []) {
      const e = find('shop', at);
      if (e) openShop(solid, glow, e);
    }
    for (const [x, z] of GARDENS[level] ?? []) garden(solid, x, z, level === 3);
  }

  const [base, one, two, three] = layers;
  const atOne = { push: (p) => lamps.push({ ...p, level: 1 }) };
  const atTwo = { push: (p) => lamps.push({ ...p, level: 2 }) };
  noticeBoard(base.solid, board.x, board.z - 2.6);

  for (const [x, z] of [[-64.8, -8.6], [-53, -23], [-44, -15]]) lamp(one.solid, one.glow, x, z, atOne);
  lamp(one.solid, one.glow, -81, -9.5, atOne);

  stall(two.solid, -53, -16, 'awningRed');
  stall(two.solid, -55.5, -23, 'awningGreen');
  lamp(two.solid, two.glow, -43, 8, atTwo);
  lamp(two.solid, two.glow, -29, 21, atTwo);
  // Workshop bench beside the board
  two.solid.box(board.x - 3.4, 0.55, board.z - 2.4, 1.8, 0.16, 0.9, 'wood');
  for (const x of [-0.7, 0.7]) two.solid.box(board.x - 3.4 + x, 0.25, board.z - 2.4, 0.14, 0.5, 0.7, 'dark');
  two.solid.box(board.x - 3.7, 0.8, board.z - 2.4, 0.7, 0.35, 0.4, 'red');

  bunting(three.solid, -66.5, -52.5, -13, 3.6);
  bunting(three.solid, -55, -43.5, -23.8, 3.8);
  // Water back in the fountain
  three.solid.cylinder(-59.5, 0.72, -16.5, 1.86, 1.86, 0.04, 10, 'water');
  three.solid.cylinder(-59.5, 2.2, -16.5, 0.95, 0.95, 0.03, 8, 'water');
  three.glow.cylinder(-59.5, 2.2, -16.5, 0.08, 0.02, 0.8, 5, 'water');

  const people = Object.entries(PEOPLE).flatMap(([level, spots]) =>
    spots.map(([x, z], i) => ({ level: Number(level), x, z, yaw: i * 1.9, variant: i % COATS.length })),
  );

  return { layers, people, chimneys, lamps };
}

// Edges of the city: the boundary wall, background buildings and tree belts.
import { at, createRandom } from '../placement.js';

const EAST = Math.PI / 2;

export const BOUNDS = Object.freeze({ minX: -130, maxX: 130, minZ: -80, maxZ: 80 });

/** Boundary wall in short panels so it batches and culls like everything else. */
function boundaryRun(x1, z1, x2, z2) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.ceil(length / 20);
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return at('wall', x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, {
      yaw: z1 === z2 ? 0 : EAST,
      length: length / count + 0.05,
      height: 1.8,
    });
  });
}

const boundary = [
  ...boundaryRun(BOUNDS.minX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.minZ),
  ...boundaryRun(BOUNDS.minX, BOUNDS.maxZ, BOUNDS.maxX, BOUNDS.maxZ),
  ...boundaryRun(BOUNDS.minX, BOUNDS.minZ, BOUNDS.minX, BOUNDS.maxZ),
  ...boundaryRun(BOUNDS.maxX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.maxZ),
];

// Buildings beyond the outer roads make the streets read as part of a larger city. They sit
// only on the north and west, where they can never stand between the camera and a road.
const background = [
  ...[[-103, 9], [-92, 8], [-64, 10], [-51, 9], [-22, 11]].map(([x, width], i) =>
    at('house', x, -74.2, {
      width,
      depth: 7,
      height: 3.6 + (i % 3) * 0.6,
      wall: ['sand', 'brick', 'blue', 'plaster', 'mauve'][i],
      roof: ['roofRed', 'roofSlate', 'roofMoss'][i % 3],
    }),
  ),
  at('ruin', -79, -74, { width: 8, depth: 7, wall: 'sand' }),
  at('ruin', -37, -74, { width: 9, depth: 7, wall: 'plaster' }),
  ...[-47, -18, 22].map((z, i) =>
    at('house', -123.5, z, {
      yaw: EAST,
      width: 9,
      depth: 7,
      height: 3.6 + i * 0.4,
      wall: ['sage', 'brick', 'sand'][i],
      roof: ['roofSlate', 'roofMoss', 'roofRed'][i],
    }),
  ),
  at('warehouse', 45, -74, { width: 22, depth: 8, height: 6, wall: 'sheet' }),
  at('warehouse', 93, -74, { width: 20, depth: 8, height: 7, wall: 'rust' }),
];

/** Trees in a jittered line; `skip` rejects spots already taken. */
function belt(random, x1, z1, x2, z2, spacing) {
  const count = Math.floor(Math.hypot(x2 - x1, z2 - z1) / spacing);
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return at('tree', x1 + (x2 - x1) * t + random() * 2 - 1, z1 + (z2 - z1) * t + random() * 2 - 1, {
      variant: random() < 0.45 ? 'pine' : 'round',
    });
  });
}

const random = createRandom(7);
export const outskirtTrees = [
  ...belt(random, -127, -77, 127, -77, 7),
  ...belt(random, -127, 77, 127, 77, 5),
  ...belt(random, -114, 70.5, -34, 70.5, 8),
  ...belt(random, 20, 74, 120, 74, 9),
  ...belt(random, -127.5, -70, -127.5, 70, 7),
  ...belt(random, -119.5, 34, -119.5, 62, 7),
  ...belt(random, 126.5, -70, 126.5, 70, 6),
];

export const outskirtEntities = [...boundary, ...background];

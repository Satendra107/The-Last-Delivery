// Old Town: homes with gardens, small shops, the town square and the Greywood Garage.
import { at, fence } from '../placement.js';

const EAST = Math.PI / 2; // turns an object's front (+Z) toward +X, which the camera can see

const house = (x, z, width, wall, roof, extra = {}) =>
  at('house', x, z, { width, depth: 8, height: 3.8, wall, roof, ...extra });
const shop = (x, z, width, wall, awning, extra = {}) =>
  at('shop', x, z, { width, depth: 8.5, height: 4.4, wall, awning, ...extra });

/** Picket fence along a front garden, with a gap for the path. */
const frontFence = (x0, x1, z, gapAt) => [
  fence(x0, z, gapAt - 1.6, z),
  fence(gapAt + 1.6, z, x1, z),
];

const tree = (x, z, variant = 'round') => at('tree', x, z, { variant });

export const oldTownEntities = [
  // Block between North Road and Elm Street
  house(-99, -48, 9, 'brick', 'roofRed'),
  house(-87, -47.5, 8, 'sage', 'roofSlate', { height: 4.6 }),
  ...frontFence(-105, -81, -39, -93),
  fence(-93, -52, -93, -39),
  house(-61, -48, 9, 'sand', 'roofMoss', { height: 3.4 }),
  house(-49.5, -47.5, 8, 'blue', 'roofRed'),
  ...frontFence(-67, -44, -39, -55),
  tree(-103, -42),
  tree(-55, -43, 'pine'),
  at('car', -80.8, -44, { yaw: 0.05, color: 'carBlue' }),

  // Shop row facing Main Street
  shop(-101, -16, 8, 'plaster', 'awningRed', { sign: 'FOOD' }),
  shop(-92, -16, 8.5, 'brick', 'awningGreen', { height: 5.2 }),
  shop(-84, -16.5, 7, 'sand', 'awningBlue', { sign: 'CLINIC' }),
  tree(-103, -23, 'pine'),
  tree(-86, -23),
  at('barrel', -96.4, -21.5),

  // Town square: clock tower and dry fountain
  at('clockTower', -48, -19.5),
  at('fountain', -59.5, -16.5, { radius: 2.4 }),
  at('bench', -59.5, -22.5),
  at('bench', -65.5, -16.5, { yaw: EAST }),
  tree(-65.5, -23),
  tree(-44.8, -10.8),
  tree(-65.8, -10.5, 'pine'),

  // Homes facing Orchard Lane
  house(-99, 14, 9, 'mauve', 'roofSlate'),
  house(-87, 14.5, 8, 'brick', 'roofMoss', { height: 4.4 }),
  ...frontFence(-105, -81, 23.6, -93),
  fence(-93, 10, -93, 23.6),
  tree(-102.5, 20.5),
  tree(-83, 21, 'pine'),

  // Corner mart with a small car park facing Market Street
  shop(-61.5, 16.5, 11, 'sage', 'awningRed', { yaw: EAST, sign: 'MART', height: 4.8 }),
  at('car', -49, 13, { yaw: EAST, color: 'carRust' }),
  at('car', -49.5, 20.5, { yaw: EAST + 0.12, color: 'carWhite' }),
  tree(-44.5, 9.8),

  // Homes facing South Lane
  house(-99, 43, 9, 'sand', 'roofRed', { height: 4.2 }),
  house(-87, 43.5, 8, 'plaster', 'roofSlate'),
  ...frontFence(-105, -81, 52.6, -93),
  fence(-93, 39, -93, 52.6),
  tree(-103, 50),
  tree(-82.5, 49.5, 'pine'),

  // Overgrown park with a collapsed house
  at('ruin', -60, 43.5, { width: 10, depth: 8, wall: 'brick' }),
  at('rubble', -53.2, 41, { radius: 1.5 }),
  at('bench', -47, 51.5),
  tree(-66, 51),
  tree(-50, 45),
  tree(-45, 39.5, 'pine'),
  at('deadTree', -46, 49),

  // Greywood Garage, its forecourt and the yard behind
  at('garage', -18, -23, { width: 15, depth: 10, height: 5 }),
  at('sign', -25.8, -9.4, { text: 'GREYWOOD' }),
  at('fuelPump', -9, -14.5),
  at('fuelPump', -9, -11),
  at('tyres', -27.6, -19.5),
  at('tyres', -27.5, -21.2),
  at('barrel', -8, -20),
  at('barrel', -8, -21.3),
  at('pallets', -8, -25),
  house(-21, -47, 10, 'blue', 'roofMoss'),
  at('car', -10, -36, { yaw: 0.5, color: 'carRust' }),
  at('car', -23, -35.5, { yaw: 1.75, color: 'carGreen' }),
  at('tyres', -15, -33),
  fence(-29, -31, -20, -31, 'chain'),
  tree(-9, -46, 'pine'),
  tree(-27, -53),

  // Shops and car park south of Main Street
  shop(-24, 14.5, 9, 'plaster', 'awningBlue', { sign: 'DINER', width: 10 }),
  shop(-12.5, 14.5, 9, 'brick', 'awningGreen', { height: 5 }),
  at('car', -25, 25, { yaw: 0.02, color: 'carWhite' }),
  at('car', -19, 26, { yaw: -0.08, color: 'carBlue' }),
  at('car', -10.5, 29.5, { yaw: 0.9, color: 'carRust' }),
  tree(-7.5, 22),
  house(-23, 50.5, 9, 'mauve', 'roofRed'),
  house(-11, 51, 8.5, 'sage', 'roofSlate'),
  fence(-29, 45, -6, 45),
  tree(-17, 68),
  tree(-27, 73, 'pine'),
  tree(-9, 71),

  // Road hazards: each leaves a way past
  at('fallenTree', -76, 18, { length: 4, onRoad: true }),
  at('fallenTree', -58, 58, { length: 4, yaw: EAST, onRoad: true }),
  at('car', -38, -46, { yaw: 0.14, color: 'carGreen', onRoad: true }),
  at('car', -92, -3.4, { yaw: EAST - 0.1, color: 'carRust', onRoad: true }),
  at('rubble', -92, -33.4, { radius: 1.3, onRoad: true }),
];

/** Flat ground patches. */
export const oldTownAreas = [
  { type: 'paving', x: -55.25, z: -16.5, width: 25, depth: 16.6 }, // town square
  { type: 'concrete', x: -18, z: -13, width: 23, depth: 10.4 }, // garage forecourt
  { type: 'dirt', x: -18, z: -36, width: 23, depth: 11 }, // scrap yard
  { type: 'concrete', x: -49.5, z: 16.5, width: 13.5, depth: 15 }, // mart car park
  { type: 'concrete', x: -17.5, z: 27, width: 23, depth: 13 }, // shop car park
  ...[
    [-99, -41], [-87, -41], [-61, -41], [-49.5, -41],
    [-99, 21], [-87, 21], [-99, 50], [-87, 50],
  ].map(([x, z]) => ({ type: 'garden', x, z, width: 10, depth: 5 })),
];

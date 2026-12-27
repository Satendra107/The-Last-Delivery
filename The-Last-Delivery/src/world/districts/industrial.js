// Industrial Zone: container yard, foundry, warehouses with loading docks and the truck depot.
import { at, fence } from '../placement.js';

const EAST = Math.PI / 2;

const container = (x, z, color, stack = 1, extra = {}) => at('container', x, z, { color, stack, ...extra });
const chain = (x1, z1, x2, z2) => fence(x1, z1, x2, z2, 'chain');

export const industrialEntities = [
  // Rail line: derelict wagons, kept clear of the three crossings
  at('wagon', 1, -40, { color: 'rust' }),
  at('wagon', 1, -24, { color: 'steelBlue' }),
  at('wagon', 1, 19, { color: 'rust' }),
  at('wagon', 1, 50, { color: 'olive' }),
  ...[-55.5, -7.8, 7.8, 34.5].flatMap((z) => [
    at('crossingPost', -4.4, z),
    at('crossingPost', 6.4, z),
  ]),

  // Sidings between the rail and Depot Road
  at('tank', 11.5, -46, { radius: 3, height: 6 }),
  at('tank', 11.5, -38, { radius: 3, height: 5 }),
  container(11.5, -18, 'containerTeal', 1, { yaw: EAST }),
  at('pallets', 9.5, 13),
  at('pallets', 11.5, 13.4),
  container(11.5, 25, 'containerRed', 1, { yaw: EAST }),
  at('machine', 11, 50, { width: 4, depth: 3 }),
  at('barrel', 9, -28),
  at('barrel', 10.2, -28.4),

  // Container yard with gantry crane
  container(39.5, -49, 'containerRed', 2),
  container(55, -49, 'containerTeal'),
  container(39.5, -37, 'olive'),
  container(56, -37, 'containerGrey', 2),
  at('crane', 48.5, -29, { span: 29, depth: 5 }),
  container(43, -20, 'containerTeal', 2),
  container(57.5, -19, 'containerRed'),
  at('pallets', 36, -13),
  at('barrel', 59.5, -12),
  at('barrel', 60.7, -12.5),
  chain(32, -55, 32, -26),
  chain(32, -17, 32, -8.4),
  chain(32, -8.4, 43, -8.4),
  chain(53, -8.4, 64, -8.4),
  chain(64, -55, 64, -8.4),

  // Greywood Foundry
  at('factory', 95, -40, { width: 20, depth: 16, height: 8, sign: 'FOUNDRY' }),
  at('chimney', 82.5, -50, { radius: 1.4, height: 20 }),
  at('chimney', 82.5, -42, { radius: 1.4, height: 18 }),
  at('machine', 85, -21, { width: 4, depth: 3 }),
  at('machine', 85, -15, { width: 3, depth: 3 }),
  at('truck', 95, -22, { yaw: EAST, color: 'carRust' }),
  at('tank', 105, -15, { radius: 2.5, height: 5 }),
  at('jersey', 92, -11),
  at('pallets', 105.5, -28),
  chain(80, -8.4, 88, -8.4),
  chain(98, -8.4, 108, -8.4),
  chain(108, -55, 108, -8.4),

  // Warehouses with loading docks
  at('warehouse', 47, 19, { width: 24, depth: 13, height: 7, wall: 'sheet', dock: true }),
  at('warehouse', 48, 47, { width: 26, depth: 11, height: 7.4, wall: 'rust' }),
  at('truck', 42, 33.2, { yaw: Math.PI, color: 'carBlue' }),
  at('pallets', 51, 29),
  at('pallets', 53, 29.3),
  at('barrel', 35, 30),
  chain(32, 9, 32, 30),
  chain(32, 45, 32, 54),

  // Truck depot and scrapyard
  at('truck', 85, 20, { color: 'carWhite' }),
  at('truck', 91.5, 20.5, { color: 'olive' }),
  at('truck', 99, 21, { yaw: 0.2, color: 'carRust' }),
  at('warehouse', 92, 46, { width: 18, depth: 10, height: 5, wall: 'sheet' }),
  at('waterTower', 103, 32),
  at('car', 105.5, 46, { yaw: 0.3, color: 'carRust' }),
  at('car', 104.8, 51, { yaw: 1.4, color: 'carGreen' }),
  at('tyres', 82, 34),
  at('tyres', 82.2, 35.6),
  at('barrel', 82, 52),
  chain(80, 8.6, 82, 8.6),
  chain(96, 8.6, 108, 8.6),
  chain(108, 8.6, 108, 54),

  // Road hazards
  at('truck', 69, 30, { yaw: 0.14, color: 'olive', onRoad: true }),
  at('car', 48, 3.2, { yaw: EAST + 0.22, color: 'carBlue', onRoad: true }),
  at('jersey', 112, -30, { onRoad: true }),
  at('jersey', 120, -18, { onRoad: true }),
  at('jersey', 22, 47, { onRoad: true }),
  at('rubble', 45, -65, { radius: 1.4, onRoad: true }),
  at('fallenTree', 96, 59, { length: 5, yaw: EAST, onRoad: true }),
];

export const industrialAreas = [
  { type: 'concrete', x: 48, z: -31.5, width: 33, depth: 47 }, // container yard
  { type: 'concrete', x: 94, z: -31.5, width: 29, depth: 47 }, // foundry
  { type: 'concrete', x: 48, z: 31.5, width: 33, depth: 46 }, // loading yard
  { type: 'dirt', x: 94, z: 31.5, width: 29, depth: 46 }, // truck depot
  { type: 'dirt', x: 11.25, z: 0, width: 12.5, depth: 114 }, // sidings
];

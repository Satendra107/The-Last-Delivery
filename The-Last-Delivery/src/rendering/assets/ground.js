// Flat surfaces: land, yards, roads, pavements, markings and the rail line.
import { laneDashes, roadEdgeStrips, sidewalks } from '../../world/roads.js';

// Small height steps keep the flat layers from z-fighting.
const Y = { land: 0, area: 0.01, rail: 0.015, road: 0.02, walk: 0.032, paint: 0.038 };
const AREA_COLOUR = { paving: 'paving', concrete: 'concrete', dirt: 'dirt', garden: 'garden' };

export function ground(m, world) {
  const { minX, maxX, minZ, maxZ } = world.bounds;
  const margin = 70; // so the view never reaches the void
  const split = (from, to, color) =>
    m.flat((from + to) / 2, Y.land, 0, to - from, maxZ - minZ + margin * 2, color);
  split(minX - margin, world.rail.x, 'grassland');
  split(world.rail.x, maxX + margin, 'scrub');

  for (const a of world.areas) m.flat(a.x, Y.area, a.z, a.width, a.depth, AREA_COLOUR[a.type]);
  rail(m, world.rail);

  for (const r of world.roads) {
    // Each road gets its own hair of height so overlapping rectangles never flicker.
    const y = Y.road + world.roads.indexOf(r) * 0.0004;
    m.flat(r.x, y, r.z, r.width, r.depth, r.kind === 'track' ? 'track' : 'asphalt');
  }
  for (const s of sidewalks()) m.flat(s.x, Y.walk, s.z, s.width, s.depth, 'sidewalk');
  for (const s of roadEdgeStrips(world.roads, 0.28, (r) => r.kind !== 'track')) {
    m.flat(s.x, Y.paint, s.z, s.width, s.depth, 'curb');
  }
  for (const d of laneDashes(world.roads)) {
    const colour = d.kind === 'industrial' ? 'paint' : 'marking';
    m.flat(d.x, Y.paint, d.z, d.alongX ? d.length : 0.22, d.alongX ? 0.22 : d.length, colour);
  }
  // Zebra crossings around the town square and garage
  for (const x of [-72.5 + 5, -43, -29]) crosswalk(m, x, 0, 12);
}

function crosswalk(m, x, z, roadDepth) {
  for (let offset = -roadDepth / 2 + 1; offset < roadDepth / 2 - 0.5; offset += 1.4) {
    m.flat(x, Y.paint, z + offset, 2.6, 0.65, 'paint');
  }
}

/** Gravel bed, sleepers and rails. Level with the roads at crossings. */
function rail(m, { x, width, minZ, maxZ }) {
  m.flat(x, Y.rail, (minZ + maxZ) / 2, width, maxZ - minZ, 'gravel');
  const crossing = (z) => [[-67, -57], [-6, 6], [36.5, 42.5]].some(([a, b]) => z > a - 0.5 && z < b + 0.5);
  for (let z = minZ + 0.5; z < maxZ; z += 1) {
    if (!crossing(z)) m.box(x, 0.04, z, 2.6, 0.05, 0.35, 'sleeper');
  }
  for (const side of [-0.75, 0.75]) m.box(x + side, 0.06, (minZ + maxZ) / 2, 0.12, 0.05, maxZ - minZ, 'rail');
}


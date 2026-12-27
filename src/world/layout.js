// Greywood, assembled. Plain data read by both the physics and the rendering code.
import { collidersFor } from './colliders.js';
import { industrialAreas, industrialEntities } from './districts/industrial.js';
import { oldTownAreas, oldTownEntities } from './districts/oldTown.js';
import { BOUNDS, outskirtEntities, outskirtTrees } from './districts/outskirts.js';
import { at, createRandom, insideRect, touchesSolid } from './placement.js';
import { RAIL, ROADS, sidewalks } from './roads.js';

const authored = [...oldTownEntities, ...industrialEntities, ...outskirtEntities];
const authoredSolids = authored.flatMap(collidersFor);

const onRoad = (x, z, margin = 0) => ROADS.some((r) => insideRect(x, z, r, margin));
const blocked = (x, z, radius, solids) => solids.some((s) => touchesSolid(x, z, radius, s));

/** Streetlights on the pavement, skipping anything already there. */
function streetlights() {
  const lights = [];
  for (const strip of sidewalks()) {
    const alongX = strip.width >= strip.depth;
    const length = alongX ? strip.width : strip.depth;
    // Lamps on one side only, facing across the road.
    if (strip.side !== -1 || length < 12) continue;
    for (let offset = -length / 2 + 6; offset < length / 2 - 3; offset += 26) {
      const x = strip.x + (alongX ? offset : 0);
      const z = strip.z + (alongX ? 0 : offset);
      // Keep lamp posts from standing in front of signs.
      const nearSign = authored.some((e) => e.kind === 'sign' && Math.hypot(e.x - x, e.z - z) < 6);
      if (!nearSign && !blocked(x, z, 0.8, authoredSolids)) {
        lights.push(at('streetlight', x, z, { yaw: alongX ? 0 : Math.PI / 2 }));
      }
    }
  }
  return lights;
}

const lamps = streetlights();
const trees = outskirtTrees.filter(
  (t) => !onRoad(t.x, t.z, 1) && !blocked(t.x, t.z, 1.2, authoredSolids),
);
const entities = [...authored, ...lamps, ...trees];
const solids = entities.flatMap(collidersFor);

/** Non-solid decoration, placed with a fixed seed. */
function scatter() {
  const random = createRandom(2041);
  const decor = [];
  const walks = sidewalks();

  const add = (type, count, region, accept) => {
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 20; tries += 1) {
      const x = region.x + (random() - 0.5) * region.width;
      const z = region.z + (random() - 0.5) * region.depth;
      if (!accept(x, z)) continue;
      decor.push({ type, x, z, yaw: random() * Math.PI * 2, scale: 0.7 + random() * 0.7 });
      placed += 1;
    }
  };

  const city = { x: 0, z: 0, width: BOUNDS.maxX - BOUNDS.minX - 3, depth: BOUNDS.maxZ - BOUNDS.minZ - 3 };
  const west = { x: -67, z: 0, width: 124, depth: city.depth };
  const rail = { x: RAIL.x, z: 0, width: RAIL.width + 4, depth: city.depth };
  const open = (margin) => (x, z) =>
    !onRoad(x, z, margin) && !walks.some((s) => insideRect(x, z, s)) && !blocked(x, z, 0.4, solids);

  add('grass', 2200, city, open(0.3));
  add('grass', 500, west, open(0.3)); // Old Town is greener
  add('bush', 260, west, open(1.2));
  add('bush', 70, city, open(1.2));
  add('tallGrass', 260, rail, open(0.5));
  add('tallGrass', 260, west, open(0.8));
  // Weeds pushing through the pavement and litter in the gutters
  add('grass', 700, city, (x, z) => walks.some((s) => insideRect(x, z, s)));
  // Weeds and moss creeping in from the road edges, where they don't hide the lanes
  const gutter = (x, z) => onRoad(x, z) && !onRoad(x, z, -1.3) && !blocked(x, z, 0.3, solids);
  add('grass', 900, city, gutter);
  add('moss', 260, city, gutter);
  add('litter', 260, city, (x, z) => onRoad(x, z, 1.5) && !blocked(x, z, 0.3, solids));
  add('moss', 260, city, (x, z) => onRoad(x, z, -1));
  // Growth in the industrial yards
  const east = { x: 68, z: 0, width: 122, depth: city.depth };
  add('tallGrass', 220, east, open(0.8));
  add('bush', 90, east, open(1.2));
  // Woodland continuing past the wall, so the city doesn't end at a bare field
  const beyond = (x, z) =>
    x < BOUNDS.minX - 2 || x > BOUNDS.maxX + 2 || z < BOUNDS.minZ - 2 || z > BOUNDS.maxZ + 2;
  const surround = { x: 0, z: 0, width: city.width + 90, depth: city.depth + 90 };
  add('treeRound', 170, surround, beyond);
  add('treePine', 130, surround, beyond);
  add('crack', 240, city, (x, z) => onRoad(x, z, -1.5));
  return decor;
}

export const WORLD = Object.freeze({
  halfSize: BOUNDS.maxX,
  bounds: BOUNDS,
  // On the garage forecourt, nose toward Main Street.
  spawn: Object.freeze({ x: -19, z: -12.8, yaw: Math.PI }),
  roads: ROADS,
  rail: RAIL,
  areas: [...oldTownAreas, ...industrialAreas],
  entities,
  solids,
  decor: scatter(),
});

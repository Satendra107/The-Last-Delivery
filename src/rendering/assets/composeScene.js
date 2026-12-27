// Turns the layout into geometry: merged static chunks plus instanced prototypes.
// Pure data in, pure data out, so it can be tested without a GPU.
import * as buildings from './buildings.js';
import { ground } from './ground.js';
import * as industrial from './industrial.js';
import { MeshBuilder } from './meshBuilder.js';
import * as street from './street.js';
import * as vegetation from './vegetation.js';
import * as vehicles from './vehicles.js';

const BUILDERS = { ...buildings, ...industrial, ...street, ...vehicles };

export const CHUNK_SIZE = 48;

/** Repeated objects are instanced instead of merged. */
const INSTANCED = {
  tree: (e) => (e.variant === 'pine' ? 'treePine' : 'treeRound'),
  deadTree: () => 'deadTree',
  streetlight: () => 'streetlight',
  barrel: () => 'barrel',
  tyres: () => 'tyres',
  pallets: () => 'pallets',
  jersey: () => 'jersey',
};

const SWAY = { treeRound: 0.014, treePine: 0.012, deadTree: 0.004, bush: 0.02, grass: 0.12, tallGrass: 0.1 };
const CASTS_SHADOW = new Set(['treeRound', 'treePine', 'deadTree', 'streetlight', 'barrel', 'tyres', 'pallets', 'jersey', 'bush']);

export function buildEntity(mesh, entity) {
  const name = INSTANCED[entity.kind]?.(entity) ?? entity.kind;
  const build = BUILDERS[name] ?? vegetation[name];
  if (!build) throw new Error(`No mesh builder for "${entity.kind}"`);
  mesh.at(entity.x, 0, entity.z, entity.yaw ?? 0, () => build(mesh, entity));
}

export function composeScene(world) {
  const groundMesh = new MeshBuilder();
  ground(groundMesh, world);

  const chunks = new Map();
  const instances = new Map();

  const addInstance = (type, item) => {
    if (!instances.has(type)) {
      const prototype = new MeshBuilder();
      (vegetation[type] ?? BUILDERS[type])(prototype, {});
      instances.set(type, {
        type,
        prototype,
        items: [],
        sway: SWAY[type] ?? 0,
        castShadow: CASTS_SHADOW.has(type),
      });
    }
    instances.get(type).items.push(item);
  };

  for (const entity of world.entities) {
    if (INSTANCED[entity.kind]) {
      addInstance(INSTANCED[entity.kind](entity), {
        x: entity.x,
        z: entity.z,
        // Turn foliage by position so identical trees don't look stamped out.
        yaw: entity.kind.endsWith('ree') ? (entity.x * 13.7 + entity.z * 7.3) % 6.28 : entity.yaw,
        scale: 1,
      });
      continue;
    }
    const key = `${Math.floor(entity.x / CHUNK_SIZE)},${Math.floor(entity.z / CHUNK_SIZE)}`;
    if (!chunks.has(key)) chunks.set(key, new MeshBuilder());
    buildEntity(chunks.get(key), entity);
  }

  for (const item of world.decor) addInstance(item.type, item);

  return { ground: groundMesh, chunks: [...chunks.values()], instances: [...instances.values()] };
}

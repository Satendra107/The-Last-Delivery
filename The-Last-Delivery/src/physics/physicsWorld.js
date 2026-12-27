import RAPIER from '@dimforge/rapier3d-compat';

export async function createPhysics({ gravity, timestep }) {
  await RAPIER.init(); // loads the WebAssembly module
  const world = new RAPIER.World(gravity);
  world.timestep = timestep;
  return { RAPIER, world, step: () => world.step() };
}

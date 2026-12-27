// Visuals for the layout data. Purely cosmetic: collisions come from physics/staticColliders.js.
import * as THREE from 'three';
import { composeScene } from './assets/composeScene.js';
import { createInstancedMesh, createStaticMesh } from './batching.js';
import { addWind } from './wind.js';

export function buildEnvironment(world) {
  const object = new THREE.Group();
  const { ground, chunks, instances } = composeScene(world);
  // Every surface shares one material; colour comes from the vertices.
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  const windTime = { value: 0 };

  object.add(createStaticMesh(ground, solid, { castShadow: false }));
  for (const chunk of chunks) object.add(createStaticMesh(chunk, solid, { castShadow: true }));

  for (const group of instances) {
    const material = group.sway
      ? addWind(new THREE.MeshLambertMaterial({ vertexColors: true }), windTime, group.sway)
      : solid;
    object.add(createInstancedMesh(group, material));
  }

  return {
    object,
    update(dt) {
      windTime.value += dt;
    },
  };
}

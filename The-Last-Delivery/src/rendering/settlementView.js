// Shows the restoration layers for the current level, and keeps the survivors and chimney
// smoke moving. A handful of draw calls, with no physics.
import * as THREE from 'three';
import { buildRestoration, COATS, survivor } from './assets/restoration.js';
import { createInstancedMesh, createStaticMesh } from './batching.js';

const STEP_ASIDE = 3.2; // metres: survivors keep this far from the van
const PUFFS = 3; // per chimney

export function createSettlementView(scene, { world, board }) {
  const { layers, people, chimneys } = buildRestoration(world.entities, board);
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); // stays bright in shade

  const groups = layers.map((layer) => {
    const group = new THREE.Group();
    if (layer.solid.triangleCount) group.add(createStaticMesh(layer.solid, solid, { castShadow: true }));
    if (layer.glow.triangleCount) group.add(createStaticMesh(layer.glow, glow, { castShadow: false }));
    group.visible = layer.level === 0;
    scene.add(group);
    return group;
  });

  const crowds = COATS.map((coat, variant) => {
    const members = people.filter((p) => p.variant === variant);
    const items = members.map((p) => ({ x: p.x, z: p.z, yaw: p.yaw, scale: 1 }));
    const mesh = createInstancedMesh({ prototype: survivor(coat), items, castShadow: true }, solid);
    mesh.frustumCulled = false; // they move
    mesh.visible = false;
    scene.add(mesh);
    return { members, mesh };
  });

  const smoke = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.35, 0),
    new THREE.MeshBasicMaterial({ color: 0xd9d6cc, transparent: true, opacity: 0.4, depthWrite: false }),
    chimneys.length * PUFFS,
  );
  smoke.frustumCulled = false;
  smoke.visible = false;
  scene.add(smoke);

  // Where to stop for the community board
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(board.radius * 0.82, board.radius, 32),
    new THREE.MeshBasicMaterial({ color: 0x8fc7ff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(board.x, 0.11, board.z);
  scene.add(ring);

  const dummy = new THREE.Object3D();
  const place = (mesh, i, x, y, z, yaw, scale) => {
    dummy.position.set(x, y, z);
    dummy.rotation.y = yaw;
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  let level = 0;
  let time = 0;

  return {
    setLevel(next) {
      if (next === level) return;
      level = next;
      groups.forEach((group, i) => {
        group.visible = i <= level;
      });
    },

    update(dt, van) {
      time += dt;
      for (const { members, mesh } of crowds) {
        mesh.visible = level > 0;
        if (!mesh.visible) continue;
        members.forEach((p, i) => {
          if (p.level > level) return place(mesh, i, p.x, 0, p.z, 0, 0);
          const dx = p.x - van.x;
          const dz = p.z - van.z;
          const distance = Math.hypot(dx, dz);
          const push = distance < STEP_ASIDE ? (STEP_ASIDE - distance) / Math.max(distance, 0.1) : 0;
          const x = p.x + dx * push + Math.sin(time * 0.35 + p.x) * 0.5;
          const z = p.z + dz * push + Math.cos(time * 0.27 + p.z) * 0.35;
          const bob = Math.abs(Math.sin(time * 2 + p.x + p.z)) * 0.04;
          place(mesh, i, x, bob, z, p.yaw + Math.sin(time * 0.4 + p.z), 1);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }

      smoke.visible = level > 1;
      if (!smoke.visible) return;
      chimneys.forEach((c, i) => {
        for (let k = 0; k < PUFFS; k += 1) {
          const t = (time * 0.22 + k / PUFFS + i * 0.17) % 1;
          const size = c.level > level ? 0 : 0.4 + Math.sin(t * Math.PI) * 0.8;
          place(smoke, i * PUFFS + k, c.x + t * 1.4, c.y + t * 3, c.z - t * 0.5, t, size);
        }
      });
      smoke.instanceMatrix.needsUpdate = true;
    },
  };
}

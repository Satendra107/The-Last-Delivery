// Shows the restoration layers for the current level and animates the people, lamps and smoke.
// A handful of draw calls, with no physics.
import * as THREE from 'three';
import { survivorPose } from '../settlement/survivorMotion.js';
import { buildRestoration, COATS, limb, survivor } from './assets/restoration.js';
import { createInstancedMesh, createStaticMesh } from './batching.js';

const PUFFS = 3; // per chimney
const ACTIVE_RANGE = 90; // metres from the van beyond which people are left as they are

export function createSettlementView(scene, { world, board }) {
  const { layers, people, chimneys, lamps } = buildRestoration(world.entities, board);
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

  const instanced = (prototype, count) => {
    const items = Array.from({ length: count }, () => ({ x: 0, z: 0, yaw: 0, scale: 0 }));
    const mesh = createInstancedMesh({ prototype, items, castShadow: true }, solid);
    mesh.frustumCulled = false; // they move
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const crowds = COATS.map((coat, variant) => {
    const members = people.filter((p) => p.variant === variant);
    return { members, body: instanced(survivor(coat), members.length) };
  });
  const legs = instanced(limb(0.2, 0.7, 'dark'), people.length * 2);
  const arms = instanced(limb(0.14, 0.62, 'wood'), people.length * 2);

  const smoke = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.35, 0),
    new THREE.MeshBasicMaterial({ color: 0xd9d6cc, transparent: true, opacity: 0.4, depthWrite: false }),
    chimneys.length * PUFFS,
  );
  smoke.frustumCulled = false;
  smoke.visible = false;
  scene.add(smoke);

  // Warm pools of light under the lamps.
  const dummy = new THREE.Object3D();
  const halo = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false });
  const haloShape = new THREE.CircleGeometry(2.4, 24);
  haloShape.rotateX(-Math.PI / 2);
  const halos = [1, 2].map((level) => {
    const own = lamps.filter((l) => l.level === level);
    const mesh = new THREE.InstancedMesh(haloShape, halo, own.length);
    own.forEach((l, i) => {
      dummy.position.set(l.x, 0.12, l.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.visible = false;
    scene.add(mesh);
    return { level, mesh };
  });

  // Where to stop for the community board
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(board.radius * 0.82, board.radius, 32),
    new THREE.MeshBasicMaterial({ color: 0x8fc7ff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(board.x, 0.11, board.z);
  scene.add(ring);

  const place = (mesh, i, x, y, z, yaw, scale, swing = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(swing, yaw, 0, 'YXZ');
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  let level = 0;
  let time = 0;

  function animatePeople(van) {
    let person = 0;
    for (const { members, body } of crowds) {
      members.forEach((p, i) => {
        const index = person++;
        const shown = p.level <= level && Math.hypot(p.x - van.x, p.z - van.z) < ACTIVE_RANGE;
        const pose = shown ? survivorPose(p, time, van) : { x: p.x, z: p.z, yaw: 0, swing: 0, raise: 0 };
        const size = shown ? 1 : 0;
        const bob = Math.abs(pose.swing) * 0.05;
        const cos = Math.cos(pose.yaw);
        const sin = Math.sin(pose.yaw);
        place(body, i, pose.x, bob, pose.z, pose.yaw, size);
        for (const side of [0, 1]) {
          const s = side ? 1 : -1;
          place(legs, index * 2 + side, pose.x + cos * 0.14 * s, 0.7 + bob, pose.z - sin * 0.14 * s, pose.yaw, size, pose.swing * s);
          const arm = side && pose.raise ? -pose.raise : -pose.swing * s * 0.8;
          place(arms, index * 2 + side, pose.x + cos * 0.36 * s, 1.34 + bob, pose.z - sin * 0.36 * s, pose.yaw, size, arm);
        }
      });
      body.instanceMatrix.needsUpdate = true;
    }
    legs.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
  }

  return {
    setLevel(next) {
      if (next === level) return;
      level = next;
      groups.forEach((group, i) => {
        group.visible = i <= level;
      });
      for (const { mesh } of [...crowds.map((c) => ({ mesh: c.body })), { mesh: legs }, { mesh: arms }]) {
        mesh.visible = level > 0;
      }
      for (const h of halos) h.mesh.visible = h.level <= level;
      smoke.visible = level > 1;
    },

    update(dt, van) {
      time += dt;
      if (level === 0) return;
      animatePeople(van);
      glow.color.setScalar(0.95 + 0.05 * Math.sin(time * 9) * Math.sin(time * 3.7)); // lamp flicker
      halo.opacity = 0.15 + 0.02 * Math.sin(time * 2.3);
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

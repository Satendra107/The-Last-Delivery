// Particles from the van and from rewards, plus drifting leaves and circling birds.
// Three draw calls in total.
import * as THREE from 'three';
import { headingBasis } from '../core/heading.js';
import { createParticlePool } from '../effects/particlePool.js';
import { PARTICLES } from '../effects/presets.js';
import { MeshBuilder } from './assets/meshBuilder.js';
import { createInstancedMesh } from './batching.js';

const CAPACITY = 240;
const LEAVES = 46;
const LEAF_AREA = 60; // metres square around the camera focus
const BIRDS = 10;

export function createEffects(scene) {
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color(0xffffff);
  const put = (mesh, i, x, y, z, rx, ry, sx, sy = sx, sz = sx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.x = rx;
    dummy.rotation.y = ry;
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };
  const instanced = (geometry, material, count) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  const pool = createParticlePool(CAPACITY);
  const puffs = instanced(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }),
    CAPACITY,
  );
  for (let i = 0; i < CAPACITY; i += 1) {
    put(puffs, i, 0, 0, 0, 0, 0, 0);
    puffs.setColorAt(i, colour);
  }

  const leafShape = new MeshBuilder();
  leafShape.quad([-0.14, 0, 0], [0, 0, 0.09], [0.14, 0, 0], [0, 0, -0.09], 'dryGrass');
  const leaves = createInstancedMesh(
    { prototype: leafShape, items: Array.from({ length: LEAVES }, () => ({ x: 0, z: 0, yaw: 0, scale: 0 })), castShadow: false },
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  const wingShape = new MeshBuilder();
  wingShape.triangle([0, 0, -0.25], [-0.9, 0.05, 0.2], [0, 0, 0.1], 'dark');
  wingShape.triangle([0, 0, -0.25], [0, 0, 0.1], [0.9, 0.05, 0.2], 'dark');
  const birds = createInstancedMesh(
    { prototype: wingShape, items: Array.from({ length: BIRDS }, () => ({ x: 0, z: 0, yaw: 0, scale: 0 })), castShadow: false },
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  for (const mesh of [leaves, birds]) {
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  const wrap = (value, centre) => centre + ((((value - centre) % LEAF_AREA) + LEAF_AREA * 1.5) % LEAF_AREA) - LEAF_AREA / 2;
  const drift = Array.from({ length: LEAVES }, (_, i) => ({ x: (i * 37) % LEAF_AREA, z: (i * 53) % LEAF_AREA, phase: i * 2.4 }));
  const timers = { dust: 0, exhaust: 0, smoke: 0 };
  let time = 0;
  let drawn = 0;

  function burst(kind, x, z, y = 1) {
    pool.emit({ ...PARTICLES[kind], x, y, z });
  }

  return {
    burst,

    /** Trails behind the van: exhaust, dust off the road, tyre smoke and spray. */
    van(dt, pose, telemetry, { roughness = 0, wading = false, throttle = 0 } = {}) {
      if (dt <= 0) return;
      const { forward, right } = headingBasis(pose.yaw);
      const rear = (side) => [pose.position.x - forward.x * 2.2 + right.x * side, pose.position.z - forward.z * 2.2 + right.z * side];
      const every = (name, seconds, action) => {
        timers[name] -= dt;
        if (timers[name] > 0) return;
        timers[name] = seconds;
        action();
      };
      const pace = Math.abs(telemetry.forwardSpeed);
      every('exhaust', throttle > 0 ? 0.09 : 0.3, () => burst('exhaust', ...rear(-0.6), 0.4));
      if (wading && pace > 2) every('dust', 0.07, () => burst('splash', ...rear(0), 0.3));
      else if (roughness > 0.15 && pace > 3) every('dust', 0.06, () => burst('dust', ...rear(0), 0.2));
      if (Math.abs(telemetry.lateralSpeed) > 3.5) every('smoke', 0.05, () => burst('smoke', ...rear(Math.random() < 0.5 ? -0.9 : 0.9), 0.25));
    },

    update(dt, focus) {
      time += dt;
      pool.step(dt);
      if (pool.alive || drawn) {
        pool.items.forEach((p, i) => {
          if (p.life <= 0) return put(puffs, i, 0, 0, 0, 0, 0, 0);
          const t = p.age / p.life;
          put(puffs, i, p.x, p.y, p.z, p.spin + p.age * 3, p.spin, p.size * Math.min(1, t * 6 + 0.3) * (1 - t * t));
          if (p.changed) {
            colour.setHex(p.color);
            puffs.setColorAt(i, colour);
            p.changed = false;
            puffs.instanceColor.needsUpdate = true;
          }
        });
        puffs.instanceMatrix.needsUpdate = true;
        drawn = pool.alive;
      }

      drift.forEach((leaf, i) => {
        leaf.x = wrap(leaf.x + dt * (1.4 + Math.sin(time * 0.4 + leaf.phase)), focus.x);
        leaf.z = wrap(leaf.z + dt * 0.7, focus.z);
        const y = 0.6 + ((leaf.phase * 1.7 + time * -0.45) % 3 + 3) % 3;
        put(leaves, i, leaf.x, y, leaf.z, Math.sin(time * 3 + leaf.phase), time * 1.3 + leaf.phase, 1);
      });
      leaves.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < BIRDS; i += 1) {
        const flock = i < 5 ? 0 : 1;
        const angle = time * (flock ? -0.11 : 0.09) + flock * 3 - (i % 5) * 0.07;
        const radius = 26 + flock * 14 + (i % 5) * 1.3;
        const x = (flock ? 55 : -55) + Math.cos(angle) * radius;
        const z = (flock ? 12 : -8) + Math.sin(angle) * radius;
        const heading = Math.atan2(Math.sin(angle), -Math.cos(angle)) + (flock ? Math.PI : 0);
        const flap = 0.6 + 0.4 * Math.abs(Math.sin(time * 6 + i));
        put(birds, i, x, 13 + Math.sin(time + i) * 0.6, z, 0, heading, flap, 1, 1);
      }
      birds.instanceMatrix.needsUpdate = true;
    },
  };
}

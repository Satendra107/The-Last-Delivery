// Low-poly delivery van. The origin matches the centre of the physics collider and -Z is forward.
// Parts are merged by material, so the whole van is a handful of draw calls.
import * as THREE from 'three';
import { createSuspension } from '../vehicle/suspension.js';
import { cargoShape, chassisShape, pair, WHEEL_RADIUS, WHEEL_WIDTH, wheelShape } from './assets/van.js';
import { createStaticMesh } from './batching.js';

export function createVanModel({ size, maxVisualSteerAngle }) {
  const object = new THREE.Group();
  const chassis = new THREE.Group(); // rides on the springs; wheels stay on the ground
  object.add(chassis);
  const halfLength = size.length / 2;
  const paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  const part = (shape, material = paint) => {
    const mesh = createStaticMesh(shape, material, { castShadow: true });
    mesh.matrixAutoUpdate = true;
    return mesh;
  };

  const cargo = part(cargoShape(size));
  cargo.visible = false;
  const headlights = part(pair(0.68, -0.18, -halfLength - 0.01, 0.35, 0.18, 'headlight'), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const brakeMaterial = new THREE.MeshLambertMaterial({ color: 0x8c1f1f, emissive: 0x000000 });
  const brakes = part(pair(0.82, -0.1, halfLength, 0.26, 0.26, 'white'), brakeMaterial);
  brakeMaterial.vertexColors = false;
  const reversing = part(pair(0.48, -0.1, halfLength, 0.18, 0.14, 'white'), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  reversing.visible = false;
  chassis.add(part(chassisShape(size)), cargo, headlights, brakes, reversing);

  const tyre = createStaticMesh(wheelShape(), paint, { castShadow: true }).geometry;
  const wheelX = size.width / 2 - WHEEL_WIDTH / 2 + 0.03;
  const wheelY = -size.height / 2 + WHEEL_RADIUS;
  const axleZ = halfLength - 0.85;
  const wheels = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
    const pivot = new THREE.Group(); // steering
    pivot.position.set(sx * wheelX, wheelY, sz * axleZ);
    const spinner = new THREE.Mesh(tyre, paint); // rolling
    spinner.castShadow = true;
    pivot.add(spinner);
    object.add(pivot);
    return { pivot, spinner, sx, sz };
  });
  const frontWheels = wheels.slice(0, 2);
  const suspension = createSuspension();

  return {
    object,
    kick: (strength) => suspension.kick(strength),

    update(telemetry, dt, ground = {}) {
      const { forwardSpeed, steer, braking } = telemetry;
      const body = suspension.step(dt, telemetry, ground);
      chassis.position.y = body.heave;
      chassis.rotation.x = body.pitch;
      chassis.rotation.z = body.roll;
      for (const wheel of frontWheels) wheel.pivot.rotation.y = steer * maxVisualSteerAngle;
      for (const wheel of wheels) {
        wheel.spinner.rotation.x -= (forwardSpeed * dt) / WHEEL_RADIUS;
        wheel.pivot.position.y = wheelY + (wheel.sx * wheel.sz > 0 ? body.wheel : body.wheel * 0.4);
      }
      cargo.visible = Boolean(ground.loaded);
      reversing.visible = forwardSpeed < -0.5;
      brakeMaterial.emissive.setHex(braking ? 0xff2a1a : 0x000000);
    },
  };
}

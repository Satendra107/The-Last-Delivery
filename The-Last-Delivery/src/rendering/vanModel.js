// Low-poly placeholder van. The origin matches the centre of the physics collider and -Z is forward.
import * as THREE from 'three';
import { clamp, damp } from '../core/math.js';
import { box, mesh } from './primitives.js';

const COLORS = {
  body: 0xf2efe6,
  accent: 0xe8622c,
  glass: 0x24384a,
  dark: 0x25272b,
  hub: 0xb9bec6,
  headlight: 0xfff3b0,
};

const WHEEL_RADIUS = 0.45;
const WHEEL_WIDTH = 0.35;

function createWheel(x, y, z) {
  const pivot = new THREE.Group(); // steering
  pivot.position.set(x, y, z);
  const spinner = new THREE.Group(); // rolling
  pivot.add(spinner);

  const tyre = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 14);
  tyre.rotateZ(Math.PI / 2); // cylinder axis along X
  spinner.add(mesh(tyre, COLORS.dark));
  spinner.add(box(WHEEL_WIDTH + 0.03, 0.12, 0.45, COLORS.hub)); // makes rolling visible

  return { pivot, spinner };
}

export function createVanModel({ size, maxVisualSteerAngle }) {
  const object = new THREE.Group();
  const chassis = new THREE.Group(); // leans with acceleration; wheels stay planted
  object.add(chassis);

  const halfLength = size.length / 2;
  const halfWidth = size.width / 2;

  chassis.add(
    // Cargo box, lower cab, upper cab
    box(size.width, 1.55, 2.9, COLORS.body, 0, 0.225, halfLength - 1.45),
    box(2.1, 0.8, 1.7, COLORS.accent, 0, -0.15, -halfLength + 0.85),
    box(2.1, 0.5, 1.3, COLORS.accent, 0, 0.5, -halfLength + 1.05),
    // Glass
    box(1.85, 0.36, 0.04, COLORS.glass, 0, 0.5, -halfLength + 0.39),
    box(0.04, 0.36, 0.8, COLORS.glass, halfWidth - 0.04, 0.5, -halfLength + 1.05),
    box(0.04, 0.36, 0.8, COLORS.glass, -halfWidth + 0.04, 0.5, -halfLength + 1.05),
    // Delivery stripes
    box(0.03, 0.28, 2.6, COLORS.accent, halfWidth, 0.15, halfLength - 1.45),
    box(0.03, 0.28, 2.6, COLORS.accent, -halfWidth, 0.15, halfLength - 1.45),
    // Bumpers and headlights
    box(size.width, 0.22, 0.14, COLORS.dark, 0, -0.5, -halfLength + 0.07),
    box(size.width, 0.22, 0.14, COLORS.dark, 0, -0.5, halfLength - 0.07),
    box(0.35, 0.18, 0.05, COLORS.headlight, 0.65, -0.18, -halfLength),
    box(0.35, 0.18, 0.05, COLORS.headlight, -0.65, -0.18, -halfLength),
  );

  const brakeMaterial = new THREE.MeshLambertMaterial({ color: 0x8c1f1f, emissive: 0x000000 });
  for (const x of [-0.82, 0.82]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.05), brakeMaterial);
    light.position.set(x, -0.1, halfLength);
    chassis.add(light);
  }

  const wheelX = halfWidth - WHEEL_WIDTH / 2 + 0.03;
  const wheelY = -size.height / 2 + WHEEL_RADIUS;
  const axleZ = halfLength - 0.85;
  const wheels = [
    createWheel(-wheelX, wheelY, -axleZ),
    createWheel(wheelX, wheelY, -axleZ),
    createWheel(-wheelX, wheelY, axleZ),
    createWheel(wheelX, wheelY, axleZ),
  ];
  for (const wheel of wheels) object.add(wheel.pivot);
  const frontWheels = wheels.slice(0, 2);

  return {
    object,
    update({ forwardSpeed, yawRate, steer, acceleration, braking }, dt) {
      for (const wheel of frontWheels) wheel.pivot.rotation.y = steer * maxVisualSteerAngle;
      for (const wheel of wheels) wheel.spinner.rotation.x -= (forwardSpeed * dt) / WHEEL_RADIUS;

      const pitch = clamp(acceleration * 0.0022, -0.045, 0.045);
      const roll = clamp(-yawRate * forwardSpeed * 0.0022, -0.06, 0.06);
      chassis.rotation.x = damp(chassis.rotation.x, pitch, 8, dt);
      chassis.rotation.z = damp(chassis.rotation.z, roll, 8, dt);

      brakeMaterial.emissive.setHex(braking ? 0xff2a1a : 0x000000);
    },
  };
}

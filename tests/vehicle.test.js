import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VAN } from '../src/config/vehicle.js';
import { createRig, DT } from './helpers.js';

test('W accelerates smoothly toward, and never past, the top speed', () => {
  const rig = createRig();
  rig.drive(DT, { forward: true });
  assert.ok(rig.speed() < 0.1, 'throttle ramps in instead of jumping');
  rig.drive(3 - DT, { forward: true });
  assert.ok(rig.speed() > 18, `brisk after 3 s, got ${rig.speed()}`);
  rig.drive(20, { forward: true });
  assert.ok(rig.speed() > VAN.maxForwardSpeed - 1 && rig.speed() <= VAN.maxForwardSpeed);
  assert.ok(rig.body.position.z < 0 && Math.abs(rig.body.position.x) < 1e-9, 'drives toward -Z');
});

test('releasing the pedal coasts: momentum carries, then the van stops', () => {
  const rig = createRig();
  rig.drive(5, { forward: true });
  const before = rig.speed();
  rig.drive(1);
  assert.ok(rig.speed() > before * 0.7 && rig.speed() < before);
  rig.drive(20);
  assert.equal(rig.speed(), 0);
});

test('S brakes first, then reverses up to the reverse limit', () => {
  const rig = createRig();
  rig.drive(5, { forward: true });
  let elapsed = 0;
  while (rig.controller.telemetry.forwardSpeed > 0.5) {
    rig.drive(DT, { backward: true });
    elapsed += DT;
  }
  assert.ok(elapsed > 0.6 && elapsed < 1.6, `braking took ${elapsed}s`);
  rig.drive(8, { backward: true });
  const { forwardSpeed } = rig.controller.telemetry;
  assert.ok(forwardSpeed < -VAN.maxReverseSpeed + 1 && forwardSpeed >= -VAN.maxReverseSpeed);
});

test('W while rolling backward brakes, then drives forward', () => {
  const rig = createRig();
  rig.drive(3, { backward: true });
  rig.drive(DT * 3, { forward: true });
  assert.equal(rig.controller.telemetry.braking, true);
  rig.drive(2, { forward: true });
  assert.ok(rig.controller.telemetry.forwardSpeed > 5);
});

test('A turns left, D turns right, and nothing turns on the spot', () => {
  const still = createRig();
  still.drive(2, { steer: 1 });
  assert.equal(still.body.yaw, 0);

  for (const steer of [1, -1]) {
    const rig = createRig();
    rig.drive(1, { forward: true });
    rig.drive(0.5, { forward: true, steer });
    assert.equal(Math.sign(rig.body.yaw), steer);
    assert.equal(Math.sign(rig.body.position.x), -steer, 'left is -X when facing -Z');
  }
});

test('steering inverts in reverse, like a real vehicle', () => {
  const rig = createRig();
  rig.drive(2, { backward: true });
  rig.drive(0.5, { backward: true, steer: 1 });
  assert.ok(rig.body.yaw < 0);
});

test('turn rate is lower at high speed than at medium speed', () => {
  const rateAt = (seconds) => {
    const rig = createRig();
    rig.drive(seconds, { forward: true });
    return Math.abs(rig.drive(0.4, { forward: true, steer: 1 }).yawRate);
  };
  assert.ok(rateAt(0.6) > rateAt(6) * 1.3);
});

test('normal cornering grips; the handbrake drifts; releasing it recovers', () => {
  const corner = (handbrake) => {
    const rig = createRig();
    rig.drive(3, { forward: true });
    rig.drive(0.8, { forward: !handbrake, steer: 1, handbrake });
    return rig;
  };
  const gripping = corner(false);
  const drifting = corner(true);
  assert.ok(gripping.slip() < 0.2, `grip slip ${gripping.slip()}`);
  assert.ok(drifting.slip() > 0.5, `drift slip ${drifting.slip()}`);
  assert.ok(drifting.slip() < 1.5, `drift should not spin right out, slip ${drifting.slip()}`);
  assert.ok(drifting.speed() > 6, 'the drift keeps momentum');

  drifting.drive(1, { forward: true });
  assert.ok(drifting.slip() < 0.05, `recovered slip ${drifting.slip()}`);
});

test('grip returns gradually after the handbrake', () => {
  const rig = createRig();
  rig.drive(2, { forward: true });
  rig.drive(0.3, { handbrake: true });
  rig.drive(DT, {});
  assert.ok(rig.controller.state.grip < VAN.lateralGrip / 2);
  rig.drive(0.5, {});
  assert.equal(rig.controller.state.grip, VAN.lateralGrip);
});

test('speed removed by a collision is not restored', () => {
  const rig = createRig();
  rig.drive(5, { forward: true });
  rig.body.linear = { x: 0, y: 0, z: 0 }; // what a head-on hit leaves behind
  rig.drive(DT, { forward: true });
  assert.ok(rig.speed() < 0.5);
});

test('a spin from an impact is eased out rather than erased', () => {
  const rig = createRig();
  rig.body.yawRate = 3;
  rig.drive(DT);
  assert.ok(rig.body.yawRate > 2 && rig.body.yawRate < 3);
  rig.drive(1);
  assert.ok(Math.abs(rig.body.yawRate) < 0.01);
});

test('reset clears pedal and steering state', () => {
  const rig = createRig();
  rig.drive(2, { forward: true, steer: 1 });
  rig.controller.reset();
  assert.deepEqual(
    [rig.controller.state.drive, rig.controller.state.steer, rig.controller.telemetry.forwardSpeed],
    [0, 0, 0],
  );
});

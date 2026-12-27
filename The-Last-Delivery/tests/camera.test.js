import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyZoom,
  createFollowState,
  isoOffset,
  orthoFrustum,
  stepFollow,
} from '../src/camera/cameraMath.js';
import { CAMERA } from '../src/config/camera.js';
import { interpolatePose } from '../src/core/pose.js';
import { quaternionFromYaw, yawFromQuaternion } from '../src/core/heading.js';

test('the offset is a true isometric direction', () => {
  const { x, y, z } = isoOffset(Math.sqrt(3), CAMERA.azimuth, Math.atan(Math.SQRT1_2));
  for (const value of [x, y, z]) assert.ok(Math.abs(value - 1) < 1e-9);
});

test('zoom stays within its limits', () => {
  assert.equal(applyZoom(1, 100, CAMERA.zoom), CAMERA.zoom.min);
  assert.equal(applyZoom(1, -100, CAMERA.zoom), CAMERA.zoom.max);
});

test('the camera settles on a parked van and leads a moving one', () => {
  const parked = createFollowState(0, 0);
  for (let i = 0; i < 300; i += 1) stepFollow(parked, { x: 10, z: -5 }, { x: 0, z: 0 }, CAMERA, 1 / 60);
  assert.ok(Math.hypot(parked.x - 10, parked.z + 5) < 0.01);

  const moving = createFollowState(0, 0);
  const target = { x: 0, z: 0 };
  for (let i = 0; i < 300; i += 1) {
    target.z -= 24 / 60;
    stepFollow(moving, target, { x: 0, z: -24 }, CAMERA, 1 / 60);
  }
  const lead = target.z - moving.z;
  assert.ok(lead > 0 && lead < 8, `lead was ${lead}`);
});

test('the frustum keeps the aspect ratio in landscape and portrait', () => {
  for (const [width, height] of [[1920, 1080], [390, 844], [800, 800]]) {
    const f = orthoFrustum(width, height, CAMERA.viewHeight);
    assert.ok(Math.abs((f.right - f.left) / (f.top - f.bottom) - width / height) < 1e-9);
  }
});

test('render interpolation takes the short way round the circle', () => {
  const pose = (x, yaw) => ({ position: { x, y: 0, z: 0 }, rotation: quaternionFromYaw(yaw) });
  const middle = interpolatePose(pose(0, 3.1), pose(2, -3.1), 0.5);
  assert.equal(middle.position.x, 1);
  assert.ok(Math.abs(Math.abs(middle.yaw) - Math.PI) < 1e-6);
  assert.ok(Math.abs(yawFromQuaternion(quaternionFromYaw(1.2)) - 1.2) < 1e-9);
});

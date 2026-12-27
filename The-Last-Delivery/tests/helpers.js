// A stand-in for the physics body: integrates velocity on a flat plane, with no collisions.
import { headingBasis, quaternionFromYaw } from '../src/core/heading.js';
import { VAN } from '../src/config/vehicle.js';
import { VehicleController } from '../src/vehicle/vehicleController.js';

export const DT = 1 / 60;

export function createFakeBody() {
  const body = {
    position: { x: 0, y: 1, z: 0 },
    yaw: 0,
    linear: { x: 0, y: 0, z: 0 },
    yawRate: 0,
    getPose: () => ({ position: { ...body.position }, rotation: quaternionFromYaw(body.yaw) }),
    getMotion: () => ({ linearVelocity: { ...body.linear }, yawRate: body.yawRate }),
    setMotion(linear, yawRate) {
      body.linear = { ...linear };
      body.yawRate = yawRate;
    },
    integrate(dt) {
      body.position.x += body.linear.x * dt;
      body.position.z += body.linear.z * dt;
      body.yaw += body.yawRate * dt;
    },
  };
  return body;
}

export function createRig() {
  const body = createFakeBody();
  const controller = new VehicleController(body, VAN);
  const drive = (seconds, input = {}) => {
    const command = { forward: false, backward: false, steer: 0, handbrake: false, ...input };
    for (let i = 0; i < Math.round(seconds / DT); i += 1) {
      controller.update(command, DT);
      body.integrate(DT);
    }
    return controller.telemetry;
  };
  const speed = () => Math.hypot(body.linear.x, body.linear.z);
  /** Angle between where the van points and where it is actually going. */
  const slip = () => {
    const { forward, right } = headingBasis(body.yaw);
    const f = body.linear.x * forward.x + body.linear.z * forward.z;
    const l = body.linear.x * right.x + body.linear.z * right.z;
    return Math.atan2(Math.abs(l), Math.abs(f));
  };
  return { body, controller, drive, speed, slip };
}

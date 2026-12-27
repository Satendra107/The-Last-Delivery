import { headingBasis, yawFromQuaternion } from '../core/heading.js';
import { createDriveState, stepVehicleDynamics } from './vehicleDynamics.js';

/**
 * Applies the handling model to a body. The body only needs `getPose`, `getMotion` and
 * `setMotion`, which keeps this independent of both Rapier and the visuals.
 */
export class VehicleController {
  constructor(body, config) {
    this.body = body;
    this.config = config;
    this.reset();
  }

  /** Swaps the handling numbers (upgrades, cargo, surface) without disturbing the motion. */
  setConfig(config) {
    this.config = config;
  }

  reset() {
    this.state = createDriveState(this.config);
    this.telemetry = {
      forwardSpeed: 0,
      lateralSpeed: 0,
      yawRate: 0,
      steer: 0,
      acceleration: 0,
      braking: false,
    };
  }

  /** Call once per fixed step, before the physics world steps. */
  update(command, dt) {
    const { linearVelocity, yawRate } = this.body.getMotion();
    const { forward, right } = headingBasis(yawFromQuaternion(this.body.getPose().rotation));

    const forwardSpeed = linearVelocity.x * forward.x + linearVelocity.z * forward.z;
    const lateralSpeed = linearVelocity.x * right.x + linearVelocity.z * right.z;

    const next = stepVehicleDynamics(
      this.state,
      command,
      { forwardSpeed, lateralSpeed, yawRate },
      this.config,
      dt,
    );

    this.body.setMotion(
      {
        x: forward.x * next.forwardSpeed + right.x * next.lateralSpeed,
        y: linearVelocity.y, // leave gravity to the physics engine
        z: forward.z * next.forwardSpeed + right.z * next.lateralSpeed,
      },
      next.yawRate,
    );

    this.telemetry = {
      ...next,
      steer: this.state.steer,
      acceleration: (next.forwardSpeed - forwardSpeed) / dt,
      braking: this.state.brake > 0 || command.handbrake,
    };
  }
}

// Arcade handling model. Pure maths: no rendering or physics-engine imports, so it is unit-testable.
import { clamp, damp, lerp, moveToward } from '../core/math.js';

// Below this speed (m/s), a pedal pressed against the direction of travel drives instead of braking.
const STANDSTILL_SPEED = 0.5;

export function createDriveState(config) {
  return { drive: 0, brake: 0, steer: 0, grip: config.lateralGrip, reversing: false };
}

/** W and S mean "go that way", or "brake" while still rolling the other way. */
function readPedals({ forward, backward }, speed) {
  if (forward && backward) return { drive: 0, brake: true };
  if (forward) {
    return speed < -STANDSTILL_SPEED ? { drive: 0, brake: true } : { drive: 1, brake: false };
  }
  if (backward) {
    return speed > STANDSTILL_SPEED ? { drive: 0, brake: true } : { drive: -1, brake: false };
  }
  return { drive: 0, brake: false };
}

function updatePedals(state, command, speed, config, dt) {
  const pedals = readPedals(command, speed);

  if (pedals.brake) {
    state.drive = 0;
    state.brake = moveToward(state.brake, 1, config.brakeRiseRate * dt);
  } else {
    state.brake = 0;
    const pressing = Math.abs(pedals.drive) > Math.abs(state.drive);
    const rate = pressing ? config.throttleRiseRate : config.throttleFallRate;
    state.drive = moveToward(state.drive, pedals.drive, rate * dt);
  }
}

function stepLongitudinal(speed, state, command, config, dt) {
  let next = moveToward(speed, 0, config.brakeDeceleration * state.brake * dt);

  const forwardGear = state.drive >= 0;
  const limit = forwardGear ? config.maxForwardSpeed : config.maxReverseSpeed;
  const power = forwardGear ? config.engineAcceleration : config.reverseAcceleration;
  // Torque fades as speed approaches the limit, which gives a soft top speed.
  const alongDrive = Math.max(0, next * Math.sign(state.drive));
  const headroom = clamp(1 - (alongDrive / limit) ** 2, 0, 1);
  next += state.drive * power * headroom * dt;

  // Coasting resistance fades as the pedal goes down, so it doesn't lower the configured top speed.
  const resistance = config.rollingResistance + config.aerodynamicDrag * next * next;
  next = moveToward(next, 0, resistance * (1 - Math.abs(state.drive)) * dt);

  // The limit can drop under the current speed (dirt, empty tank), so ease down to it.
  if (Math.abs(next) > limit) {
    next = moveToward(next, Math.sign(next) * limit, config.rollingResistance * 3 * dt);
  }

  if (command.handbrake) next = moveToward(next, 0, config.handbrakeDeceleration * dt);
  return next;
}

function requestedYawRate(state, command, speed, config) {
  // No turning on the spot, and less twitchy steering at high speed.
  const authority = clamp(speed / config.fullSteerSpeed, 0, 1);
  const fastBlend = clamp(
    (speed - config.fullSteerSpeed) / (config.maxForwardSpeed - config.fullSteerSpeed),
    0,
    1,
  );
  let limit = lerp(config.lowSpeedYawRate, config.highSpeedYawRate, fastBlend);
  if (command.handbrake) limit *= config.handbrakeYawMultiplier;

  return state.steer * (state.reversing ? -1 : 1) * authority * limit;
}

/**
 * Advances the handling model by one fixed step.
 * `motion` is what the physics engine reports after collisions, in the vehicle's own frame,
 * so impacts are respected and momentum carries over. Mutates `state`; returns the new motion.
 */
export function stepVehicleDynamics(state, command, motion, config, dt) {
  const { forwardSpeed, lateralSpeed } = motion;
  updatePedals(state, command, forwardSpeed, config, dt);

  const releasing =
    Math.abs(command.steer) < Math.abs(state.steer) || command.steer * state.steer < 0;
  const steerRate = releasing ? config.steerReturnRate : config.steerRiseRate;
  state.steer = moveToward(state.steer, command.steer, steerRate * dt);

  // Latch the travel direction while sliding so steering doesn't flip back and forth in a drift.
  if (!command.handbrake && Math.abs(forwardSpeed) >= Math.abs(lateralSpeed)) {
    state.reversing = forwardSpeed < -0.1;
  }

  // Handbrake drops grip at once; it returns gradually so a drift doesn't snap straight.
  const recovery = (config.lateralGrip - config.driftGrip) * config.gripRecoveryRate * dt;
  state.grip = command.handbrake
    ? config.driftGrip
    : moveToward(state.grip, config.lateralGrip, recovery);

  let nextForward = stepLongitudinal(forwardSpeed, state, command, config, dt);
  const nextLateral = lateralSpeed * Math.exp(-state.grip * dt);

  // Tyres redirect part of the sideways momentum along the heading instead of scrubbing it all.
  if (state.brake === 0 && Math.abs(nextForward) > 1) {
    const recovered = config.gripSpeedRetention * (lateralSpeed ** 2 - nextLateral ** 2);
    const limit = nextForward > 0 ? config.maxForwardSpeed : config.maxReverseSpeed;
    const cap = Math.max(Math.abs(nextForward), limit);
    nextForward =
      Math.sign(nextForward) * Math.min(Math.sqrt(nextForward ** 2 + recovered), cap);
  }

  const speed = Math.hypot(forwardSpeed, lateralSpeed);
  const target = requestedYawRate(state, command, speed, config);
  // Easing toward the target (rather than assigning it) lets impacts spin the van briefly.
  const yawRate = damp(motion.yawRate, target, config.yawResponse, dt);

  return { forwardSpeed: nextForward, lateralSpeed: nextLateral, yawRate };
}

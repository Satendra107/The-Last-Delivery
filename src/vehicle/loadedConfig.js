/** The van's handling with `cargoKg` on board. An empty van gets the original config back. */
export function loadedConfig(config, cargoKg) {
  if (!cargoKg) return config;
  const ratio = config.mass / (config.mass + cargoKg); // below 1
  const steering = 0.5 + 0.5 * ratio; // steering suffers half as much as acceleration
  return Object.freeze({
    ...config,
    engineAcceleration: config.engineAcceleration * ratio,
    reverseAcceleration: config.reverseAcceleration * ratio,
    brakeDeceleration: config.brakeDeceleration * ratio,
    handbrakeDeceleration: config.handbrakeDeceleration * ratio,
    lateralGrip: config.lateralGrip * ratio,
    driftGrip: config.driftGrip * ratio,
    yawResponse: config.yawResponse * ratio,
    lowSpeedYawRate: config.lowSpeedYawRate * steering,
    highSpeedYawRate: config.highSpeedYawRate * steering,
  });
}

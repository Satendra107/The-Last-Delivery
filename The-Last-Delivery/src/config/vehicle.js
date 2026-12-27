// Every handling number for the van. Units: metres, seconds, kilograms, radians.
export const VAN = Object.freeze({
  size: Object.freeze({ width: 2.2, height: 2, length: 4.6 }), // collider and placeholder mesh
  mass: 1800,

  // Speed limits
  maxForwardSpeed: 24, // m/s (about 86 km/h)
  maxReverseSpeed: 8,

  // Longitudinal (m/s²)
  engineAcceleration: 11,
  reverseAcceleration: 6,
  brakeDeceleration: 22,
  handbrakeDeceleration: 5,
  rollingResistance: 2.2, // applies while coasting
  aerodynamicDrag: 0.004, // multiplied by speed²

  // Pedal ramps (full travels per second)
  throttleRiseRate: 4,
  throttleFallRate: 8,
  brakeRiseRate: 8,

  // Steering
  steerRiseRate: 5,
  steerReturnRate: 8,
  lowSpeedYawRate: 2.1, // rad/s turn rate at parking speeds
  highSpeedYawRate: 1.15, // rad/s turn rate at top speed
  fullSteerSpeed: 6, // m/s needed for full steering authority
  yawResponse: 10, // how fast the body reaches the requested turn rate (1/s)

  // Tyres
  lateralGrip: 9, // how fast sideways slip is removed (1/s)
  driftGrip: 1.6, // same, with the handbrake held
  gripRecoveryRate: 2.5, // grip returns in 1 / rate seconds after release
  gripSpeedRetention: 0.6, // share of scrubbed slip speed redirected forward (0..1)
  handbrakeYawMultiplier: 1.3,

  maxVisualSteerAngle: 0.5, // front wheel mesh only

  collider: Object.freeze({
    friction: 0, // grip is modelled by the controller, not by contact friction
    restitution: 0.15,
    cornerRadius: 0.25, // rounded corners deflect instead of snagging
  }),
});

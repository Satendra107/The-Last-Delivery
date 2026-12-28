// Visual-only springs for the van body: pitch under braking, roll in corners, bounce on rough
// ground and after knocks. Physics is untouched.
const clamp = (v, limit) => Math.min(limit, Math.max(-limit, v));

function spring(state, target, stiffness, damping, dt) {
  state.velocity += ((target - state.value) * stiffness - state.velocity * damping) * dt;
  state.value += state.velocity * dt;
}

export function createSuspension() {
  const heave = { value: 0, velocity: 0 };
  const pitch = { value: 0, velocity: 0 };
  const roll = { value: 0, velocity: 0 };
  let travelled = 0;

  return {
    /** A sudden hit, 0 to 1. */
    kick(strength) {
      const force = Math.min(1, Math.max(0, strength));
      heave.velocity -= force * 0.9;
      roll.velocity += force * 0.35;
    },

    step(dt, { forwardSpeed, yawRate, acceleration }, { roughness = 0, loaded = false } = {}) {
      const time = Math.min(dt, 1 / 30); // springs blow up on very long frames
      travelled += Math.abs(forwardSpeed) * time;
      const pace = Math.min(1, Math.abs(forwardSpeed) / 8);
      const bumps = (Math.sin(travelled * 4.1) + Math.sin(travelled * 7.3)) * 0.5;
      const road = bumps * pace * (0.006 + roughness * 0.045);
      spring(heave, road - (loaded ? 0.05 : 0), 140, 12, time);
      spring(pitch, clamp(acceleration * 0.0026, 0.055), 90, 11, time);
      spring(roll, clamp(-yawRate * forwardSpeed * 0.0024, 0.065), 80, 10, time);
      return {
        heave: clamp(heave.value, 0.14),
        pitch: clamp(pitch.value, 0.08),
        roll: clamp(roll.value + bumps * pace * roughness * 0.02, 0.09),
        wheel: Math.abs(bumps) * pace * roughness * 0.06,
      };
    },
  };
}

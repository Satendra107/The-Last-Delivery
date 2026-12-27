import { clamp, damp } from '../core/math.js';

/** Offset from the focus point to the camera. */
export function isoOffset(distance, azimuth, elevation) {
  const horizontal = distance * Math.cos(elevation);
  return {
    x: horizontal * Math.sin(azimuth),
    y: distance * Math.sin(elevation),
    z: horizontal * Math.cos(azimuth),
  };
}

export function applyZoom(zoom, notches, { min, max, wheelStep }) {
  return clamp(zoom * wheelStep ** -notches, min, max);
}

export function createFollowState(x, z) {
  return { x, z, leadX: 0, leadZ: 0 };
}

/** Eases the focus toward the target, leading it in the direction of travel. */
export function stepFollow(state, target, velocity, config, dt) {
  // The lead is smoothed separately so a sudden stop against a wall doesn't jerk the view.
  state.leadX = damp(state.leadX, velocity.x * config.lookAheadTime, config.lookAheadRate, dt);
  state.leadZ = damp(state.leadZ, velocity.z * config.lookAheadTime, config.lookAheadRate, dt);
  state.x = damp(state.x, target.x + state.leadX, config.followRate, dt);
  state.z = damp(state.z, target.z + state.leadZ, config.followRate, dt);
  return state;
}

export function orthoFrustum(width, height, viewHeight) {
  const aspect = width / height;
  // On portrait screens show more vertically so the horizontal view doesn't get tiny.
  const halfHeight = viewHeight / 2 / clamp(aspect, 0.6, 1);
  const halfWidth = halfHeight * aspect;
  return { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight };
}

import { yawFromQuaternion } from './heading.js';
import { lerp, lerpAngle } from './math.js';

/** Blends two physics poses for rendering between fixed steps. */
export function interpolatePose(from, to, alpha) {
  return {
    position: {
      x: lerp(from.position.x, to.position.x, alpha),
      y: lerp(from.position.y, to.position.y, alpha),
      z: lerp(from.position.z, to.position.z, alpha),
    },
    yaw: lerpAngle(yawFromQuaternion(from.rotation), yawFromQuaternion(to.rotation), alpha),
  };
}

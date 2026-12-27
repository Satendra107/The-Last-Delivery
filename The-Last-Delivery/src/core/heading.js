/*
 * World convention: +Y is up. At yaw 0 a vehicle faces -Z and its right-hand side is +X.
 * Positive yaw turns counter-clockwise seen from above, which is to the driver's left.
 */

export function quaternionFromYaw(yaw) {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

export function yawFromQuaternion({ x, y, z, w }) {
  return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
}

export function headingBasis(yaw) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { forward: { x: -sin, z: -cos }, right: { x: cos, z: -sin } };
}

// Small helpers for hand-placing things. Layout is authored; only minor decoration is randomised,
// with a fixed seed, so the city is identical on every run.

export const at = (kind, x, z, extra = {}) => ({ kind, x, z, yaw: 0, ...extra });

/** A fence between two points. */
export function fence(x1, z1, x2, z2, style = 'picket') {
  return at('fence', (x1 + x2) / 2, (z1 + z2) / 2, {
    yaw: Math.atan2(-(z2 - z1), x2 - x1),
    length: Math.hypot(x2 - x1, z2 - z1),
    style,
  });
}

/** Mulberry32: tiny deterministic random generator. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const insideRect = (x, z, r, margin = 0) =>
  Math.abs(x - r.x) < r.width / 2 + margin && Math.abs(z - r.z) < r.depth / 2 + margin;

/** True when a circle touches a world-space collider. */
export function touchesSolid(x, z, radius, solid) {
  const dx = x - solid.x;
  const dz = z - solid.z;
  if (solid.shape === 'cylinder') return Math.hypot(dx, dz) < solid.radius + radius;
  const cos = Math.cos(solid.yaw);
  const sin = Math.sin(solid.yaw);
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  const overX = Math.max(Math.abs(localX) - solid.width / 2, 0);
  const overZ = Math.max(Math.abs(localZ) - solid.depth / 2, 0);
  return Math.hypot(overX, overZ) < radius || (overX === 0 && overZ === 0);
}

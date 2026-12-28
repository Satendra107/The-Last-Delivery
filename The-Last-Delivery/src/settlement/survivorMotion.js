// What a survivor is doing at a moment in time: stroll, pause, stroll back, wave at the van,
// and get out of its way. Pure and cheap; no pathfinding.
export const WALK_REACH = 0.8; // metres either side of home
const STEP_ASIDE = 3.2;
const NOTICE = 9;

export function survivorPose(person, time, van) {
  const phase = person.x * 0.7 + person.z * 1.3;
  const cycle = time * 0.55 + phase;
  const wave = Math.sin(cycle);
  // Flattened sine: they linger at each end before walking back.
  const along = Math.max(-1, Math.min(1, wave * 1.6));
  const walking = Math.abs(wave * 1.6) < 1;
  const direction = Math.cos(cycle) >= 0 ? 1 : -1;
  let x = person.x + Math.sin(person.yaw) * along * WALK_REACH;
  let z = person.z + Math.cos(person.yaw) * along * WALK_REACH;
  let yaw = direction > 0 ? person.yaw : person.yaw + Math.PI;
  let swing = walking ? Math.sin(time * 7 + phase) * 0.6 : 0;
  let raise = 0;

  const dx = x - van.x;
  const dz = z - van.z;
  const distance = Math.hypot(dx, dz);
  if (distance < STEP_ASIDE) {
    const push = (STEP_ASIDE - distance) / Math.max(distance, 0.1);
    x += dx * push;
    z += dz * push;
    yaw = Math.atan2(dx, dz);
    swing = Math.sin(time * 11 + phase) * 0.8;
  } else if (distance < NOTICE && (van.speed ?? 0) < 2) {
    yaw = Math.atan2(-dx, -dz); // turn and wave
    swing = 0;
    raise = 2.6 + Math.sin(time * 8 + phase) * 0.3;
  }
  return { x, z, yaw, swing, raise };
}

// What the road does to the van. Pure functions over the hazard data.
import { HAZARD_TYPES } from '../config/hazards.js';
import { insideRect, touchesSolid } from './placement.js';

const LABELS = { fallenTree: 'Fallen tree', car: 'Abandoned vehicle', truck: 'Abandoned truck', rubble: 'Rubble', jersey: 'Barrier' };

export const hazardAt = (zones, x, z) => zones.find((zone) => insideRect(x, z, zone)) ?? null;

/** Condition lost on entering a zone at `speed`, before armor and suspension. */
export function joltDamage(zone, speed) {
  const jolt = zone && HAZARD_TYPES[zone.type].jolt;
  return jolt ? Math.max(0, speed - jolt.above) * jolt.perSpeed : 0;
}

/** Condition lost by driving `speed` for `dt` seconds inside a zone. */
export function wearDamage(zone, speed, dt) {
  const wear = zone && HAZARD_TYPES[zone.type].wear;
  return wear && speed > wear.above ? wear.perMetre * speed * dt : 0;
}

/** The first hazard along the direction of travel, or ''. `obstacles` are solid road blockers. */
export function warningAhead(zones, obstacles, position, velocity) {
  const speed = Math.hypot(velocity.x, velocity.z);
  if (speed < 3) return '';
  for (let distance = 6; distance <= 27; distance += 3) {
    const x = position.x + (velocity.x / speed) * distance;
    const z = position.z + (velocity.z / speed) * distance;
    const zone = hazardAt(zones, x, z);
    if (zone && !insideRect(position.x, position.z, zone)) return `${HAZARD_TYPES[zone.type].label} ahead`;
    const block = obstacles.find((o) => touchesSolid(x, z, 1.5, o));
    if (block) return `${LABELS[block.kind] ?? 'Obstacle'} ahead`;
  }
  return '';
}

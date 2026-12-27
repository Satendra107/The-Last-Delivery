// The random event clock. Pure: the random source is passed in, so it can be tested.
import { EVENTS } from '../config/events.js';

export const createEventState = () => ({ serial: 0, cooldown: EVENTS.firstDelay, active: null });

/** True when a saved state refers only to things that still exist. */
export function isEventState(state) {
  if (!state || !Number.isInteger(state.serial) || !Number.isFinite(state.cooldown)) return false;
  const { active } = state;
  return (
    active === null ||
    (Number.isFinite(active?.remaining) &&
      EVENTS.types.some((t) => t.id === active.type) &&
      EVENTS.spots.some((s) => s.id === active.spot))
  );
}

/** `serial` goes up on every spawn and removal, which is how a stale tab is detected. */
export function endEvent(state, random) {
  const [min, max] = EVENTS.interval;
  return { serial: state.serial + 1, cooldown: min + random() * (max - min), active: null };
}

export function stepEvents(state, dt, van, random) {
  if (state.active) {
    const remaining = state.active.remaining - dt;
    if (remaining <= 0) return { state: endEvent(state, random), expired: true };
    return { state: { ...state, active: { ...state.active, remaining } } };
  }
  const cooldown = state.cooldown - dt;
  if (cooldown > 0) return { state: { ...state, cooldown } };

  const far = EVENTS.spots.filter((s) => Math.hypot(s.x - van.x, s.z - van.z) >= EVENTS.minDistance);
  if (!far.length) return { state: { ...state, cooldown: 5 } };
  const pick = (list) => list[Math.floor(random() * list.length)];
  const active = { type: pick(EVENTS.types).id, spot: pick(far).id, remaining: EVENTS.lifetime };
  return { state: { serial: state.serial + 1, cooldown: 0, active }, spawned: true };
}

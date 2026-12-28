// How the engine should sound for a given speed and pedal. Pure, so it can be tested.
const GEARS = [0, 6.5, 12, 18, 40]; // m/s at which each gear begins and ends

export function engineSound({ speed, throttle = 0, empty = false }) {
  const pace = Math.abs(speed);
  let gear = 0;
  while (gear < GEARS.length - 2 && pace >= GEARS[gear + 1]) gear += 1;
  const span = gear === GEARS.length - 2 ? 12 : GEARS[gear + 1] - GEARS[gear];
  const rev = Math.min(1, (pace - GEARS[gear]) / span);
  const load = Math.min(1, Math.max(0, throttle));
  const coasting = load === 0 && pace > 3; // off the pedal: duller and quieter
  return {
    gear: gear + 1,
    coasting,
    frequency: 42 + rev * 46 + gear * 9 + (gear ? 12 : 0) + load * 6,
    cutoff: (260 + rev * 420 + load * 520) * (coasting ? 0.7 : 1),
    gain: (0.05 + rev * 0.035 + load * 0.06) * (coasting ? 0.8 : 1) * (empty ? 0.5 : 1),
  };
}

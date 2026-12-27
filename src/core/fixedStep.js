import { clamp } from './math.js';

/** Accumulator that turns variable frame times into fixed-size simulation steps. */
export function createFixedStepper({ stepSize, maxSubSteps = 5 }) {
  let accumulator = 0;
  // Tolerance stops float rounding from turning an exact 1/60 s frame into zero steps.
  const epsilon = stepSize * 1e-6;

  return {
    /** Runs the due updates; `alpha` is how far rendering is between the last two steps. */
    advance(elapsed, update) {
      // Cap long stalls so the simulation never spirals while trying to catch up.
      accumulator += clamp(elapsed, 0, stepSize * maxSubSteps);

      let steps = 0;
      while (accumulator >= stepSize - epsilon && steps < maxSubSteps) {
        update(stepSize);
        accumulator -= stepSize;
        steps += 1;
      }
      if (accumulator >= stepSize) accumulator %= stepSize;
      accumulator = Math.max(accumulator, 0);

      return { steps, alpha: accumulator / stepSize };
    },
  };
}

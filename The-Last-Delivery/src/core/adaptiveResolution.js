// Lowers the render resolution a step when frames are consistently slow, and restores it when
// there is room again. Pure: the caller applies the scale.
const STEPS = [1, 0.85, 0.75];
const WINDOW = 3; // seconds averaged before deciding
const SLOW = 1 / 45;
const FAST = 1 / 57;

export function createResolutionScaler() {
  let step = 0;
  let time = 0;
  let frames = 0;
  let calm = 0;
  let patience = 2; // fast windows needed before stepping back up

  return {
    get scale() {
      return STEPS[step];
    },

    /** Returns true when the scale changed. Paused frames (zero) are ignored. */
    sample(frameDt) {
      if (frameDt <= 0) return false;
      time += frameDt;
      frames += 1;
      if (time < WINDOW) return false;
      const average = time / frames;
      time = frames = 0;
      if (average > SLOW && step < STEPS.length - 1) {
        step += 1;
        calm = 0;
        patience = Math.min(32, patience * 2); // don't flip back and forth
        return true;
      }
      calm = average < FAST ? calm + 1 : 0;
      if (calm >= patience && step > 0) {
        step -= 1;
        calm = 0;
        return true;
      }
      return false;
    },
  };
}

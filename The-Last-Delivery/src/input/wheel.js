import { clamp } from '../core/math.js';

/** Collects mouse-wheel and trackpad scroll over `element` without scrolling or zooming the page. */
export function createWheelInput(element) {
  let notches = 0;

  const onWheel = (event) => {
    event.preventDefault();
    // Normalise line and page deltas to pixels, then to about one unit per mouse notch.
    const pixelsPerUnit = event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 800 : 1;
    notches += clamp((event.deltaY * pixelsPerUnit) / 100, -3, 3);
  };
  element.addEventListener('wheel', onWheel, { passive: false });

  return {
    /** Scroll since the last call. Positive means "zoom out". */
    consume() {
      const value = notches;
      notches = 0;
      return value;
    },
  };
}

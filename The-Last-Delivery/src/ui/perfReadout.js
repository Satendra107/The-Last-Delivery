/** Toggleable frame rate and draw-call readout, for checking performance while driving. */
export function createPerfReadout(parent, renderer) {
  const element = parent.ownerDocument.createElement('div');
  element.id = 'perf';
  element.hidden = true;
  parent.appendChild(element);

  let frames = 0;
  let worst = 0;
  let previous = performance.now();
  let since = previous;

  return {
    toggle() {
      element.hidden = !element.hidden;
    },
    /** Call right after rendering, so the renderer's counters are current. */
    frame() {
      const now = performance.now();
      worst = Math.max(worst, now - previous);
      previous = now;
      frames += 1;
      if (now - since < 500) return;
      if (!element.hidden) {
        const { calls, triangles } = renderer.info.render;
        element.textContent =
          `${Math.round((frames * 1000) / (now - since))} fps  worst ${worst.toFixed(1)} ms\n` +
          `${calls} draw calls  ${triangles.toLocaleString('en')} triangles`;
      }
      frames = 0;
      worst = 0;
      since = now;
    },
  };
}

/**
 * Drives update/render from requestAnimationFrame.
 * - Hidden tab: the loop stops completely.
 * - Unfocused window: rendering continues (so resizes look right) but the simulation pauses.
 * In both cases the elapsed time is discarded on resume, so nothing jumps ahead.
 */
export class GameLoop {
  constructor({ stepper, update, render, onPauseChange = () => {}, win = window, doc = document }) {
    this.stepper = stepper;
    this.update = update;
    this.render = render;
    this.onPauseChange = onPauseChange;
    this.win = win;
    this.doc = doc;

    this.running = false;
    this.blurred = false;
    this.hidden = false;
    this.frameId = null;
    this.lastTime = null;
    this.alpha = 0;

    this.listeners = [
      [win, 'blur', () => this.setBlurred(true)],
      [win, 'focus', () => this.setBlurred(false)],
      // Fallback for embedded pages where a click doesn't always raise "focus".
      [win, 'pointerdown', () => this.setBlurred(false)],
      [doc, 'visibilitychange', () => this.setHidden(doc.hidden)],
    ];
  }

  get paused() {
    return this.blurred || this.hidden;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.hidden = Boolean(this.doc.hidden);
    this.lastTime = null;
    for (const [target, type, handler] of this.listeners) target.addEventListener(type, handler);
    this.onPauseChange(this.paused);
    this.schedule();
  }

  stop() {
    this.running = false;
    for (const [target, type, handler] of this.listeners) target.removeEventListener(type, handler);
    this.cancel();
  }

  schedule() {
    if (!this.running || this.hidden || this.frameId !== null) return;
    this.frameId = this.win.requestAnimationFrame(this.tick);
  }

  cancel() {
    if (this.frameId === null) return;
    this.win.cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  tick = (time) => {
    this.frameId = null;
    const elapsed = this.lastTime === null ? 0 : Math.max(0, (time - this.lastTime) / 1000);
    this.lastTime = time;

    let frameDt = 0;
    if (!this.paused) {
      frameDt = Math.min(elapsed, 0.1);
      this.alpha = this.stepper.advance(elapsed, this.update).alpha;
    }
    this.render(this.alpha, frameDt);
    this.schedule();
  };

  setBlurred(blurred) {
    if (this.blurred === blurred) return;
    this.blurred = blurred;
    this.lastTime = null;
    this.onPauseChange(this.paused);
  }

  setHidden(hidden) {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    this.lastTime = null;
    if (hidden) this.cancel();
    else this.schedule();
    this.onPauseChange(this.paused);
  }
}

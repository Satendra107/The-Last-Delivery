/** Tracks held keys by physical position (`event.code`), so AZERTY and friends work too. */
export class KeyboardInput {
  constructor({ codes, target = window, doc = document }) {
    this.codes = new Set(codes);
    this.held = new Set();
    this.pressed = new Set(); // went down since last consumed

    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    // Key-up never arrives if focus is lost mid-press, so release everything.
    target.addEventListener('blur', this.clear);
    doc.addEventListener('visibilitychange', this.clear);
  }

  onKeyDown = (event) => {
    if (!this.codes.has(event.code)) return;
    // Leave browser shortcuts such as Ctrl+R, Cmd+W and Ctrl+/- alone.
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    event.preventDefault(); // stops Space and friends from scrolling the page
    if (!event.repeat && !this.held.has(event.code)) this.pressed.add(event.code);
    this.held.add(event.code);
  };

  onKeyUp = (event) => {
    // macOS swallows key-up events while Cmd is held, so drop everything when Cmd is released.
    if (event.code?.startsWith('Meta')) {
      this.clear();
      return;
    }
    if (!this.codes.has(event.code)) return;
    event.preventDefault();
    this.held.delete(event.code);
  };

  clear = () => {
    this.held.clear();
    this.pressed.clear();
  };

  isDown(codes) {
    return codes.some((code) => this.held.has(code));
  }

  /** True once per physical press. */
  consumePress(codes) {
    let found = false;
    for (const code of codes) found = this.pressed.delete(code) || found;
    return found;
  }
}

export const KEY_BINDINGS = Object.freeze({
  forward: ['KeyW'],
  backward: ['KeyS'],
  left: ['KeyA'],
  right: ['KeyD'],
  handbrake: ['Space'],
  reset: ['KeyR'],
  stats: ['KeyP'],
  mute: ['KeyM'],
  interact: ['KeyE'],
  close: ['Escape'],
  cancelJob: ['KeyX'],
  // In the order contracts are listed on the job board
  pick1: ['Digit1'],
  pick2: ['Digit2'],
  pick3: ['Digit3'],
  pick4: ['Digit4'],
  pick5: ['Digit5'],
  pick6: ['Digit6'],
  pick7: ['Digit7'],
  pick8: ['Digit8'],
  zoomIn: ['Equal', 'NumpadAdd'],
  zoomOut: ['Minus', 'NumpadSubtract'],
});

export const ALL_BOUND_CODES = Object.values(KEY_BINDINGS).flat();

/** Translates raw keys into the device-independent command the vehicle understands. */
export function readDriveCommand(keyboard, bindings = KEY_BINDINGS) {
  return {
    forward: keyboard.isDown(bindings.forward),
    backward: keyboard.isDown(bindings.backward),
    // +1 steers left (positive yaw), -1 steers right.
    steer: Number(keyboard.isDown(bindings.left)) - Number(keyboard.isDown(bindings.right)),
    handbrake: keyboard.isDown(bindings.handbrake),
  };
}

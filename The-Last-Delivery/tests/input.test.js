import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_BOUND_CODES, KEY_BINDINGS, readDriveCommand } from '../src/input/controls.js';
import { KeyboardInput } from '../src/input/keyboard.js';
import { createWheelInput } from '../src/input/wheel.js';

function setup() {
  const target = new EventTarget();
  const doc = new EventTarget();
  const keyboard = new KeyboardInput({ codes: ALL_BOUND_CODES, target, doc });
  const send = (type, code, extra = {}) => {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, ...extra });
    target.dispatchEvent(event);
    return event;
  };
  return { target, doc, keyboard, send };
}

test('WASD and Space map to the drive command and are kept from the page', () => {
  const { keyboard, send } = setup();
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']) {
    assert.equal(send('keydown', code).defaultPrevented, true, code);
  }
  assert.deepEqual(readDriveCommand(keyboard), {
    forward: true,
    backward: true,
    steer: 0,
    handbrake: true,
  });
  send('keyup', 'KeyD');
  assert.equal(readDriveCommand(keyboard).steer, 1);
});

test('browser shortcuts and unbound keys are left alone', () => {
  const { keyboard, send } = setup();
  assert.equal(send('keydown', 'KeyR', { ctrlKey: true }).defaultPrevented, false);
  assert.equal(send('keydown', 'KeyW', { metaKey: true }).defaultPrevented, false);
  assert.equal(send('keydown', 'Tab').defaultPrevented, false);
  assert.equal(keyboard.held.size, 0);
});

test('blur and tab switches release held keys', () => {
  const { target, doc, keyboard, send } = setup();
  send('keydown', 'KeyW');
  target.dispatchEvent(new Event('blur'));
  assert.equal(keyboard.held.size, 0);
  send('keydown', 'KeyW');
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(keyboard.held.size, 0);
});

test('a press is consumed once, even with key repeat', () => {
  const { keyboard, send } = setup();
  send('keydown', 'KeyR');
  assert.equal(keyboard.consumePress(KEY_BINDINGS.reset), true);
  send('keydown', 'KeyR', { repeat: true });
  assert.equal(keyboard.consumePress(KEY_BINDINGS.reset), false);
});

test('wheel input accumulates, normalises and blocks page scrolling', () => {
  const element = new EventTarget();
  const wheel = createWheelInput(element);
  const scroll = (deltaY, deltaMode = 0) => {
    const event = Object.assign(new Event('wheel', { cancelable: true }), { deltaY, deltaMode });
    element.dispatchEvent(event);
    return event;
  };
  assert.equal(scroll(100).defaultPrevented, true);
  scroll(3, 1);
  assert.ok(Math.abs(wheel.consume() - 1.99) < 1e-9);
  assert.equal(wheel.consume(), 0);
});

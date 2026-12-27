import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFixedStepper } from '../src/core/fixedStep.js';
import { GameLoop } from '../src/core/gameLoop.js';

const STEP = 1 / 60;

test('simulation rate does not depend on frame rate', () => {
  for (const fps of [30, 60, 144, 240]) {
    const stepper = createFixedStepper({ stepSize: STEP });
    let steps = 0;
    for (let i = 0; i < fps * 2; i += 1) stepper.advance(1 / fps, () => (steps += 1));
    assert.ok(Math.abs(steps - 120) <= 1, `${fps} fps ran ${steps} steps`);
  }
});

test('a long stall is capped', () => {
  const stepper = createFixedStepper({ stepSize: STEP, maxSubSteps: 5 });
  let steps = 0;
  const { alpha } = stepper.advance(10, () => (steps += 1));
  assert.equal(steps, 5);
  assert.ok(alpha >= 0 && alpha < 1);
});

function createHarness() {
  let queued = null;
  const win = new EventTarget();
  win.requestAnimationFrame = (callback) => ((queued = callback), 1);
  win.cancelAnimationFrame = () => (queued = null);
  const doc = new EventTarget();
  doc.hidden = false;

  const counts = { updates: 0, renders: 0, paused: false };
  const loop = new GameLoop({
    stepper: createFixedStepper({ stepSize: STEP }),
    update: () => (counts.updates += 1),
    render: () => (counts.renders += 1),
    onPauseChange: (paused) => (counts.paused = paused),
    win,
    doc,
  });
  const frame = (time) => {
    const callback = queued;
    queued = null;
    callback?.(time);
    return Boolean(callback);
  };
  const setHidden = (hidden) => {
    doc.hidden = hidden;
    doc.dispatchEvent(new Event('visibilitychange'));
  };
  return { loop, win, counts, frame, setHidden };
}

test('blur pauses the simulation but keeps rendering; focus resumes without catch-up', () => {
  const { loop, win, counts, frame } = createHarness();
  loop.start();
  frame(0);
  frame(17);
  assert.equal(counts.updates, 1);

  win.dispatchEvent(new Event('blur'));
  assert.equal(counts.paused, true);
  frame(1000);
  frame(2000);
  assert.equal(counts.updates, 1);
  assert.equal(counts.renders, 4);

  win.dispatchEvent(new Event('focus'));
  frame(60000);
  assert.equal(counts.updates, 1, 'the first frame after resume has no elapsed time');
  frame(60017);
  assert.equal(counts.updates, 2);
});

test('a hidden tab stops the loop and a visible one restarts it', () => {
  const { loop, counts, frame, setHidden } = createHarness();
  loop.start();
  frame(0);
  setHidden(true);
  assert.equal(counts.paused, true);
  assert.equal(frame(16), false, 'no frame is scheduled');
  setHidden(false);
  assert.equal(frame(90000), true);
  assert.equal(counts.updates, 0);
});

test('stop removes listeners', () => {
  const { loop, win, frame } = createHarness();
  loop.start();
  loop.stop();
  win.dispatchEvent(new Event('blur'));
  assert.equal(loop.paused, false);
  assert.equal(frame(0), false);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadSettings, normaliseSettings, saveSettings } from '../src/audio/audioSettings.js';
import { createAudio } from '../src/audio/audioSystem.js';
import { engineSound } from '../src/audio/engineModel.js';
import { AUDIO } from '../src/config/audio.js';
import { createResolutionScaler } from '../src/core/adaptiveResolution.js';
import { createParticlePool } from '../src/effects/particlePool.js';
import { PARTICLES } from '../src/effects/presets.js';
import { createFeedback } from '../src/feedback.js';
import { buildRestoration } from '../src/rendering/assets/restoration.js';
import { SETTLEMENTS } from '../src/config/settlements.js';
import { survivorPose, WALK_REACH } from '../src/settlement/survivorMotion.js';
import { createSuspension } from '../src/vehicle/suspension.js';
import { WORLD } from '../src/world/layout.js';
import { touchesSolid } from '../src/world/placement.js';

function memory(initial) {
  const data = new Map(initial);
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}

test('volume settings are clamped, saved and survive damaged data', () => {
  assert.equal(normaliseSettings({ music: 7, effects: -1, master: 'loud' }).music, 1);
  assert.equal(normaliseSettings({ effects: -1 }).effects, 0);
  assert.deepEqual(loadSettings(memory([[AUDIO.storageKey, '{broken']])), { ...AUDIO.defaults });
  const storage = memory();
  saveSettings(storage, { ...AUDIO.defaults, muted: true });
  assert.equal(loadSettings(storage).muted, true);
  assert.notEqual(AUDIO.storageKey, 'the-last-delivery/save');
});

test('audio is safe without browser support and removes its listeners', () => {
  const listeners = new Set();
  const win = { addEventListener: (t) => listeners.add(t), removeEventListener: (t) => listeners.delete(t) };
  const audio = createAudio({ win, storage: memory() });
  assert.equal(audio.running, false);
  audio.unlock();
  audio.play('click');
  audio.frame(0.016, { speed: 10 });
  audio.setPaused(true);
  audio.toggleMute();
  assert.equal(audio.settings.muted, true);
  audio.dispose();
  assert.equal(listeners.size, 0);
});

test('the engine note rises within a gear and with throttle', () => {
  assert.ok(engineSound({ speed: 5 }).frequency > engineSound({ speed: 0 }).frequency);
  assert.ok(engineSound({ speed: 5, throttle: 1 }).gain > engineSound({ speed: 5 }).gain);
  assert.equal(engineSound({ speed: 30 }).gear, 4);
  for (let speed = 0; speed <= 40; speed += 0.5) assert.ok(engineSound({ speed }).frequency < 250);
});

test('the suspension reacts and then settles', () => {
  const suspension = createSuspension();
  const still = { forwardSpeed: 0, yawRate: 0, acceleration: 0 };
  suspension.kick(1);
  assert.ok(suspension.step(1 / 60, still).heave < 0);
  let body;
  for (let i = 0; i < 300; i += 1) body = suspension.step(1 / 60, still);
  assert.ok(Math.abs(body.heave) < 0.002 && Math.abs(body.roll) < 0.002);
  for (let i = 0; i < 50; i += 1) {
    body = suspension.step(0.5, { forwardSpeed: 30, yawRate: 2, acceleration: -22 }, { roughness: 1 });
    assert.ok(Math.abs(body.heave) <= 0.14 && Math.abs(body.pitch) <= 0.08 && Math.abs(body.roll) <= 0.09);
  }
});

test('particles never exceed the pool and all expire', () => {
  const pool = createParticlePool(100);
  for (let i = 0; i < 10; i += 1) pool.emit({ ...PARTICLES.confetti, x: 0, y: 1, z: 0 });
  assert.equal(pool.alive, 100);
  for (let i = 0; i < 300; i += 1) pool.step(1 / 60);
  assert.equal(pool.alive, 0);
});

test('resolution drops when slow, recovers when fast and ignores pauses', () => {
  const scaler = createResolutionScaler();
  const run = (dt, seconds) => {
    for (let t = 0; t < seconds; t += dt || 0.1) scaler.sample(dt);
  };
  run(0, 10);
  assert.equal(scaler.scale, 1);
  run(1 / 30, 4);
  assert.ok(scaler.scale < 1);
  run(1 / 60, 30);
  assert.equal(scaler.scale, 1);
});

test('survivors stroll close to home, clear of walls, and step out of the way', () => {
  const { people } = buildRestoration(WORLD.entities, SETTLEMENTS[0].board);
  const away = { x: 500, z: 500, speed: 0 };
  for (const p of people) {
    for (let t = 0; t < 30; t += 0.5) {
      const pose = survivorPose(p, t, away);
      assert.ok(Math.hypot(pose.x - p.x, pose.z - p.z) <= WALK_REACH + 1e-6);
      assert.ok(!WORLD.solids.some((s) => touchesSolid(pose.x, pose.z, 0.15, s)), `${p.x},${p.z}`);
    }
  }
  const van = { x: people[0].x + 0.5, z: people[0].z, speed: 5 };
  const pose = survivorPose(people[0], 0, van);
  assert.ok(Math.hypot(pose.x - van.x, pose.z - van.z) >= 3);
});

test('game events turn into sound and screen feedback', () => {
  const log = [];
  const feedback = createFeedback({
    audio: { play: (name) => log.push(`sound:${name}`) },
    effects: { burst: (kind) => log.push(`burst:${kind}`) },
    ui: { pop: (text) => log.push(text), flash: () => log.push('flash') },
    van: () => ({ x: 0, z: 0, kick: () => log.push('kick') }),
  });
  feedback('delivery', { amount: 325 });
  feedback('crash', { strength: 0.5 });
  assert.deepEqual(log, ['sound:delivery', 'burst:confetti', '+$325', 'sound:crash', 'burst:sparks', 'flash', 'kick']);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normaliseSettings } from '../src/audio/audioSettings.js';
import { engineSound } from '../src/audio/engineModel.js';
import { MOODS } from '../src/audio/music.js';
import { SOUNDS } from '../src/audio/sounds.js';
import { AUDIO } from '../src/config/audio.js';

test('music and effects mutes are remembered separately', () => {
  const settings = normaliseSettings({ musicMuted: true, effectsMuted: 'yes' });
  assert.deepEqual([settings.musicMuted, settings.effectsMuted, settings.muted], [true, false, false]);
});

test('the engine drops back when coasting', () => {
  assert.ok(engineSound({ speed: 10 }).coasting);
  assert.ok(engineSound({ speed: 10 }).cutoff < engineSound({ speed: 10, throttle: 1 }).cutoff);
  assert.equal(engineSound({ speed: 0 }).coasting, false);
});

test('every sound plays notes, and limits refer to real sounds', () => {
  for (const [name, sound] of Object.entries(SOUNDS)) {
    let count = 0;
    sound({ note: () => (count += 1), hit: () => (count += 1) }, 1);
    assert.ok(count > 0, name);
  }
  for (const name of Object.keys(AUDIO.cooldowns)) assert.ok(SOUNDS[name], name);
});

test('each music mood only moves between its own chords', () => {
  for (const [name, mood] of Object.entries(MOODS)) {
    assert.equal(mood.next.length, mood.chords.length, name);
    for (const options of mood.next) assert.ok(options.every((i) => mood.chords[i]), name);
  }
});

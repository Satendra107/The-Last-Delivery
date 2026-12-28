// Volume preferences. Pure apart from the storage passed in.
import { AUDIO } from '../config/audio.js';

export const CHANNELS = Object.freeze(['master', 'music', 'effects', 'ambience']);

const level = (value, fallback) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback);

export function normaliseSettings(saved) {
  const settings = { ...AUDIO.defaults };
  for (const channel of CHANNELS) settings[channel] = level(saved?.[channel], settings[channel]);
  for (const flag of ['muted', 'musicMuted', 'effectsMuted']) {
    if (typeof saved?.[flag] === 'boolean') settings[flag] = saved[flag];
  }
  return settings;
}

export function loadSettings(storage) {
  try {
    return normaliseSettings(JSON.parse(storage?.getItem(AUDIO.storageKey)));
  } catch {
    return normaliseSettings(null);
  }
}

export function saveSettings(storage, settings) {
  try {
    storage?.setItem(AUDIO.storageKey, JSON.stringify(settings));
  } catch {
    // Storage blocked or full: the choice lasts for this visit only.
  }
}

// The one place that owns the AudioContext. Browsers only allow sound after a click or key
// press, so nothing is created until then, and every call is safe before (or without) audio.
import { AUDIO } from '../config/audio.js';
import { createAmbience } from './ambience.js';
import { CHANNELS, loadSettings, normaliseSettings, saveSettings } from './audioSettings.js';
import { createMusic } from './music.js';
import { createSampleBank } from './sampleBank.js';
import { SOUNDS } from './sounds.js';
import { burst, noiseBuffer, tone } from './synth.js';
import { createVehicleAudio } from './vehicleAudio.js';

const UNLOCK_EVENTS = ['pointerdown', 'keydown'];

export function createAudioManager({ win = window, storage = null, createContext } = {}) {
  const AudioContextClass = win.AudioContext ?? win.webkitAudioContext;
  const make = createContext ?? (AudioContextClass ? () => new AudioContextClass() : null);
  let settings = loadSettings(storage);
  let context = null;
  let graph = null;
  let paused = false;
  let disposed = false;
  let voices = 0;
  const lastPlayed = new Map(); // sound name -> context time

  function applyVolumes() {
    if (!graph) return;
    const now = context.currentTime;
    const off = { master: settings.muted, music: settings.musicMuted, effects: settings.effectsMuted };
    for (const channel of CHANNELS) {
      const value = off[channel] ? 0 : settings[channel];
      // Squared, so the slider feels even to the ear.
      graph[channel].gain.setTargetAtTime(value * value, now, 0.05);
    }
  }

  function build() {
    const limiter = context.createDynamicsCompressor();
    limiter.connect(context.destination);
    // Make-up gain: the squared volume sliders would otherwise leave everything faint.
    const output = context.createGain();
    output.gain.value = 2.4;
    output.connect(limiter);
    const bus = (into) => {
      const gain = context.createGain();
      gain.connect(into);
      return gain;
    };
    const master = bus(output);
    const music = bus(master);
    const effects = bus(master);
    const ambience = bus(master);
    const noise = noiseBuffer(context);

    graph = {
      master,
      music,
      effects,
      ambience,
      noise,
      van: createVehicleAudio(context, effects, noise, play),
      player: createMusic(context, music),
      world: createAmbience(context, ambience, noise),
      samples: createSampleBank(context, AUDIO.files),
    };
    applyVolumes();
  }

  function unlock() {
    if (disposed || !make) return;
    try {
      if (!context) {
        context = make();
        build();
      }
      if (!paused && context.state === 'suspended') context.resume()?.catch(() => {});
      if (context.state !== 'suspended') removeListeners();
    } catch (error) {
      console.warn('Audio is unavailable:', error.message);
      disposed = true;
      removeListeners();
    }
  }

  function removeListeners() {
    for (const type of UNLOCK_EVENTS) win.removeEventListener(type, unlock);
  }
  for (const type of UNLOCK_EVENTS) win.addEventListener(type, unlock);

  const release = () => {
    voices -= 1;
  };
  const kit = {
    note({ delay = 0, ...options }) {
      if (voices >= AUDIO.maxVoices) return;
      voices += 1;
      tone(context, graph.effects, { ...options, start: context.currentTime + delay, done: release });
    },
    hit({ delay = 0, ...options }) {
      if (voices >= AUDIO.maxVoices) return;
      voices += 1;
      burst(context, graph.effects, graph.noise, { ...options, start: context.currentTime + delay, done: release });
    },
  };

  const audible = () => Boolean(graph) && !disposed && !paused && context.state === 'running';

  function play(name, strength) {
    if (!audible() || settings.muted || settings.effectsMuted) return;
    const now = context.currentTime;
    const gap = AUDIO.cooldowns[name] ?? AUDIO.cooldown;
    if (now - (lastPlayed.get(name) ?? -Infinity) < gap) return;
    lastPlayed.set(name, now);
    if (voices < AUDIO.maxVoices && graph.samples.play(name, graph.effects, release)) {
      voices += 1;
      return;
    }
    SOUNDS[name]?.(kit, strength);
  }

  return {
    unlock,
    play,

    get settings() {
      return { ...settings };
    },

    get running() {
      return audible();
    },

    set(changes) {
      settings = normaliseSettings({ ...settings, ...changes });
      saveSettings(storage, settings);
      applyVolumes();
    },

    toggleMute() {
      this.set({ muted: !settings.muted });
      return settings.muted;
    },

    /** Once per rendered frame with what the van and the screen are doing. */
    frame(dt, state = {}) {
      if (!audible()) return;
      graph.van.update(dt, state);
      graph.player.schedule(state.scene);
      graph.world.update(dt, state);
    },

    /** Stops the van's running noises when it is moved somewhere else. */
    silenceVehicle() {
      if (graph && !disposed) graph.van.silence();
    },

    setPaused(next) {
      paused = next;
      if (!context || disposed) return;
      const change = next ? context.suspend() : context.resume();
      change?.catch(() => {});
    },

    /** Closing the context stops every sound and frees the audio hardware. */
    dispose() {
      disposed = true;
      removeListeners();
      context?.close()?.catch(() => {});
      context = graph = null;
      lastPlayed.clear();
    },
  };
}

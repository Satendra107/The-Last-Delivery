// Sound levels and tuning. The built-in sounds are synthesised in the browser.
export const AUDIO = Object.freeze({
  // Separate from the game save: volume is a preference, not progress.
  storageKey: 'the-last-delivery/audio',
  defaults: Object.freeze({
    master: 0.7,
    music: 0.4,
    effects: 0.7,
    ambience: 0.6,
    muted: false,
    musicMuted: false,
    effectsMuted: false,
  }),
  maxVoices: 32, // one-shot sounds playing at once
  // Shortest gap in seconds between two plays of the same sound.
  cooldown: 0.05,
  cooldowns: Object.freeze({
    crash: 0.25,
    thud: 0.3,
    skid: 1.2,
    handbrake: 0.6,
    rattle: 0.22,
    warning: 4,
    lowFuel: 8,
    hostile: 3,
  }),
  // Recorded replacements for one-shot sounds, e.g. { delivery: 'audio/delivery.ogg' },
  // with the files in public/audio/. A sound with no file, or a file that fails, is synthesised.
  files: Object.freeze({}),
  // Factory noise fades in between these x positions (the Industrial Zone is to the east).
  industrial: Object.freeze({ from: 12, full: 42 }),
});

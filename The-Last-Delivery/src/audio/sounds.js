// Named one-shot sounds. Each takes a `kit` of { note, hit } that plays into the effects bus.
const jitter = (amount) => 1 + (Math.random() * 2 - 1) * amount; // so repeats never sound identical

const arpeggio = (kit, notes, { step = 0.09, length = 0.35, peak = 0.14, type = 'triangle', delay = 0 } = {}) =>
  notes.forEach((frequency, i) => kit.note({ frequency, type, delay: delay + i * step, length, peak }));

/** Coins landing, for money received. */
const coins = (kit, delay = 0) => {
  for (let i = 0; i < 4; i += 1) {
    kit.note({ frequency: 2300 * jitter(0.15), type: 'square', delay: delay + i * 0.06, length: 0.07, peak: 0.035 });
  }
};

export const SOUNDS = Object.freeze({
  click: (kit) => kit.note({ frequency: 620 * jitter(0.06), type: 'square', length: 0.045, peak: 0.05 }),
  open: (kit) => arpeggio(kit, [330, 440], { step: 0.05, length: 0.16, peak: 0.08 }),
  close: (kit) => arpeggio(kit, [440, 330], { step: 0.05, length: 0.14, peak: 0.06 }),
  deny: (kit) => arpeggio(kit, [180, 140], { step: 0.11, length: 0.18, peak: 0.1, type: 'square' }),
  accept: (kit) => arpeggio(kit, [392, 523], { length: 0.3 }),
  cancel: (kit) => arpeggio(kit, [392, 294], { length: 0.25, peak: 0.1 }),
  load: (kit) => {
    for (let i = 0; i < 3; i += 1) kit.hit({ frequency: 420 * jitter(0.2), delay: i * 0.13, length: 0.14, peak: 0.3 });
  },
  purchase: (kit) => arpeggio(kit, [988, 1319, 1568], { step: 0.06, length: 0.22, peak: 0.1 }),
  // Ratchet, then a bright chord
  upgrade: (kit) => {
    for (let i = 0; i < 5; i += 1) kit.hit({ frequency: 2200, type: 'bandpass', q: 8, delay: i * 0.05, length: 0.035, peak: 0.3 });
    arpeggio(kit, [523, 784, 1047], { delay: 0.3, step: 0.07, length: 0.4, peak: 0.12 });
  },
  // Glugging fuel
  refuel: (kit) => {
    for (let i = 0; i < 6; i += 1) {
      kit.note({ frequency: 190 * jitter(0.15), slide: 320, delay: i * 0.12, length: 0.09, peak: 0.16 });
    }
    kit.hit({ frequency: 900, delay: 0.75, length: 0.08, peak: 0.2 });
  },
  // Hammer on panel
  repair: (kit) => {
    for (let i = 0; i < 3; i += 1) {
      kit.hit({ frequency: 1800 * jitter(0.1), type: 'bandpass', q: 3, delay: i * 0.19, length: 0.08, peak: 0.35 });
      kit.note({ frequency: 660 * jitter(0.05), type: 'triangle', delay: i * 0.19, length: 0.16, peak: 0.07 });
    }
  },
  delivery: (kit) => {
    arpeggio(kit, [523, 659, 784, 1047], { step: 0.12, length: 0.6, peak: 0.18 });
    coins(kit, 0.55);
  },
  reward: (kit) => {
    arpeggio(kit, [659, 880, 1175], { length: 0.4 });
    coins(kit, 0.3);
  },
  discovery: (kit) => arpeggio(kit, [587, 880, 1109, 1480], { step: 0.07, length: 0.7, peak: 0.1, type: 'sine' }),
  // A barricade coming down
  gate: (kit) => {
    for (let i = 0; i < 5; i += 1) kit.hit({ frequency: 700 * jitter(0.4), delay: i * 0.09, length: 0.2, peak: 0.3 });
    arpeggio(kit, [392, 587], { delay: 0.5, length: 0.4, peak: 0.1 });
  },
  // Radio beeps: supplies reported, then gone
  event: (kit) => arpeggio(kit, [1200, 1200, 1600], { step: 0.14, length: 0.09, peak: 0.08, type: 'square' }),
  expired: (kit) => arpeggio(kit, [700, 460], { step: 0.16, length: 0.2, peak: 0.07, type: 'square' }),
  warning: (kit) => arpeggio(kit, [740, 740], { step: 0.18, length: 0.13, peak: 0.09, type: 'square' }),
  lowFuel: (kit) => arpeggio(kit, [520, 390, 520, 390], { step: 0.17, length: 0.13, peak: 0.08, type: 'square' }),
  // For encounters with enemies; the game has none yet. Trigger with feedback('hostile').
  hostile: (kit) => {
    kit.note({ frequency: 110, slide: 82, type: 'sawtooth', length: 0.8, peak: 0.2, attack: 0.05 });
    kit.note({ frequency: 116, slide: 87, type: 'sawtooth', length: 0.8, peak: 0.16, attack: 0.05 });
  },
  restored: (kit) => {
    arpeggio(kit, [392, 494, 587, 784], { step: 0.16, length: 1.1, peak: 0.16 });
    arpeggio(kit, [196, 247], { step: 0.32, length: 1.4, peak: 0.12, type: 'sine' });
    coins(kit, 0.7);
  },
  handbrake: (kit) => {
    for (let i = 0; i < 4; i += 1) kit.hit({ frequency: 1500, type: 'bandpass', q: 6, delay: i * 0.03, length: 0.03, peak: 0.25 });
  },
  skid: (kit) => kit.hit({ frequency: 1100 * jitter(0.2), type: 'bandpass', q: 9, length: 0.35, peak: 0.22 }),
  // Loose panels and springs on rough ground; `strength` is the roughness.
  rattle: (kit, strength = 0.5) => {
    kit.hit({ frequency: 240 * jitter(0.3), length: 0.07, peak: 0.22 * Math.min(1, strength) });
    kit.note({ frequency: 130 * jitter(0.25), slide: 70, length: 0.08, peak: 0.08 });
  },
  crash: (kit, strength = 1) => {
    const force = Math.min(1, Math.max(0.25, strength));
    kit.hit({ frequency: 1400 * jitter(0.25), length: 0.22 + force * 0.2, peak: 0.55 * force });
    kit.note({ frequency: 90 * jitter(0.15), slide: 40, length: 0.3, peak: 0.45 * force });
    kit.hit({ frequency: 3200, type: 'bandpass', q: 4, delay: 0.05, length: 0.18, peak: 0.18 * force });
    if (force < 0.6) return;
    // Hard hits shake loose some glass and metal.
    for (let i = 0; i < 4; i += 1) {
      kit.note({ frequency: 2400 * jitter(0.35), type: 'triangle', delay: 0.12 + i * 0.07, length: 0.12, peak: 0.07 * force });
    }
  },
  thud: (kit) => {
    kit.note({ frequency: 70 * jitter(0.2), slide: 35, length: 0.22, peak: 0.35 });
    kit.hit({ frequency: 300, length: 0.14, peak: 0.25 });
  },
});

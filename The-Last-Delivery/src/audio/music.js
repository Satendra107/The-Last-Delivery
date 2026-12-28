// Quiet generative music: slow chords with sparse plucked notes chosen at random, so it does
// not loop audibly. There is one mood per place. Call `schedule` often; it writes a little ahead.
import { tone } from './synth.js';

const LOOKAHEAD = 1;

// Chords are [bass, ...notes] in Hz; `next` lists which chords may follow each one.
export const MOODS = Object.freeze({
  // Out on the road: A minor, mostly rests
  explore: {
    bar: 4.2,
    density: 0.32,
    pluck: 'sine',
    chords: [
      [110, 220, 261.6, 329.6], // Am
      [87.3, 220, 261.6, 349.2], // F
      [130.8, 196, 261.6, 329.6], // C
      [98, 196, 246.9, 293.7], // G
      [146.8, 220, 293.7, 349.2], // Dm
      [82.4, 196, 246.9, 329.6], // Em
    ],
    next: [[1, 2, 4], [2, 3, 0], [3, 1, 5], [0, 2, 5], [0, 5, 3], [0, 1]],
  },
  // In the garage: warmer and busier, with a pulse
  garage: {
    bar: 3,
    density: 0.55,
    pluck: 'triangle',
    pulse: true,
    chords: [
      [130.8, 261.6, 329.6, 392], // C
      [87.3, 220, 261.6, 349.2], // F
      [110, 220, 261.6, 329.6], // Am
      [98, 246.9, 293.7, 392], // G
    ],
    next: [[1, 2], [3, 0], [1, 3], [0, 2]],
  },
  // At the community board: slow and hopeful
  menu: {
    bar: 5,
    density: 0.22,
    pluck: 'sine',
    chords: [
      [87.3, 261.6, 349.2, 440], // F
      [130.8, 261.6, 329.6, 392], // C
      [146.8, 293.7, 349.2, 440], // Dm
    ],
    next: [[1, 2], [0, 2], [0, 1]],
  },
});

export function createMusic(context, out) {
  // One gain per mood, so a change of place cross-fades instead of cutting.
  const buses = Object.fromEntries(
    Object.keys(MOODS).map((name) => {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(out);
      return [name, gain];
    }),
  );
  let current = null;
  let nextBar = 0;
  let chord = 0;

  function bar(mood, bus, start) {
    const [root, ...notes] = mood.chords[chord];
    const length = mood.bar;
    tone(context, bus, { frequency: root, type: 'sine', start, length: length + 1, peak: 0.12, attack: 1.2 });
    for (const frequency of notes) {
      tone(context, bus, { frequency, type: 'triangle', start, length: length + 0.8, peak: 0.028, attack: 1.6 });
    }
    for (let beat = 0; beat < 8; beat += 1) {
      const time = start + (beat * length) / 8;
      if (mood.pulse && beat % 2 === 0) tone(context, bus, { frequency: root * 2, start: time, length: 0.25, peak: 0.05 });
      if (Math.random() > mood.density) continue;
      const note = notes[Math.floor(Math.random() * notes.length)];
      const octave = Math.random() < 0.3 ? 4 : 2;
      tone(context, bus, { frequency: note * octave, type: mood.pluck, start: time, length: 1.4, peak: 0.045 });
    }
    const options = mood.next[chord];
    chord = options[Math.floor(Math.random() * options.length)];
  }

  return {
    schedule(name = 'explore') {
      const now = context.currentTime;
      const key = MOODS[name] ? name : 'explore';
      const mood = MOODS[key];
      if (key !== current) {
        current = key;
        for (const [key, bus] of Object.entries(buses)) {
          bus.gain.setTargetAtTime(key === current ? 1 : 0, now, 0.35);
        }
        chord = 0;
        nextBar = now + 0.1;
      }
      if (nextBar < now) nextBar = now + 0.1; // after a long stall
      while (nextBar < now + LOOKAHEAD) {
        bar(mood, buses[current], nextBar);
        nextBar += mood.bar;
      }
    },
  };
}

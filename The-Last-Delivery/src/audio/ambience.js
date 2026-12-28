// Wind, birds, distant creaks, factory noise in the east and, near a restored settlement,
// the murmur of people at work.
import { burst, noiseLoop, tone } from './synth.js';

const between = (low, high) => low + Math.random() * (high - low);

export function createAmbience(context, out, noise) {
  const wind = noiseLoop(context, out, noise, { type: 'lowpass', frequency: 420 });
  const murmur = noiseLoop(context, out, noise, { type: 'bandpass', frequency: 520, q: 2.5 });
  const hum = noiseLoop(context, out, noise, { type: 'bandpass', frequency: 110, q: 6 });
  let time = 0;
  let nextClank = 4;
  let nextBird = between(2, 6);
  let nextCreak = between(12, 25);
  let nextTap = 3;

  function birds() {
    const base = between(2100, 3600);
    const notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i += 1) {
      const frequency = base * between(0.9, 1.12);
      tone(context, out, {
        frequency,
        slide: frequency * between(0.75, 1.3),
        start: context.currentTime + i * between(0.09, 0.14),
        length: 0.08,
        peak: 0.035,
      });
    }
  }

  /** Loose metal and escaping steam. */
  function factory(amount) {
    const frequency = between(320, 640);
    for (const ratio of [1, 2.76]) {
      tone(context, out, { frequency: frequency * ratio, type: 'triangle', length: between(0.3, 0.8), peak: (0.05 * amount) / ratio });
    }
    if (Math.random() < 0.4) {
      burst(context, out, noise, { frequency: 3800, type: 'highpass', start: context.currentTime + 0.5, length: 0.9, attack: 0.25, peak: 0.06 * amount });
    }
  }

  return {
    /** `town` is how lively the settlement is here, `industrial` how close the factories are (0 to 1). */
    update(dt, { town = 0, industrial = 0 } = {}) {
      time += dt;
      hum.gain.gain.setTargetAtTime(industrial * 0.35, context.currentTime, 0.5);
      nextClank -= dt;
      if (nextClank <= 0) {
        if (industrial > 0.2) factory(industrial);
        nextClank = between(3, 9);
      }
      const gust = 0.5 + 0.3 * Math.sin(time * 0.23) + 0.2 * Math.sin(time * 0.71 + 2);
      wind.gain.gain.setTargetAtTime(0.05 + gust * 0.08, context.currentTime, 0.4);
      wind.filter.frequency.setTargetAtTime(260 + gust * 380, context.currentTime, 0.4);
      const chatter = 0.6 + 0.4 * Math.sin(time * 3.1) * Math.sin(time * 1.3);
      murmur.gain.gain.setTargetAtTime(town * 0.07 * chatter, context.currentTime, 0.2);

      nextBird -= dt;
      if (nextBird <= 0) {
        birds();
        nextBird = between(4, 13) - town * 2 + industrial * 8; // fewer birds among the factories
      }
      nextCreak -= dt;
      if (nextCreak <= 0) {
        const frequency = between(120, 260);
        tone(context, out, { frequency, slide: frequency * between(0.7, 0.9), type: 'sawtooth', length: between(0.5, 1.1), peak: 0.018, attack: 0.2 });
        nextCreak = between(18, 45);
      }
      nextTap -= dt;
      if (nextTap <= 0) {
        if (town > 0.2) {
          for (let i = 0; i < 3; i += 1) {
            burst(context, out, noise, { frequency: between(1500, 2300), type: 'bandpass', q: 6, start: context.currentTime + i * 0.28, length: 0.07, peak: town * 0.2 });
          }
        }
        nextTap = between(5, 14);
      }
    },
  };
}

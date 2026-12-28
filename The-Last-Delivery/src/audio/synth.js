// Small Web Audio building blocks. They work on any context, including an OfflineAudioContext.

export function noiseBuffer(context, seconds = 2) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

const envelope = (context, out, start, peak, attack, length) => {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(out);
  return gain;
};

/** One enveloped note; `slide` is the frequency it glides to. */
export function tone(context, out, { frequency, slide, type = 'sine', start = context.currentTime, length = 0.2, peak = 0.2, attack = 0.008, done }) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, start + length);
  const gain = envelope(context, out, start, peak, attack, length);
  oscillator.connect(gain);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
    done?.();
  };
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

/** A filtered burst of noise, for knocks, clunks and splashes. */
export function burst(context, out, buffer, { frequency = 800, q = 1, type = 'lowpass', start = context.currentTime, length = 0.2, peak = 0.3, attack = 0.004, done }) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = envelope(context, out, start, peak, attack, length);
  source.connect(filter);
  filter.connect(gain);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
    done?.();
  };
  source.start(start, Math.random() * (buffer.duration - length - 0.05));
  source.stop(start + length + 0.02);
}

/** A never-ending noise layer whose level and pitch the caller steers. */
export function noiseLoop(context, out, buffer, { type, frequency, q = 0.7 }) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = context.createGain();
  gain.gain.value = 0;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  source.start();
  return { gain, filter };
}

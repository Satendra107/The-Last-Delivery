// The van: engine, road, brakes, tyres, rough ground, water and the handbrake.
import { engineSound } from './engineModel.js';
import { noiseLoop } from './synth.js';

export function createVehicleAudio(context, out, noise, cue) {
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  const engineGain = context.createGain();
  engineGain.gain.value = 0;
  filter.connect(engineGain);
  engineGain.connect(out);
  // Two detuned oscillators through one filter.
  const oscillators = [['sawtooth', 1], ['square', 0.5]].map(([type, ratio]) => {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = 50 * ratio;
    oscillator.connect(filter);
    oscillator.start();
    return { oscillator, ratio };
  });

  const loop = (type, frequency, q) => noiseLoop(context, out, noise, { type, frequency, q });
  const brakes = loop('highpass', 2600);
  const tyres = loop('bandpass', 950, 5);
  const road = loop('lowpass', 180);
  const rumble = loop('bandpass', 90, 1.5);
  const water = loop('bandpass', 1300, 0.8);
  let time = 0;
  let wasHandbrake = false;
  let wasSliding = false;
  let nextRattle = 0;

  const level = (node, value, glide) => node.gain.gain.setTargetAtTime(value, context.currentTime, glide);

  return {
    update(dt, { speed = 0, throttle = 0, braking = false, handbrake = false, lateral = 0, roughness = 0, wading = false, empty = false }) {
      time += dt;
      const now = context.currentTime;
      const pace = Math.abs(speed);
      const sound = engineSound({ speed, throttle, empty });
      // A lumpy idle when standing still.
      const lope = pace < 0.5 && !throttle ? Math.sin(time * 11) * 1.4 : 0;
      for (const { oscillator, ratio } of oscillators) {
        oscillator.frequency.setTargetAtTime((sound.frequency + lope) * ratio, now, 0.06);
      }
      filter.frequency.setTargetAtTime(sound.cutoff, now, 0.08);
      // An empty tank makes the engine cough.
      const cough = empty && Math.sin(now * 23) * Math.sin(now * 7) > 0.2 ? 0.15 : 1;
      engineGain.gain.setTargetAtTime(sound.gain * cough, now, 0.07);

      level(brakes, braking && pace > 6 ? Math.min(0.09, pace * 0.004) : 0, 0.05);
      level(tyres, Math.min(0.16, Math.max(0, Math.abs(lateral) - 2) * 0.03), 0.05);
      level(road, Math.min(0.22, pace * 0.011), 0.1);
      level(rumble, roughness * Math.min(0.5, pace * 0.03), 0.08);
      level(water, wading ? Math.min(0.18, pace * 0.025) : 0, 0.1);

      if (handbrake && !wasHandbrake && pace > 3) cue('handbrake');
      wasHandbrake = handbrake;
      const sliding = Math.abs(lateral) > 4;
      if (sliding && !wasSliding) cue('skid');
      wasSliding = sliding;

      nextRattle -= dt;
      if (nextRattle <= 0 && roughness > 0.3 && pace > 4) {
        cue('rattle', roughness);
        nextRattle = 0.25 + Math.random() * 0.6;
      }
    },

    /** Cuts the running noises at once, e.g. when the van is moved home. */
    silence() {
      for (const { gain } of [brakes, tyres, road, rumble, water]) {
        gain.gain.cancelScheduledValues(context.currentTime);
        gain.gain.setValueAtTime(0, context.currentTime);
      }
      wasHandbrake = wasSliding = false;
    },
  };
}

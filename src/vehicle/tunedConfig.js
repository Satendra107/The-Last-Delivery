// Turns the stock handling numbers into what the van can do right now.
import { fitted } from '../economy/economy.js';
import { WADING_SPEED } from '../config/hazards.js';
import { loadedConfig } from './loadedConfig.js';

export const LIMP_SPEED = 6; // m/s with an empty tank: slow, but never stranded
const WRECKED_SPEED = 8;

function scale(config, factors) {
  const next = { ...config };
  for (const [key, factor] of Object.entries(factors)) next[key] = config[key] * factor;
  return next;
}

/**
 * @param roughness 0 on tarmac, 1 on open ground
 * @returns the original config object when nothing changes it
 */
export function tunedConfig(base, profile, { cargoKg = 0, roughness = 0, condition = 100, empty = false, wading = false } = {}) {
  const engine = fitted(profile, 'engine');
  const tires = fitted(profile, 'tires');
  const rough = roughness * fitted(profile, 'suspension').rough;
  const health = condition >= 60 ? 1 : 0.65 + (0.35 * condition) / 60;

  const stock = engine.power === 1 && tires.grip === 1;
  if (stock && !cargoKg && !rough && health === 1 && !empty && !wading) return base;

  let config = scale(base, {
    engineAcceleration: engine.power * (1 - 0.2 * rough) * health,
    reverseAcceleration: engine.power * (1 - 0.2 * rough) * health,
    lateralGrip: tires.grip * (1 - 0.35 * rough),
    driftGrip: tires.grip * (1 - 0.35 * rough),
    brakeDeceleration: tires.brake * (1 - 0.15 * rough),
    yawResponse: 1 - 0.3 * rough,
  });
  config.maxForwardSpeed = engine.topSpeed * (1 - 0.3 * rough) * health;
  if (condition <= 0) config.maxForwardSpeed = Math.min(config.maxForwardSpeed, WRECKED_SPEED);
  if (wading) config.maxForwardSpeed = Math.min(config.maxForwardSpeed, WADING_SPEED);
  if (empty) {
    config.maxForwardSpeed = LIMP_SPEED;
    config.maxReverseSpeed = Math.min(config.maxReverseSpeed, LIMP_SPEED);
    config.engineAcceleration *= 0.5;
  }
  return Object.freeze(loadedConfig(config, cargoKg));
}

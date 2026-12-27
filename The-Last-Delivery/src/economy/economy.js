// Money, upgrades, fuel and condition. Pure functions on a plain "profile" object:
// each action returns a new profile or a reason why not, so money can't go negative.
import { ECONOMY, UPGRADES } from '../config/upgrades.js';

const fail = (reason) => ({ ok: false, reason });
const finite = (value) => Number.isFinite(value);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const upgradeById = (id) => UPGRADES.find((u) => u.id === id);

/** The numbers for the level currently fitted. */
export const fitted = (profile, id) => upgradeById(id).levels[profile.upgrades[id]];

export const tankSize = (profile) => fitted(profile, 'fuelTank').litres;
export const cargoCapacity = (profile) => fitted(profile, 'cargo').kg;

export function createProfile(money = 0) {
  const profile = {
    money,
    upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
    fuel: 0,
    condition: 100,
    discovered: [],
  };
  profile.fuel = tankSize(profile);
  return profile;
}

/** Makes a saved profile safe to use, whatever was in storage. */
export function normaliseProfile(saved) {
  const profile = createProfile();
  if (finite(saved?.money)) profile.money = Math.max(0, Math.floor(saved.money));
  for (const { id, levels } of UPGRADES) {
    const level = saved?.upgrades?.[id];
    if (Number.isInteger(level)) profile.upgrades[id] = clamp(level, 0, levels.length - 1);
  }
  profile.fuel = finite(saved?.fuel) ? clamp(saved.fuel, 0, tankSize(profile)) : tankSize(profile);
  if (finite(saved?.condition)) profile.condition = clamp(saved.condition, 0, 100);
  if (Array.isArray(saved?.discovered)) profile.discovered = [...new Set(saved.discovered)];
  return profile;
}

/** Buys one level. `level` is the level the player was shown, so a repeat click can't buy two. */
export function buyUpgrade(profile, id, level) {
  const upgrade = upgradeById(id);
  if (!upgrade) return fail('Unknown upgrade.');
  const next = profile.upgrades[id] + 1;
  if (next >= upgrade.levels.length) return fail(`${upgrade.name} is already at maximum.`);
  if (level !== next) return fail('That offer is out of date.');
  const { cost } = upgrade.levels[next];
  if (cost > profile.money) return fail('Not enough money.');
  return {
    ok: true,
    cost,
    profile: {
      ...profile,
      money: profile.money - cost,
      upgrades: { ...profile.upgrades, [id]: next },
    },
  };
}

/** What filling up would buy right now: as much as is needed and affordable. */
export function fuelQuote(profile, priceFactor = 1) {
  const price = ECONOMY.fuelPrice * priceFactor;
  const needed = tankSize(profile) - profile.fuel;
  const litres = Math.max(0, Math.min(needed, profile.money / price));
  const cost = Math.min(profile.money, Math.ceil(litres * price - 1e-9));
  return { needed, litres, cost: Math.max(0, cost) };
}

export function refuel(profile, priceFactor = 1) {
  const { needed, litres, cost } = fuelQuote(profile, priceFactor);
  if (needed < 0.05) return fail('The tank is already full.');
  if (litres < 0.05) return fail('Not enough money for fuel.');
  return {
    ok: true,
    cost,
    profile: { ...profile, money: profile.money - cost, fuel: Math.min(tankSize(profile), profile.fuel + litres) },
  };
}

export function repairQuote(profile, priceFactor = 1) {
  const price = ECONOMY.repairPrice * priceFactor;
  const needed = 100 - profile.condition;
  const points = Math.max(0, Math.min(needed, profile.money / price));
  const cost = Math.min(profile.money, Math.ceil(points * price - 1e-9));
  return { needed, points, cost: Math.max(0, cost) };
}

export function repair(profile, priceFactor = 1) {
  const { needed, points, cost } = repairQuote(profile, priceFactor);
  if (needed < 0.5) return fail('The van does not need repairs.');
  if (points < 0.5) return fail('Not enough money for repairs.');
  return {
    ok: true,
    cost,
    profile: { ...profile, money: profile.money - cost, condition: Math.min(100, profile.condition + points) },
  };
}

/** Pays out a one-off find once: money, and optionally fuel (litres) and repair points. */
export function collect(profile, cache) {
  if (profile.discovered.includes(cache.id)) return fail('Already collected.');
  return {
    ok: true,
    profile: {
      ...profile,
      money: profile.money + (cache.reward ?? 0),
      fuel: Math.min(tankSize(profile), profile.fuel + (cache.fuel ?? 0)),
      condition: Math.min(100, profile.condition + (cache.repair ?? 0)),
      discovered: [...profile.discovered, cache.id],
    },
  };
}

// One-off salvage caches: drive over one to collect it. IDs are stored in saves.
const cache = (id, x, z, reward = 50) => Object.freeze({ id, x, z, reward });

export const CACHE_RADIUS = 3;

export const CACHES = Object.freeze([
  cache('cache_north_west', -112, -62),
  cache('cache_south_west', -112, 60),
  cache('cache_market', -36, 60),
  cache('cache_freight', 0, 39.5),
  cache('cache_depot_road', 24, -45),
  cache('cache_foundry_road', 72, -35),
  cache('cache_north_east', 116, -62),
  cache('cache_south_east', 116, 62),
]);

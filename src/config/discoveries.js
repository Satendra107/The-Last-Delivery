// Optional things to find. IDs are stored in saves, so never rename or reuse one.
// Rewards: reward = money, fuel = litres, repair = condition points. Each is paid once.

const spot = (kind, id, name, x, z, rewards, extra = {}) =>
  Object.freeze({ kind, id, name, x, z, radius: 3, reward: 0, fuel: 0, repair: 0, ...rewards, ...extra });

/** Hidden: only shows when close, collected by driving over it. */
const cache = (...args) => spot('cache', ...args);
/** The others need the van stopped and E pressed. */
const wreck = (id, name, x, z, rewards, radius = 6) => spot('vehicle', id, name, x, z, rewards, { radius });
const view = (id, name, x, z, story) => spot('viewpoint', id, name, x, z, { reward: 25 }, { radius: 5, story });
const site = (id, name, x, z, story) => spot('site', id, name, x, z, { reward: 40 }, { radius: 6, story });

export const DISCOVERIES = Object.freeze([
  cache('hidden_scrapyard', 'Scrap yard stash', -17, -39, { reward: 60 }),
  cache('hidden_shops', 'Behind the shops', -94, -23, { fuel: 15 }),
  cache('hidden_woods', 'Garden shed supplies', -104, 70, { reward: 80 }),
  cache('hidden_sidings', 'Siding locker', 10, 4, { repair: 20 }),
  cache('hidden_foundry', 'Foundry back lot', 104, -51, { reward: 70 }),
  cache('hidden_loading', 'Warehouse drop', 58, 38, { fuel: 15 }),

  wreck('wreck_mart', 'Rusted hatchback', -49, 13, { reward: 40, repair: 10 }),
  wreck('wreck_scrapyard', 'Stripped sedan', -23, -35.5, { repair: 15 }),
  wreck('wreck_elm', 'Blue estate car', -80.8, -44, { fuel: 8 }),
  wreck('wreck_foundry', 'Foundry hauler', 95, -22, { reward: 70 }, 7),
  wreck('wreck_loading', 'Dock truck', 42, 33.2, { fuel: 12 }, 7),
  wreck('wreck_depot', 'Depot wreck', 105.5, 46, { reward: 45, repair: 10 }),

  view('view_square', 'Clock tower square', -53.5, -11, 'The clock stopped long ago. Ivy now tells the seasons.'),
  view('view_crossing', 'North crossing', 1, -62, 'The line runs dead straight out of Greywood, swallowed by grass.'),
  view('view_tower', 'Water tower', 99, 32, 'The tank still holds rainwater. Birds have claimed the top.'),

  site('site_house', 'Collapsed house', -59, 50, 'Someone left the table set.'),
  site('site_stacks', 'Cold smokestacks', 82, -32, 'Soot still marks where the night shift stood.'),
  site('site_wagons', 'Stranded wagons', 7, -31, 'A chalked manifest: seed grain, never unloaded.'),
]);

/** Barricades that can be cleared for good, opening a quicker way in. */
export const SHORTCUTS = Object.freeze([
  Object.freeze({ id: 'shortcut_container_yard', name: 'Container yard gate', x: 32, z: -21.5, width: 0.8, depth: 9 }),
  Object.freeze({ id: 'shortcut_depot', name: 'Depot barricade', x: 89, z: 8.6, width: 14, depth: 0.8 }),
]);

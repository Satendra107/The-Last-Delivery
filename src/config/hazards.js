// Road hazards that are not solid. Each zone is a rectangle on a road.
// rough: how bad the surface is (0..1, softened by Suspension). wading: water caps the speed.
// jolt: damage for hitting it fast. wear: damage per metre when fast.

export const HAZARD_TYPES = Object.freeze({
  flood: Object.freeze({ label: 'Flooded road', rough: 0.8, wading: true }),
  damaged: Object.freeze({ label: 'Broken road', rough: 0.8 }),
  debris: Object.freeze({ label: 'Debris', rough: 0.5, wear: Object.freeze({ above: 10, perMetre: 0.15 }) }),
  pothole: Object.freeze({ label: 'Pothole', rough: 1, jolt: Object.freeze({ above: 8, perSpeed: 0.9 }) }),
});

export const WADING_SPEED = 8; // m/s

const zone = (id, type, x, z, width, depth) => Object.freeze({ id, type, x, z, width, depth });
const pothole = (id, x, z) => zone(id, 'pothole', x, z, 2.6, 2.6);

export const HAZARDS = Object.freeze([
  zone('flood_main', 'flood', 40, 0, 8, 12),
  zone('flood_orchard', 'flood', -94, 31, 8, 8),
  zone('damaged_depot', 'damaged', 24, -47, 13, 14),
  zone('damaged_north', 'damaged', -53, -62, 14, 10),
  zone('debris_foundry', 'debris', 72, -24, 13, 9),
  zone('debris_south', 'debris', -86, 60, 9, 8),
  pothole('pothole_main_west', -55, -2.5),
  pothole('pothole_dock', 55, 60),
  pothole('pothole_chapel', -73, -51),
  pothole('pothole_perimeter', 115, 20),
  pothole('pothole_market', -36, 10),
  pothole('pothole_foundry', 71, 45),
]);

// Named places. IDs are written into save files, so never rename or reuse one.
const place = (name, x, z, radius = 5) => Object.freeze({ name, x, z, radius });

export const JOB_BOARD_ID = 'main_garage';

export const LOCATIONS = Object.freeze({
  main_garage: place('Greywood Garage', -19, -12, 6),
  old_town_clinic: place('Old Town Clinic', -84, -8.5),
  old_town_mart: place('Corner Mart', -44, 16.5, 4),
  old_town_diner: place('Roadside Diner', -15, 23, 4),
  container_yard: place('Container Yard', 48, -14),
  foundry_yard: place('Greywood Foundry', 93, -16, 4),
  loading_dock: place('Loading Dock', 49, 33, 4),
  truck_depot: place('Truck Depot', 90, 33),
});

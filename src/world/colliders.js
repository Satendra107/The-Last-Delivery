// Collision footprints for every solid kind of object. This is the single source of truth for
// "what blocks the van"; the meshes in rendering/assets are built to fit inside these shapes.

const box = (width, depth, height, dx = 0, dz = 0) => ({ shape: 'box', width, depth, height, dx, dz });
const cylinder = (radius, height, dx = 0, dz = 0) => ({ shape: 'cylinder', radius, height, dx, dz });

export const FENCE_HEIGHT = { picket: 1, chain: 2.2, stone: 1.2 };

/** Each entry returns parts in the object's local frame (before yaw). */
export const FOOTPRINTS = {
  house: (e) => [box(e.width, e.depth, e.height)],
  shop: (e) => [box(e.width, e.depth, e.height)],
  garage: (e) => [box(e.width, e.depth, e.height)],
  factory: (e) => [box(e.width, e.depth, e.height)],
  warehouse: (e) =>
    e.dock
      ? [box(e.width, e.depth, e.height), box(e.width * 0.8, 2, 1.1, 0, e.depth / 2 + 1)]
      : [box(e.width, e.depth, e.height)],
  // Partial walls: back, left and a stub on the right. The front is open.
  ruin: (e) => [
    box(e.width, 0.5, 3.2, 0, -e.depth / 2 + 0.25),
    box(0.5, e.depth - 0.5, 2.6, -e.width / 2 + 0.25, 0.25),
    box(0.5, e.depth * 0.45, 1.8, e.width / 2 - 0.25, -e.depth * 0.25),
  ],
  clockTower: () => [box(4.2, 4.2, 14)],
  fountain: (e) => [cylinder(e.radius, 0.9)],
  chimney: (e) => [cylinder(e.radius, e.height)],
  tank: (e) => [cylinder(e.radius, e.height)],
  waterTower: () => [
    cylinder(0.27, 10, -2.2, -2.2),
    cylinder(0.27, 10, 2.2, -2.2),
    cylinder(0.27, 10, -2.2, 2.2),
    cylinder(0.27, 10, 2.2, 2.2),
  ],
  crane: (e) =>
    [-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => box(0.9, 0.9, 8.5, (sx * e.span) / 2, (sz * e.depth) / 2)),
    ),
  container: (e) => [box(12, 2.6, 2.6 * e.stack)],
  machine: (e) => [box(e.width, e.depth, 2.4)],
  pallets: () => [box(1.6, 1.6, 1.2)],
  barrel: () => [cylinder(0.45, 1.1)],
  tyres: () => [cylinder(0.6, 1.2)],
  jersey: () => [box(3, 0.7, 1)],
  car: () => [box(2.1, 4.4, 1.6)],
  truck: () => [box(2.7, 2.8, 3, 0, -3.6), box(2.7, 7.4, 3.5, 0, 1.6)],
  wagon: () => [box(3.1, 11, 3.6)],
  fallenTree: (e) => [box(e.length, 1.3, 1.1)],
  rubble: (e) => [cylinder(e.radius, 0.8)],
  tree: () => [cylinder(0.3, 2.6)],
  deadTree: () => [cylinder(0.28, 2.6)],
  streetlight: () => [cylinder(0.18, 6)],
  fuelPump: () => [box(0.8, 0.7, 1.7)],
  sign: () => [cylinder(0.12, 3.2, -1.3, 0), cylinder(0.12, 3.2, 1.3, 0)],
  crossingPost: () => [cylinder(0.18, 2.8)],
  bench: () => [box(2, 0.7, 0.9)],
  fence: (e) => [box(e.length, 0.14, FENCE_HEIGHT[e.style])],
  wall: (e) => [box(e.length, 1, e.height)],
};

/** Parts of one entity, converted to world space for physics and layout checks. */
export function collidersFor(entity) {
  const yaw = entity.yaw ?? 0;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return FOOTPRINTS[entity.kind](entity).map(({ dx, dz, ...part }) => ({
    ...part,
    kind: entity.kind,
    onRoad: Boolean(entity.onRoad),
    entity,
    yaw,
    x: entity.x + dx * cos + dz * sin,
    z: entity.z - dx * sin + dz * cos,
  }));
}

// Greywood's road network as axis-aligned rectangles, plus the strips derived from it.
// +X is east, -Z is north.

const road = (name, kind, x0, x1, z0, z1) => ({
  name,
  kind, // 'main' | 'street' | 'industrial' | 'track'
  x: (x0 + x1) / 2,
  z: (z0 + z1) / 2,
  width: x1 - x0,
  depth: z1 - z0,
});

export const ROADS = [
  // Through routes linking both districts
  road('North Road', 'main', -116, 122.5, -67, -57),
  road('Main Street', 'main', -116, 122.5, -6, 6),
  road('Freight Track', 'track', -36, 24, 36.5, 42.5),
  // Old Town
  road('West Lane', 'street', -116, -108, -67, 64),
  road('Chapel Street', 'street', -78, -70, -67, 64),
  road('Market Street', 'street', -40.5, -31.5, -67, 64),
  road('Elm Street', 'street', -116, -31.5, -35, -27),
  road('Orchard Lane', 'street', -116, -31.5, 27, 35),
  road('South Lane', 'street', -116, -31.5, 56, 64),
  // Industrial Zone
  road('Depot Road', 'industrial', 17.5, 30.5, -67, 68.5),
  road('Foundry Road', 'industrial', 65.5, 78.5, -67, 68.5),
  road('Perimeter Road', 'industrial', 109.5, 122.5, -67, 68.5),
  road('Dock Road', 'industrial', 17.5, 122.5, 55.5, 68.5),
];

export const RAIL = Object.freeze({ x: 1, width: 8, minZ: -80, maxZ: 80 });

export const isAlongX = (r) => r.width >= r.depth;

/** Removes the intervals in `cuts` from [start, end]. */
function subtract(start, end, cuts) {
  let pieces = [[start, end]];
  for (const [a, b] of cuts) {
    pieces = pieces.flatMap(([s, e]) => {
      if (b <= s || a >= e) return [[s, e]];
      return [
        [s, a],
        [b, e],
      ].filter(([from, to]) => to - from > 0.5);
    });
  }
  return pieces;
}

/** Strips of `stripWidth` along both edges of each road, interrupted where another road crosses. */
export function roadEdgeStrips(roads, stripWidth, filter = () => true) {
  const strips = [];
  for (const current of roads.filter(filter)) {
    const alongX = isAlongX(current);
    const centre = alongX ? current.x : current.z;
    const length = alongX ? current.width : current.depth;
    const crossCentre = alongX ? current.z : current.x;
    const half = (alongX ? current.depth : current.width) / 2;

    for (const side of [-1, 1]) {
      const cross = crossCentre + side * (half + stripWidth / 2);
      const cuts = roads
        .filter((other) => other !== current)
        .filter((other) => {
          const c = alongX ? other.z : other.x;
          const h = (alongX ? other.depth : other.width) / 2;
          return Math.abs(c - cross) < h + stripWidth / 2 - 0.01;
        })
        .map((other) => {
          const c = alongX ? other.x : other.z;
          const h = (alongX ? other.width : other.depth) / 2;
          return [c - h, c + h];
        });

      for (const [from, to] of subtract(centre - length / 2, centre + length / 2, cuts)) {
        const mid = (from + to) / 2;
        const size = to - from;
        strips.push(
          alongX
            ? { x: mid, z: cross, width: size, depth: stripWidth, road: current.name, side }
            : { x: cross, z: mid, width: stripWidth, depth: size, road: current.name, side },
        );
      }
    }
  }
  return strips;
}

export const SIDEWALK_WIDTH = 2.2;
export const sidewalks = () => roadEdgeStrips(ROADS, SIDEWALK_WIDTH, (r) => r.kind === 'street' || r.kind === 'main');

/** Centre-line dashes, leaving junctions blank. */
export function laneDashes(allRoads, { length = 2.4, spacing = 5 } = {}) {
  const dashes = [];
  for (const current of allRoads.filter((r) => r.kind !== 'track')) {
    const alongX = isAlongX(current);
    const span = alongX ? current.width : current.depth;

    for (let offset = -span / 2 + spacing / 2; offset < span / 2; offset += spacing) {
      const x = current.x + (alongX ? offset : 0);
      const z = current.z + (alongX ? 0 : offset);
      const inJunction = allRoads.some(
        (other) =>
          other !== current &&
          Math.abs(x - other.x) < other.width / 2 + length / 2 &&
          Math.abs(z - other.z) < other.depth / 2 + length / 2,
      );
      if (!inJunction) dashes.push({ x, z, alongX, length, kind: current.kind });
    }
  }
  return dashes;
}

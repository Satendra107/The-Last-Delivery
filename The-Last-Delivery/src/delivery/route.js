// Road-following guidance. One search outward from the target gives every cell its next step,
// so asking for the route from a moving van is cheap.
import { insideRect, touchesSolid } from '../world/placement.js';

const CELL = 1.5;
const CLEARANCE = 1.3;
const OFF_ROAD_COST = 4;

export function createRouter({ bounds, roads, solids }) {
  const columns = Math.ceil((bounds.maxX - bounds.minX) / CELL);
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / CELL);
  const size = columns * rows;
  const centre = (i) => ({
    x: bounds.minX + ((i % columns) + 0.5) * CELL,
    z: bounds.minZ + (Math.floor(i / columns) + 0.5) * CELL,
  });
  const cellAt = (x, z) => {
    const column = Math.min(columns - 1, Math.max(0, Math.floor((x - bounds.minX) / CELL)));
    const row = Math.min(rows - 1, Math.max(0, Math.floor((z - bounds.minZ) / CELL)));
    return row * columns + column;
  };

  const cost = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const { x, z } = centre(i);
    cost[i] = roads.some((r) => insideRect(x, z, r)) ? 1 : OFF_ROAD_COST;
  }
  for (const solid of solids) {
    const reach =
      (solid.shape === 'cylinder' ? solid.radius : Math.hypot(solid.width, solid.depth) / 2) +
      CLEARANCE + CELL;
    for (let z = solid.z - reach; z <= solid.z + reach; z += CELL) {
      for (let x = solid.x - reach; x <= solid.x + reach; x += CELL) {
        const i = cellAt(x, z);
        const c = centre(i);
        if (touchesSolid(c.x, c.z, CLEARANCE, solid)) cost[i] = 0; // 0 means blocked
      }
    }
  }

  const neighbours = (i, visit) => {
    const column = i % columns;
    const row = Math.floor(i / columns);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if ((!dx && !dz) || column + dx < 0 || column + dx >= columns) continue;
        if (row + dz < 0 || row + dz >= rows) continue;
        // No squeezing diagonally past a corner.
        if (dx && dz && (!cost[i + dx] || !cost[i + dz * columns])) continue;
        visit(i + dz * columns + dx, dx && dz ? Math.SQRT2 : 1);
      }
    }
  };

  const fields = new Map(); // target key -> next-step table

  function field(target) {
    const key = `${target.x},${target.z}`;
    if (fields.has(key)) return fields.get(key);

    const next = new Int32Array(size).fill(-1);
    const best = new Float64Array(size).fill(Infinity);
    const heap = []; // [distance, cell]
    const push = (item) => {
      let i = heap.push(item) - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent][0] <= item[0]) break;
        heap[i] = heap[parent];
        i = parent;
      }
      heap[i] = item;
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (!heap.length) return top;
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child += 1;
        if (heap[child][0] >= last[0]) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
      return top;
    };

    const goal = cellAt(target.x, target.z);
    best[goal] = 0;
    push([0, goal]);
    while (heap.length) {
      const [distance, cell] = pop();
      if (distance > best[cell]) continue;
      neighbours(cell, (other, length) => {
        if (!cost[other]) return;
        const total = distance + length * cost[other];
        if (total < best[other]) {
          best[other] = total;
          next[other] = cell;
          push([total, other]);
        }
      });
    }
    const result = { goal, next };
    fields.set(key, result);
    return result;
  }

  /** The reachable cell at or near a position (the van may be hugging a wall). */
  function start(from, { goal, next }) {
    const origin = cellAt(from.x, from.z);
    for (let ring = 0; ring <= 4; ring += 1) {
      for (let dz = -ring; dz <= ring; dz += 1) {
        for (let dx = -ring; dx <= ring; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          const i = origin + dz * columns + dx;
          if (i >= 0 && i < size && (i === goal || next[i] >= 0)) return i;
        }
      }
    }
    return -1;
  }

  return {
    /** Points from `from` to `target` and the driving distance, or null if unreachable. */
    route(from, target) {
      const table = field(target);
      let cell = start(from, table);
      if (cell < 0) return null;
      const points = [{ x: from.x, z: from.z }];
      while (cell !== table.goal) {
        cell = table.next[cell];
        points.push(centre(cell));
      }
      points[points.length - 1] = { x: target.x, z: target.z };
      let distance = 0;
      for (let i = 1; i < points.length; i += 1) {
        distance += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
      }
      return { points, distance };
    },
  };
}

/** Evenly spaced points along a route, for drawing it. */
export function sampleRoute(points, spacing, skip, limit) {
  const samples = [];
  let travelled = 0;
  let nextAt = skip;
  for (let i = 1; i < points.length && samples.length < limit; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    while (nextAt <= travelled + length && samples.length < limit) {
      const t = (nextAt - travelled) / length;
      samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      nextAt += spacing;
    }
    travelled += length;
  }
  return samples;
}

/** Clockwise angle from screen-up to a world offset, as seen by the fixed isometric camera. */
export function screenBearing(dx, dz, { azimuth, elevation }) {
  const right = dx * Math.cos(azimuth) - dz * Math.sin(azimuth);
  const up = -(dx * Math.sin(azimuth) + dz * Math.cos(azimuth)) * Math.sin(elevation);
  return Math.atan2(right, up);
}

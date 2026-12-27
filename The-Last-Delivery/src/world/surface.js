// How rough the ground is: 0 on tarmac and paving, 1 on open ground, in between on the dirt track.
import { insideRect } from './placement.js';

const PAVEMENT = 2.4; // sidewalks count as smooth
const PAVED = new Set(['paving', 'concrete']);

export function createSurface({ roads, areas }) {
  const tarmac = roads.filter((r) => r.kind !== 'track');
  const tracks = roads.filter((r) => r.kind === 'track');
  const paved = areas.filter((a) => PAVED.has(a.type));

  return function roughnessAt(x, z) {
    if (tarmac.some((r) => insideRect(x, z, r, PAVEMENT))) return 0;
    if (paved.some((a) => insideRect(x, z, a, 1))) return 0;
    return tracks.some((r) => insideRect(x, z, r)) ? 0.7 : 1;
  };
}

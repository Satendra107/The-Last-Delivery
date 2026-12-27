// Homes, shops, the ruin and Old Town landmarks. Local +Z is the front.
import { signText } from './signText.js';

/** Window on a south (+Z) face; `variant` boards some of them up. */
function frontWindow(m, x, y, z, variant, width = 1.2) {
  m.box(x, y, z, width + 0.18, 1.3, 0.06, 'frame');
  m.box(x, y, z + 0.02, width, 1.12, 0.06, 'glass');
  if (variant % 3 === 0) {
    m.box(x, y + 0.2, z + 0.08, width + 0.2, 0.22, 0.04, 'wood');
    m.box(x, y - 0.25, z + 0.08, width + 0.2, 0.22, 0.04, 'wood');
  }
}

/** Window on an east (+X) face. */
function sideWindow(m, x, y, z) {
  m.box(x, y, z, 0.06, 1.2, 1.2, 'frame');
  m.box(x + 0.02, y, z, 0.06, 1.02, 1.02, 'glass');
}

/** A patch of missing tiles lying just above a pitched roof's front slope. */
export function roofHole(m, x, eave, depth, rise, size, color = 'dark', lift = 0.04) {
  const slope = (t) => [eave + rise * t + lift, (depth / 2) * (1 - t)];
  const [y0, z0] = slope(0.25);
  const [y1, z1] = slope(0.65);
  m.quad([x - size, y0, z0], [x + size * 0.6, y0, z0], [x + size, y1, z1], [x - size * 0.5, y1, z1], color);
}

/** The per-house variation, shared with the restoration scenery so repairs line up. */
export function houseShape(e) {
  const seed = Math.abs(Math.round(e.x * 7 + e.z * 3));
  return { seed, rise: 1.9 + (seed % 3) * 0.25, holed: Boolean(seed % 2) };
}

/** Creepers climbing one corner. */
function ivy(m, x, z, height, seed) {
  for (let i = 0; i < 5; i += 1) {
    const y = 0.4 + (height * 0.75 * i) / 5;
    m.blob(x - i * 0.09, y, z, 0.55 - i * 0.06, 0.5, 0.22, i % 2 ? 'ivy' : 'leafDark', seed + i);
  }
}

export function house(m, e) {
  const { width: w, depth: d, height: h, wall, roof } = e;
  const { seed, rise, holed } = houseShape(e);
  m.box(0, h / 2, 0, w, h, d, wall);
  m.box(0, 0.25, 0, w + 0.12, 0.5, d + 0.12, 'concrete');
  m.gable(0, h, 0, w + 0.8, d + 0.9, rise, roof, wall);
  if (holed) roofHole(m, -w * 0.2, h, d + 0.9, rise, 0.9);
  m.box(w * 0.28, h + 1.5, -d * 0.2, 0.7, 1.6, 0.7, 'brick', { top: 'dark' });

  const doorX = (seed % 2 ? -1 : 1) * w * 0.18;
  m.box(doorX, 1.1, d / 2 + 0.03, 1.15, 2.2, 0.08, 'door');
  m.box(doorX, 2.4, d / 2 + 0.14, 1.7, 0.14, 0.3, roof);
  frontWindow(m, -w * 0.32, 1.7, d / 2 + 0.02, seed);
  frontWindow(m, w * 0.32, 1.7, d / 2 + 0.02, seed + 1);
  if (h > 4) {
    frontWindow(m, -w * 0.25, h - 0.95, d / 2 + 0.02, seed + 2, 1);
    frontWindow(m, w * 0.25, h - 0.95, d / 2 + 0.02, seed + 3, 1);
  }
  sideWindow(m, w / 2 + 0.02, 1.7, -d * 0.2);
  sideWindow(m, w / 2 + 0.02, 1.7, d * 0.2);
  if (seed % 3 !== 2) ivy(m, w / 2 - 0.5, d / 2 + 0.06, h, seed);
}

export function shop(m, e) {
  const { width: w, depth: d, height: h, wall, awning, sign } = e;
  const seed = Math.abs(Math.round(e.x * 5 + e.z));
  m.box(0, h / 2, 0, w, h, d, wall, { top: 'roofFlat' });
  // Parapet
  m.box(0, h + 0.2, d / 2 - 0.15, w, 0.4, 0.3, 'curb');
  m.box(0, h + 0.2, -d / 2 + 0.15, w, 0.4, 0.3, 'curb');
  m.box(w / 2 - 0.15, h + 0.2, 0, 0.3, 0.4, d - 0.6, 'curb');
  m.box(-w / 2 + 0.15, h + 0.2, 0, 0.3, 0.4, d - 0.6, 'curb');
  m.box(-w * 0.2, h + 0.35, -d * 0.15, 1.6, 0.7, 1.2, 'steel'); // roof unit

  // Moss collecting on the flat roof
  m.blob(w * 0.22, h + 0.02, d * 0.12, w * 0.2, 0.14, d * 0.18, 'moss', seed);
  m.blob(-w * 0.3, h + 0.02, d * 0.28, w * 0.12, 0.12, d * 0.1, 'ivy', seed + 1);

  // Shopfront
  m.box(-w * 0.12, 1.3, d / 2 + 0.03, w * 0.56, 2, 0.08, 'glass');
  m.box(-w * 0.12, 1.3, d / 2 + 0.09, 0.14, 2, 0.04, 'frame');
  if (seed % 2) m.box(-w * 0.27, 1.3, d / 2 + 0.1, w * 0.2, 1.5, 0.06, 'wood');
  m.box(w * 0.32, 1.1, d / 2 + 0.03, 1.2, 2.2, 0.08, 'door');

  // Striped awning, above the van's roof line
  const stripes = 7;
  for (let i = 0; i < stripes; i += 1) {
    const x = -w / 2 + ((i + 0.5) * w) / stripes;
    const colour = i % 2 ? 'white' : awning;
    m.box(x, 2.72, d / 2 + 0.55, w / stripes, 0.14, 1.2, colour);
  }
  if (sign) {
    m.box(0, h - 0.6, d / 2 + 0.08, sign.length * 0.9 + 0.5, 1.1, 0.12, 'dark');
    signText(m, sign, 0, h - 0.6, d / 2 + 0.18, 0.17, 'white');
  }
  sideWindow(m, w / 2 + 0.02, 1.8, -d * 0.18);
  if (seed % 3 === 0) ivy(m, w / 2 - 0.4, d / 2 + 0.06, h, seed);
}

export function garage(m, e) {
  const { width: w, depth: d, height: h } = e;
  const front = d / 2;
  m.box(0, h / 2, 0, w, h, d, 'plaster', { top: 'roofFlat' });
  m.box(0, h - 0.35, 0, w + 0.3, 0.7, d + 0.3, 'orange', { top: 'roofFlat' });

  // Roller door, raised a little
  m.box(-2, 1.95, front + 0.02, 6.8, 3.9, 0.06, 'dark');
  for (let i = 0; i < 6; i += 1) m.box(-2, 3.7 - i * 0.48, front + 0.08, 6.6, 0.4, 0.06, 'steel');
  for (const x of [-5.55, 1.55]) m.box(x, 1.95, front + 0.1, 0.3, 3.9, 0.14, 'orange');
  m.box(4.6, 1.15, front + 0.03, 1.3, 2.3, 0.08, 'door');
  frontWindow(m, 6.3, 1.9, front + 0.02, 1, 1);
  for (let z = -3; z <= 3; z += 2.5) sideWindow(m, w / 2 + 0.02, 2.4, z);

  // Rooftop sign, antenna and beacon
  m.box(0, h + 1.35, front - 0.6, 10, 2.4, 0.2, 'dark');
  m.box(0, h + 2.65, front - 0.6, 10.3, 0.2, 0.3, 'orange');
  signText(m, 'GARAGE', 0, h + 1.35, front - 0.42, 0.37, 'white');
  for (const x of [-4.5, 4.5]) m.box(x, h + 0.1, front - 0.75, 0.2, 0.4, 0.2, 'steel');
  m.cylinder(-6, h, -3, 0.1, 0.06, 5, 5, 'steel');
  m.blob(-6, h + 5.1, -3, 0.25, 0.25, 0.25, 'red');
  m.box(3, h + 0.45, -2, 2.4, 0.9, 1.8, 'steel');
  m.blob(-4, h + 0.02, -2, 1.8, 0.14, 1.3, 'moss', 8);
  ivy(m, w / 2 - 0.5, front + 0.06, h, 11);
}

export function ruin(m, e) {
  const { width: w, depth: d, wall } = e;
  // Jagged wall tops: a row of segments of differing height inside each collider.
  const jagged = (x0, z0, x1, z1, height, seed) => {
    const count = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3));
    const alongX = z0 === z1;
    const length = Math.hypot(x1 - x0, z1 - z0) / count;
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const h = height * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.3 + seed)));
      m.box(x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t,
        alongX ? length : 0.5, h, alongX ? 0.5 : length, wall, { top: 'concrete' });
    }
  };
  jagged(-w / 2, -d / 2 + 0.25, w / 2, -d / 2 + 0.25, 3.2, 1);
  jagged(-w / 2 + 0.25, -d / 2 + 0.5, -w / 2 + 0.25, d / 2, 2.6, 2);
  jagged(w / 2 - 0.25, -d * 0.475, w / 2 - 0.25, -d * 0.025, 1.8, 4);
  // Low debris the van can roll over
  for (let i = 0; i < 9; i += 1) {
    const x = Math.sin(i * 4.1) * w * 0.3;
    const z = Math.cos(i * 2.7) * d * 0.28;
    m.blob(x, 0.08, z, 0.5, 0.18, 0.4, i % 2 ? wall : 'concrete', i);
  }
  m.box(-w * 0.15, 0.22, 0, 3.2, 0.14, 0.2, 'wood', { yaw: 0.6 });
}

export function clockTower(m) {
  m.box(0, 1, 0, 4.2, 2, 4.2, 'concrete');
  m.box(0, 6, 0, 3.6, 8, 3.6, 'brick');
  m.box(0, 10.2, 0, 4.1, 0.4, 4.1, 'curb');
  m.box(0, 11.7, 0, 3.8, 2.6, 3.8, 'sand');
  // Stopped clocks on the two visible faces
  m.box(0, 11.7, 1.93, 2, 2, 0.08, 'white');
  m.box(0, 12.05, 2, 0.14, 0.8, 0.04, 'dark');
  m.box(0.3, 11.7, 2, 0.7, 0.12, 0.04, 'dark');
  m.box(1.93, 11.7, 0, 0.08, 2, 2, 'white');
  m.box(2, 12.05, 0, 0.04, 0.8, 0.14, 'dark');
  m.box(2, 11.7, -0.3, 0.04, 0.12, 0.7, 'dark');
  m.cylinder(0, 13, 0, 3, 0, 3.4, 4, 'roofSlate', { turn: Math.PI / 4 });
  m.box(0, 1.5, 2.14, 1.2, 2.6, 0.08, 'door');
  ivy(m, 1.2, 1.86, 7, 3);
}

export function fountain(m, e) {
  const r = e.radius;
  m.cylinder(0, 0, 0, r, r, 0.7, 10, 'curb');
  m.cylinder(0, 0.7, 0, r * 0.8, r * 0.8, 0.02, 10, 'moss');
  m.cylinder(0, 0.7, 0, 0.45, 0.3, 1.3, 8, 'curb');
  m.cylinder(0, 1.9, 0, 0.3, 1, 0.3, 8, 'curb');
  m.blob(0.6, 0.85, 0.5, 0.6, 0.35, 0.6, 'bush', 2);
}

// Trees, bushes, grass and ground clutter. Each is one prototype drawn many times with instancing.

export function treeRound(m) {
  m.cylinder(0, 0, 0, 0.3, 0.2, 3.4, 6, 'trunk');
  m.blob(0, 4.5, 0, 1.9, 1.5, 1.9, 'leaf', 1);
  m.blob(0.8, 5.2, 0.4, 1.2, 1.1, 1.2, 'leafDark', 2);
  m.blob(-0.9, 4.4, -0.5, 1.2, 1.1, 1.2, 'leafDark', 3);
}

export function treePine(m) {
  m.cylinder(0, 0, 0, 0.3, 0.2, 3, 6, 'trunk');
  m.cylinder(0, 2.7, 0, 1.9, 0.3, 2.2, 7, 'pine');
  m.cylinder(0, 4.1, 0, 1.45, 0.2, 2, 7, 'pine');
  m.cylinder(0, 5.4, 0, 1, 0, 1.8, 7, 'pine');
}

export function deadTree(m) {
  m.cylinder(0, 0, 0, 0.28, 0.16, 4.2, 6, 'deadWood');
  m.tube([0, 2.7, 0], [1.3, 4.3, 0.3], 0.13, 0.04, 5, 'deadWood');
  m.tube([0, 3.3, 0], [-1, 4.8, -0.4], 0.11, 0.03, 5, 'deadWood');
  m.tube([0, 4.1, 0], [0.2, 5.6, 0.5], 0.1, 0.02, 5, 'deadWood');
}

export function bush(m) {
  m.blob(0, 0.42, 0, 0.75, 0.55, 0.75, 'bush', 2);
  m.blob(0.5, 0.3, 0.3, 0.5, 0.4, 0.5, 'leafDark', 6);
}

/** Thin blades drawn from both sides. */
function blades(m, height, spread, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = i * 2.4;
    const x = Math.cos(angle) * spread * (i % 3) * 0.5;
    const z = Math.sin(angle) * spread * (i % 3) * 0.5;
    const h = height * (0.7 + 0.3 * ((i * 7) % 4) / 3);
    const a = [x - 0.06, 0, z];
    const b = [x + 0.06, 0, z];
    const tip = [x + Math.cos(angle) * 0.1, h, z + Math.sin(angle) * 0.1];
    m.triangle(a, b, tip, color);
    m.triangle(b, a, tip, color);
  }
}

export const grass = (m) => blades(m, 0.38, 0.3, 'grass', 7);
export const tallGrass = (m) => blades(m, 0.85, 0.36, 'dryGrass', 9);

export function litter(m) {
  m.flat(0, 0.045, 0, 0.3, 0.22, 'paint', 0.4);
  m.flat(0.45, 0.042, 0.2, 0.18, 0.26, 'curb', 1.3);
  m.flat(-0.3, 0.044, 0.35, 0.14, 0.14, 'rust', 0.9);
}

/** Irregular flat patch. */
function patch(m, y, rx, rz, color) {
  for (let i = 0; i < 7; i += 1) {
    const point = (k) => {
      const angle = (-k / 7) * Math.PI * 2;
      const wobble = 0.65 + 0.35 * Math.abs(Math.sin(k % 7 * 3.7));
      return [Math.cos(angle) * rx * wobble, y, Math.sin(angle) * rz * wobble];
    };
    m.triangle([0, y, 0], point(i), point(i + 1), color);
  }
}

export const moss = (m) => patch(m, 0.028, 1, 0.65, 'roadMoss');

export function crack(m) {
  m.flat(0, 0.03, 0, 1.3, 0.07, 'crack', 0.2);
  m.flat(0.7, 0.03, -0.3, 0.8, 0.05, 'crack', 0.9);
  m.flat(-0.6, 0.03, 0.25, 0.6, 0.05, 'crack', -0.7);
}

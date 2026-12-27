// Fences, walls, hazards and street furniture.
import { FENCE_HEIGHT } from '../../world/colliders.js';
import { signText } from './signText.js';

export function fence(m, e) {
  const { length, style } = e;
  const height = FENCE_HEIGHT[style];
  const posts = (spacing, size, color) => {
    const count = Math.max(1, Math.round(length / spacing));
    for (let i = 0; i <= count; i += 1) {
      const x = -length / 2 + 0.06 + ((length - 0.12) * i) / count;
      m.box(x, height / 2, 0, size, height, size, color);
    }
  };
  if (style === 'picket') {
    posts(0.5, 0.11, 'frame');
    for (const y of [0.35, 0.72]) m.box(0, y, 0, length, 0.1, 0.07, 'frame');
  } else if (style === 'chain') {
    posts(2.8, 0.12, 'steel');
    for (let y = 0.35; y < height; y += 0.42) m.box(0, y, 0, length, 0.045, 0.045, 'steel');
    m.box(0, height, 0, length, 0.09, 0.09, 'rust');
  } else {
    m.box(0, height / 2, 0, length, height, 0.14, 'curb');
  }
}

export function wall(m, e) {
  const { length, height } = e;
  const panels = Math.max(1, Math.round(length / 4));
  const size = length / panels;
  for (let i = 0; i < panels; i += 1) {
    const x = -length / 2 + size * (i + 0.5);
    const h = height - (i % 3 === 1 ? 0.3 : 0);
    m.box(x, h / 2, 0, size - 0.06, h, 0.8, 'concrete', { top: 'curb' });
    m.box(x - size / 2, height / 2, 0, 0.35, height, 1, 'curb');
    if (i % 4 === 2) m.blob(x, h, 0, 0.9, 0.4, 0.55, 'ivy', i);
  }
}

export function fallenTree(m, e) {
  const half = e.length / 2;
  m.tube([-half + 0.1, 0.42, 0], [half - 0.9, 0.42, 0], 0.42, 0.3, 7, 'trunk');
  m.tube([-half + 0.5, 0.45, 0], [-half + 0.9, 1.1, 0.4], 0.14, 0.06, 5, 'trunk');
  m.tube([0, 0.5, 0], [0.6, 1.05, -0.45], 0.12, 0.05, 5, 'trunk');
  m.blob(half - 0.75, 0.6, 0, 0.72, 0.65, 0.65, 'leafDark', 4);
  m.blob(half - 1.5, 0.75, 0.15, 0.55, 0.5, 0.5, 'leaf', 9);
}

export function rubble(m, e) {
  const r = e.radius;
  const colours = ['concrete', 'brick', 'curb', 'concrete'];
  // One lump in the middle, seven around it: fills the collision circle.
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI * 2) / 7;
    const reach = i === 0 ? 0 : r * 0.57;
    const size = r * (i === 0 ? 0.55 : 0.43);
    m.blob(Math.cos(angle) * reach, size * 0.6, Math.sin(angle) * reach,
      size, size * 0.8, size, colours[i % 4], i);
  }
  m.box(0, r * 0.45, 0, r * 1.5, 0.12, 0.14, 'rust', { yaw: 0.7 });
}

export function fuelPump(m) {
  m.box(0, 0.1, 0, 0.8, 0.2, 0.7, 'concrete');
  m.box(0, 0.9, 0, 0.65, 1.4, 0.5, 'red');
  m.box(0, 1.65, 0, 0.7, 0.14, 0.55, 'white');
  m.box(0, 1.2, 0.27, 0.45, 0.35, 0.03, 'glass');
}

export function sign(m, e) {
  for (const x of [-1.3, 1.3]) m.cylinder(x, 0, 0, 0.11, 0.11, 3.2, 6, 'steel');
  m.box(0, 3.3, 0, e.text.length * 0.75 + 0.5, 1.2, 0.14, 'orange');
  signText(m, e.text, 0, 3.3, 0.13, 0.17, 'white');
}

export function crossingPost(m) {
  m.cylinder(0, 0, 0, 0.14, 0.12, 2.8, 6, 'white');
  for (const y of [0.4, 1.2, 2]) m.cylinder(0, y, 0, 0.16, 0.16, 0.35, 6, 'red');
  m.box(0, 2.8, 0.08, 0.9, 0.16, 0.06, 'white', { yaw: 0 });
}

export function bench(m) {
  m.box(0, 0.48, 0.05, 2, 0.12, 0.55, 'wood');
  m.box(0, 0.78, -0.27, 2, 0.24, 0.08, 'wood');
  for (const x of [-0.82, 0.82]) m.box(x, 0.3, -0.05, 0.12, 0.6, 0.5, 'dark');
}

export function jersey(m) {
  m.box(0, 0.28, 0, 3, 0.56, 0.7, 'concrete');
  m.box(0, 0.78, 0, 2.95, 0.44, 0.34, 'curb');
  for (const x of [-0.9, 0.3]) m.box(x, 0.72, 0.18, 0.5, 0.5, 0.02, 'red');
}

export function pallets(m) {
  for (let i = 0; i < 5; i += 1) {
    const y = 0.12 + i * 0.24;
    m.box(0, y + 0.08, 0, 1.55, 0.07, 1.55, i % 2 ? 'wood' : 'deadWood', { yaw: (i % 3) * 0.03 });
    for (const x of [-0.65, 0, 0.65]) m.box(x, y - 0.04, 0, 0.18, 0.16, 1.5, 'wood');
  }
}

export function barrel(m) {
  m.cylinder(0, 0, 0, 0.42, 0.42, 1.1, 8, 'rust');
  for (const y of [0.22, 0.82]) m.cylinder(0, y, 0, 0.45, 0.45, 0.08, 8, 'dark');
}

export function tyres(m) {
  for (let i = 0; i < 4; i += 1) {
    const x = (i % 2) * 0.06;
    m.cylinder(x, i * 0.3, 0, 0.52, 0.52, 0.27, 9, 'dark');
    m.cylinder(x, i * 0.3 + 0.27, 0, 0.24, 0.24, 0.02, 7, 'crack');
  }
}

export function streetlight(m) {
  m.cylinder(0, 0, 0, 0.17, 0.1, 6, 6, 'steel');
  m.tube([0, 5.9, 0], [0, 6.2, 1.3], 0.07, 0.06, 5, 'steel');
  m.box(0, 6.15, 1.5, 0.42, 0.2, 0.7, 'dark');
  m.box(0, 6.03, 1.5, 0.3, 0.06, 0.5, 'lamp');
}

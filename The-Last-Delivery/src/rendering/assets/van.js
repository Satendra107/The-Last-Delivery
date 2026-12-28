// Geometry of the delivery van, merged by material. -Z is forward. No Three.js here.
import { MeshBuilder } from './meshBuilder.js';

export const WHEEL_RADIUS = 0.45;
export const WHEEL_WIDTH = 0.35;

export function chassisShape(size) {
  const m = new MeshBuilder();
  const L = size.length / 2;
  const W = size.width / 2;
  m.box(0, 0.225, L - 1.45, size.width, 1.55, 2.9, 'vanBody'); // cargo box
  m.box(0, -0.15, -L + 0.85, 2.1, 0.8, 1.7, 'vanAccent'); // lower cab
  m.box(0, 0.5, -L + 1.05, 2.1, 0.5, 1.3, 'vanAccent'); // upper cab
  m.box(0, 0.79, -L + 1.05, 1.9, 0.08, 1.1, 'vanBody');
  // Glass
  m.box(0, 0.5, -L + 0.39, 1.85, 0.36, 0.04, 'vanGlass');
  for (const side of [-1, 1]) {
    m.box(side * (W - 0.04), 0.5, -L + 1.05, 0.04, 0.36, 0.8, 'vanGlass');
    m.box(side * W, 0.15, L - 1.45, 0.03, 0.28, 2.6, 'vanAccent'); // delivery stripe
    m.box(side * (W + 0.14), 0.36, -L + 0.75, 0.16, 0.26, 0.1, 'vanDark'); // mirror
    m.box(side * (W + 0.04), 0.3, -L + 0.75, 0.1, 0.05, 0.05, 'vanDark');
    m.box(side * (W - 0.12), -0.52, L - 0.85, 0.36, 0.1, 1.15, 'vanDark'); // rear arches
    m.box(side * (W - 0.1), 1.08, L - 1.45, 0.08, 0.1, 2.5, 'vanDark'); // roof rails
  }
  m.box(0, -0.5, -L + 0.07, size.width, 0.22, 0.14, 'vanDark');
  m.box(0, -0.5, L - 0.07, size.width, 0.22, 0.14, 'vanDark');
  m.box(0, -0.18, -L + 0.01, 0.7, 0.2, 0.04, 'vanDark'); // grille
  m.box(0, 0.22, L + 0.01, 0.04, 1.35, 0.02, 'vanDark'); // rear door seam
  m.tube([-0.6, -0.62, L - 0.25], [-0.6, -0.62, L + 0.14], 0.07, 0.07, 6, 'hub'); // exhaust
  return m;
}

export function cargoShape(size) {
  const m = new MeshBuilder();
  const z = size.length / 2 - 1.45;
  m.box(-0.45, 1.3, z - 0.5, 0.8, 0.5, 0.9, 'wood');
  m.box(0.45, 1.24, z - 0.35, 0.75, 0.38, 0.7, 'olive');
  m.box(0, 1.28, z + 0.65, 1.5, 0.46, 0.8, 'sand');
  m.box(0, 1.53, z + 0.65, 1.56, 0.05, 0.14, 'dark'); // strap
  return m;
}

export function wheelShape() {
  const m = new MeshBuilder();
  const half = WHEEL_WIDTH / 2;
  m.tube([-half, 0, 0], [half, 0, 0], WHEEL_RADIUS, WHEEL_RADIUS, 14, 'vanDark');
  m.tube([-half - 0.02, 0, 0], [half + 0.02, 0, 0], 0.2, 0.2, 10, 'hub');
  // Spokes make rolling visible.
  m.box(0, 0, 0, WHEEL_WIDTH + 0.07, 0.09, 0.56, 'hub');
  m.box(0, 0, 0, WHEEL_WIDTH + 0.07, 0.56, 0.09, 'hub');
  return m;
}

export function pair(x, y, z, width, height, color) {
  const m = new MeshBuilder();
  for (const side of [-x, x]) m.box(side, y, z, width, height, 0.05, color);
  return m;
}

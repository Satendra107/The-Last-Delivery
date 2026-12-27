// Abandoned cars and trucks. Like the van, local -Z is the nose.

function wheel(m, x, y, z, radius) {
  m.tube([x - 0.16, y, z], [x + 0.16, y, z], radius, radius, 8, 'dark');
  m.tube([x - 0.18, y, z], [x + 0.18, y, z], radius * 0.45, radius * 0.45, 6, 'steel');
}

export function car(m, e) {
  const paint = e.color;
  m.box(0, 0.68, 0, 1.96, 0.6, 4.3, paint);
  m.box(0, 1.22, 0.35, 1.76, 0.52, 2.1, 'glass');
  m.box(0, 1.52, 0.4, 1.82, 0.12, 1.9, paint);
  for (const z of [-0.6, 0.4, 1.35]) m.box(0, 1.22, z, 1.8, 0.52, 0.1, paint);
  for (const x of [-0.89, 0.89]) {
    wheel(m, x, 0.38, -1.4, 0.38);
    wheel(m, x, 0.38, 1.4, 0.38);
  }
  m.box(0, 0.52, -2.16, 1.9, 0.18, 0.08, 'steel');
  m.box(0, 0.52, 2.16, 1.9, 0.18, 0.08, 'steel');
  m.box(0.4, 0.99, -1.4, 0.9, 0.02, 0.8, 'rust');
  m.box(-0.99, 0.7, 0.8, 0.02, 0.4, 0.9, 'rust');
  // A weed that has grown against it
  m.blob(-0.85, 0.2, 1.95, 0.25, 0.3, 0.25, 'bush', 5);
}

export function truck(m, e) {
  const paint = e.color;
  // Cab
  m.box(0, 1.75, -3.6, 2.55, 2.3, 2.7, paint);
  m.box(0, 2.25, -4.97, 2.3, 0.9, 0.04, 'glass');
  m.box(1.29, 2.25, -4.1, 0.04, 0.9, 1.2, 'glass');
  m.box(0, 0.85, -4.95, 2.6, 0.4, 0.1, 'steel');
  // Trailer
  m.box(0, 1.05, 1.6, 2.3, 0.3, 7.2, 'dark');
  m.box(0, 2.35, 1.6, 2.6, 2.3, 7.2, 'sheet');
  for (let z = -1.6; z <= 4.8; z += 1.3) m.box(1.32, 2.35, z, 0.05, 2.2, 0.14, 'steel');
  m.box(1.33, 2.1, 1.2, 0.02, 0.9, 1.8, 'rust');
  for (const x of [-1.15, 1.15]) {
    for (const z of [-3.9, 2.9, 4.1]) wheel(m, x, 0.55, z, 0.55);
  }
}

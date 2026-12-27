import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INSETS, placeEdgeMarker } from '../src/ui/edgeMarker.js';

test('a visible destination has the arrow above it, pointing down', () => {
  const mark = placeEdgeMarker({ x: 0, y: 1 - 600 / 700 }, 1000, 700); // target at (500, 300)
  assert.ok(Math.abs(mark.x - 500) < 1e-9 && Math.abs(mark.y - 240) < 1e-9);
  assert.ok(Math.abs(Math.abs(mark.angle) - Math.PI) < 1e-9);
});

test('a destination off screen puts the arrow on that edge, pointing at it', () => {
  const right = placeEdgeMarker({ x: 5, y: 0 }, 1000, 700);
  assert.ok(Math.abs(right.x - (1000 - INSETS.side)) < 1e-9);
  assert.ok(Math.abs(right.angle - Math.PI / 2) < 0.05);

  const above = placeEdgeMarker({ x: 0, y: 6 }, 1000, 700);
  assert.ok(Math.abs(above.y - INSETS.top) < 1e-9);
  assert.ok(Math.abs(above.angle) < 0.05);
});

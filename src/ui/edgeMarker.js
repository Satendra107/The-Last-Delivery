/**
 * Where to draw the destination arrow. It sits just above the target while that is on screen,
 * and slides along the screen edge toward it otherwise. One rule covers both, so there is no jump.
 */
export const INSETS = Object.freeze({ side: 56, top: 40, bottom: 130 }); // keeps clear of the controls bar
const LIFT = 60; // pixels above the target

/**
 * @param ndc the target in normalised device coordinates (-1..1, +y up)
 * @returns position in pixels and the arrow's clockwise angle from "up"
 */
export function placeEdgeMarker(ndc, width, height) {
  const target = { x: ((ndc.x + 1) / 2) * width, y: ((1 - ndc.y) / 2) * height };

  const centre = { x: width / 2, y: (INSETS.top + height - INSETS.bottom) / 2 };
  const halfWidth = Math.max(0, width / 2 - INSETS.side);
  const halfHeight = Math.max(0, (height - INSETS.top - INSETS.bottom) / 2);

  const dx = target.x - centre.x;
  const dy = target.y - LIFT - centre.y;
  // Shorten the line from the centre until it fits inside the allowed rectangle.
  const scale = Math.min(
    1,
    dx ? halfWidth / Math.abs(dx) : 1,
    dy ? halfHeight / Math.abs(dy) : 1,
  );
  const x = centre.x + dx * scale;
  const y = centre.y + dy * scale;

  return { x, y, angle: Math.atan2(target.x - x, y - target.y) };
}

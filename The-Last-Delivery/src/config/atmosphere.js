// Daylight and haze. Fog distances are measured from the camera, so they are offsets past the
// point the camera is looking at.
export const ATMOSPHERE = Object.freeze({
  sky: 0xb3beb0,
  fogStart: 12, // haze begins this far beyond the focus point
  fogEnd: 170,
  hemisphere: Object.freeze({ sky: 0xdde6e2, ground: 0x6e6250, intensity: 1.9 }),
  sun: Object.freeze({
    color: 0xffe7bd,
    intensity: 2.5,
    offset: Object.freeze({ x: -30, y: 60, z: 25 }),
  }),
});

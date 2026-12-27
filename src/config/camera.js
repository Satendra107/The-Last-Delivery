export const CAMERA = Object.freeze({
  azimuth: Math.PI / 4,
  elevation: (40 * Math.PI) / 180, // slightly steeper than true isometric
  distance: 120,
  near: 1,
  far: 400,
  viewHeight: 44, // world units visible vertically at zoom 1
  zoom: Object.freeze({
    initial: 1,
    min: 0.55,
    max: 2,
    wheelStep: 1.1, // zoom factor per mouse-wheel notch
    keyNotchesPerSecond: 6,
    smoothing: 10,
  }),
  followRate: 6, // higher follows more tightly
  lookAheadTime: 0.35, // seconds of velocity the view leads by
  lookAheadRate: 3,
});

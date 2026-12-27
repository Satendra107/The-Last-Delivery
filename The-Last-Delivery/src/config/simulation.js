export const SIMULATION = Object.freeze({
  fixedTimeStep: 1 / 60,
  maxSubSteps: 5, // beyond this the game slows down instead of spiralling
  gravity: Object.freeze({ x: 0, y: -9.81, z: 0 }),
});

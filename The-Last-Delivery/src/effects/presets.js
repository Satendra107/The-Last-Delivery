// What each kind of puff or burst looks like.
const preset = (data) => Object.freeze(data);

export const PARTICLES = Object.freeze({
  dust: preset({ count: 2, spread: 0.5, speed: 1.2, rise: 0.9, size: 0.34, life: 0.8, colors: [0xb29a74, 0x9d8766] }),
  exhaust: preset({ spread: 0.05, speed: 0.3, rise: 0.8, size: 0.13, life: 0.7, colors: [0x8d918c, 0xa5a8a2] }),
  smoke: preset({ count: 2, spread: 0.3, speed: 0.8, rise: 0.7, size: 0.32, life: 0.9, colors: [0xd4d4ce, 0xbcbcb4] }),
  splash: preset({ count: 6, spread: 0.7, speed: 3, rise: 3.2, gravity: 11, size: 0.14, life: 0.6, colors: [0xa9cfe0, 0x6d98a6] }),
  sparks: preset({ count: 16, spread: 0.4, speed: 6, rise: 4, gravity: 14, size: 0.14, life: 0.55, colors: [0xffd766, 0xff8a3c, 0xffffff] }),
  confetti: preset({ count: 70, spread: 1.6, speed: 4.5, rise: 8, gravity: 9, size: 0.22, life: 1.8, colors: [0xe8622c, 0xf2b441, 0x7ee08a, 0x8fc7ff, 0xffffff] }),
  sparkle: preset({ count: 28, spread: 1.2, speed: 2, rise: 4, gravity: 3, size: 0.18, life: 1.2, colors: [0xc58cff, 0xffffff, 0xffe9a0] }),
});

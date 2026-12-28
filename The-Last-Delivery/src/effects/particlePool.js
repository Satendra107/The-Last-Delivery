// A fixed-size pool of short-lived particles. Pure data: rendering/effects.js draws it.
export function createParticlePool(capacity, random = Math.random) {
  const items = Array.from({ length: capacity }, () => ({ life: 0 }));
  let cursor = 0;
  let alive = 0;
  const vary = (amount) => (random() * 2 - 1) * amount;

  return {
    items,
    get alive() {
      return alive;
    },

    /** The oldest particle is reused when the pool is full, so it can never grow. */
    emit({ x, y, z, count = 1, spread = 0, speed = 0, rise = 0, gravity = 0, size = 0.2, life = 1, colors }) {
      for (let i = 0; i < count; i += 1) {
        const p = items[cursor];
        cursor = (cursor + 1) % capacity;
        if (p.life <= 0) alive += 1;
        Object.assign(p, {
          x: x + vary(spread),
          y,
          z: z + vary(spread),
          vx: vary(speed),
          vy: rise * (0.5 + random()),
          vz: vary(speed),
          gravity,
          size: size * (0.7 + random() * 0.6),
          life: life * (0.7 + random() * 0.6),
          age: 0,
          spin: random() * 6,
          color: colors[Math.floor(random() * colors.length) % colors.length],
          changed: true,
        });
      }
    },

    step(dt) {
      for (const p of items) {
        if (p.life <= 0) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.life = 0;
          alive -= 1;
          continue;
        }
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.05, p.y + p.vy * dt);
        p.z += p.vz * dt;
      }
    },
  };
}

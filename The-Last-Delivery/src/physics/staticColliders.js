// Builds colliders from plain layout data. Nothing here reads a mesh.
import { quaternionFromYaw } from '../core/heading.js';

export function createGroundCollider({ RAPIER, world }, halfSize) {
  const thickness = 1;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(halfSize + 10, thickness, halfSize + 10).setTranslation(
      0,
      -thickness, // top face at y = 0
      0,
    ),
  );
}

export function createStaticColliders({ RAPIER, world }, solids) {
  for (const solid of solids) {
    const shape =
      solid.shape === 'cylinder'
        ? RAPIER.ColliderDesc.cylinder(solid.height / 2, solid.radius)
        : RAPIER.ColliderDesc.cuboid(solid.width / 2, solid.height / 2, solid.depth / 2);

    world.createCollider(
      shape
        .setTranslation(solid.x, solid.height / 2, solid.z)
        .setRotation(quaternionFromYaw(solid.yaw))
        .setFriction(0.2)
        .setRestitution(0.1),
    );
  }
}

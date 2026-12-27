// The van's physical presence: a dynamic rounded box that can only rotate about the vertical axis.
import { quaternionFromYaw } from '../core/heading.js';

export function createVehicleBody({ RAPIER, world }, config, spawn) {
  const { width, height, length } = config.size;
  const radius = config.collider.cornerRadius;
  const start = { x: spawn.x, y: height / 2 + 0.02, z: spawn.z };

  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(start.x, start.y, start.z)
      .setRotation(quaternionFromYaw(spawn.yaw))
      .enabledRotations(false, true, false) // the van cannot tip over on flat terrain
      .setCcdEnabled(true) // no tunnelling through thin walls
      .setCanSleep(false),
  );

  world.createCollider(
    RAPIER.ColliderDesc.roundCuboid(
      width / 2 - radius,
      height / 2 - radius,
      length / 2 - radius,
      radius,
    )
      .setMass(config.mass)
      .setFriction(config.collider.friction)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
      .setRestitution(config.collider.restitution),
    body,
  );

  return {
    getPose() {
      const { x, y, z } = body.translation();
      const q = body.rotation();
      return { position: { x, y, z }, rotation: { x: q.x, y: q.y, z: q.z, w: q.w } };
    },

    getMotion() {
      const { x, y, z } = body.linvel();
      return { linearVelocity: { x, y, z }, yawRate: body.angvel().y };
    },

    setMotion(linearVelocity, yawRate) {
      body.setLinvel(linearVelocity, true);
      body.setAngvel({ x: 0, y: yawRate, z: 0 }, true);
    },

    place({ x, z, yaw }) {
      body.setTranslation({ x, y: start.y, z }, true);
      body.setRotation(quaternionFromYaw(yaw), true);
      this.setMotion({ x: 0, y: 0, z: 0 }, 0);
    },

    reset() {
      this.place(spawn);
    },
  };
}

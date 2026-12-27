// Composition root: creates each subsystem and wires them together. No game rules live here.
import * as THREE from 'three';
import { CAMERA } from './config/camera.js';
import { SIMULATION } from './config/simulation.js';
import { VAN } from './config/vehicle.js';
import { createFixedStepper } from './core/fixedStep.js';
import { createDeliveryFeature } from './deliveryFeature.js';
import { createExplorationFeature } from './explorationFeature.js';
import { createSettlementFeature } from './settlementFeature.js';
import { SETTLEMENTS } from './config/settlements.js';
import { GameLoop } from './core/gameLoop.js';
import { interpolatePose } from './core/pose.js';
import { ALL_BOUND_CODES, KEY_BINDINGS, readDriveCommand } from './input/controls.js';
import { KeyboardInput } from './input/keyboard.js';
import { createWheelInput } from './input/wheel.js';
import { createPhysics } from './physics/physicsWorld.js';
import { createGroundCollider, createStaticColliders } from './physics/staticColliders.js';
import { createVehicleBody } from './physics/vehicleBody.js';
import { VehicleController } from './vehicle/vehicleController.js';
import { IsoCamera } from './camera/isoCamera.js';
import { buildEnvironment } from './rendering/environment.js';
import { createLights } from './rendering/lights.js';
import { createAtmosphere } from './rendering/atmosphere.js';
import { createRenderer, resizeRenderer } from './rendering/renderer.js';
import { createVanSilhouette } from './rendering/vanSilhouette.js';
import { createVanModel } from './rendering/vanModel.js';
import { createHud } from './ui/hud.js';
import { createPerfReadout } from './ui/perfReadout.js';
import { WORLD } from './world/layout.js';

// Command used while a menu is open.
const PARKED = Object.freeze({ forward: false, backward: false, steer: 0, handbrake: true });

export async function createGame({ container, showStatus }) {
  // Simulation
  const physics = await createPhysics({
    gravity: SIMULATION.gravity,
    timestep: SIMULATION.fixedTimeStep,
  });
  createGroundCollider(physics, WORLD.halfSize);
  createStaticColliders(physics, WORLD.solids);
  const vehicleBody = createVehicleBody(physics, VAN, WORLD.spawn);
  const vehicle = new VehicleController(vehicleBody, VAN);

  // Presentation
  const renderer = createRenderer(container);
  const scene = new THREE.Scene();
  createAtmosphere(scene, CAMERA.distance);
  const lights = createLights(scene);
  const environment = buildEnvironment(WORLD);
  scene.add(environment.object);
  const van = createVanModel(VAN);
  van.object.add(createVanSilhouette(van.object, VAN.size));
  scene.add(van.object);
  const isoCamera = new IsoCamera(CAMERA, WORLD.spawn);

  // Input
  const keyboard = new KeyboardInput({ codes: ALL_BOUND_CODES });
  const wheel = createWheelInput(renderer.domElement);
  const hud = createHud(document);
  const perf = createPerfReadout(document.body, renderer);

  const deliveries = createDeliveryFeature({ scene, world: WORLD, keyboard, vehicleConfig: VAN });
  const { system, ui } = deliveries;
  deliveries.attach(
    createExplorationFeature({ scene, world: WORLD, physics, system, ui }),
    createSettlementFeature({ scene, world: WORLD, system, ui, settlements: SETTLEMENTS }),
  );
  // Resume an unfinished job where the van was left, so reloading is not a shortcut home.
  const saved = deliveries.savedPose();
  if (saved) {
    vehicleBody.place(saved);
    isoCamera.snapTo(saved);
  }
  // A hidden tab saved moments before it was hidden; saving again could overwrite a newer tab.
  window.addEventListener('pagehide', () => {
    if (!document.hidden) deliveries.save();
  });

  // The two latest physics poses, blended at render time for smooth motion on any refresh rate.
  let previousPose = vehicleBody.getPose();
  let currentPose = previousPose;

  function reset() {
    deliveries.onReset();
    vehicleBody.reset();
    vehicle.reset();
    previousPose = currentPose = vehicleBody.getPose();
    isoCamera.snapTo(currentPose.position);
  }

  function update(dt) {
    if (keyboard.consumePress(KEY_BINDINGS.reset)) reset();
    const command = deliveries.blocksDriving ? PARKED : readDriveCommand(keyboard);
    vehicle.setConfig(deliveries.handling(currentPose.position));
    vehicle.update(command, dt);
    const before = vehicleBody.getMotion().linearVelocity;
    physics.step();
    previousPose = currentPose;
    currentPose = vehicleBody.getPose();
    deliveries.step(dt, currentPose, before, vehicleBody.getMotion().linearVelocity);
    if (currentPose.position.y < -10) reset();
  }

  function render(alpha, frameDt) {
    const pose = interpolatePose(previousPose, currentPose, alpha);
    van.object.position.set(pose.position.x, pose.position.y, pose.position.z);
    van.object.rotation.y = pose.yaw;
    van.update(vehicle.telemetry, frameDt);

    const keyDirection =
      Number(keyboard.isDown(KEY_BINDINGS.zoomOut)) - Number(keyboard.isDown(KEY_BINDINGS.zoomIn));
    isoCamera.zoomBy(wheel.consume() + keyDirection * CAMERA.zoom.keyNotchesPerSecond * frameDt);
    isoCamera.update(pose.position, vehicleBody.getMotion().linearVelocity, frameDt);
    lights.follow(isoCamera.focus.x, isoCamera.focus.z);
    environment.update(frameDt);

    const { x, z } = vehicleBody.getMotion().linearVelocity;
    hud.setSpeed(Math.hypot(x, z));
    deliveries.render(frameDt, pose, isoCamera.camera);

    if (keyboard.consumePress(KEY_BINDINGS.stats)) perf.toggle();
    renderer.render(scene, isoCamera.camera);
    perf.frame();
  }

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    resizeRenderer(renderer, width, height);
    isoCamera.resize(width, height);
  }
  window.addEventListener('resize', resize);
  resize();

  const loop = new GameLoop({
    stepper: createFixedStepper({
      stepSize: SIMULATION.fixedTimeStep,
      maxSubSteps: SIMULATION.maxSubSteps,
    }),
    update,
    render,
    onPauseChange: (paused) => showStatus(paused ? 'Paused — click the game to resume' : ''),
  });

  return { start: () => loop.start() };
}

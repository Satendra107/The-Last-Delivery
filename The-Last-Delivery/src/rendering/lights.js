import * as THREE from 'three';
import { ATMOSPHERE } from '../config/atmosphere.js';

const SUN_OFFSET = ATMOSPHERE.sun.offset;
// The shadow map is fitted to what is on screen: sharper when zoomed in, complete when zoomed out.
const EXTENT = { min: 40, max: 90, step: 10, margin: 8 };
const SHADOW_MAP_SIZE = 2048;

export function createLights(scene) {
  const { hemisphere, sun: daylight } = ATMOSPHERE;
  scene.add(new THREE.HemisphereLight(hemisphere.sky, hemisphere.ground, hemisphere.intensity));

  const sun = new THREE.DirectionalLight(daylight.color, daylight.intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { near: 1, far: 200 });
  scene.add(sun, sun.target);

  let extent = 0;
  let texel = 0;
  function fit(radius) {
    const stepped = Math.ceil((radius + EXTENT.margin) / EXTENT.step) * EXTENT.step;
    const next = Math.min(EXTENT.max, Math.max(EXTENT.min, stepped));
    if (next === extent) return;
    extent = next;
    texel = (extent * 2) / SHADOW_MAP_SIZE;
    Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent });
    sun.shadow.camera.updateProjectionMatrix();
  }

  // Axes of the shadow map's plane, used to move it in whole texels.
  const direction = new THREE.Vector3(SUN_OFFSET.x, SUN_OFFSET.y, SUN_OFFSET.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
  const up = new THREE.Vector3().copy(direction).cross(right);
  const point = new THREE.Vector3();
  const snapped = new THREE.Vector3();

  function follow(x, z, radius = 60) {
    fit(radius);
    point.set(x, 0, z);
    // Snapping stops shadow edges from shimmering as the view scrolls.
    snapped
      .copy(right)
      .multiplyScalar(Math.round(point.dot(right) / texel) * texel)
      .addScaledVector(up, Math.round(point.dot(up) / texel) * texel)
      .addScaledVector(direction, point.dot(direction));
    sun.target.position.copy(snapped);
    sun.position.set(snapped.x + SUN_OFFSET.x, snapped.y + SUN_OFFSET.y, snapped.z + SUN_OFFSET.z);
  }
  follow(0, 0);

  return { follow };
}

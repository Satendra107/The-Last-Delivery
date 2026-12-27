import * as THREE from 'three';
import { ATMOSPHERE } from '../config/atmosphere.js';

/** Hazy sky and distance fog. Obstacles near the van stay completely clear. */
export function createAtmosphere(scene, cameraDistance) {
  const { sky, fogStart, fogEnd } = ATMOSPHERE;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, cameraDistance + fogStart, cameraDistance + fogEnd);
}

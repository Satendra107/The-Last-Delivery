// Shared helpers for flat-shaded placeholder geometry.
import * as THREE from 'three';

const materials = new Map();

export function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
  return materials.get(color);
}

export function mesh(geometry, color) {
  const result = new THREE.Mesh(geometry, material(color));
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

export function box(width, height, depth, color, x = 0, y = 0, z = 0) {
  const result = mesh(new THREE.BoxGeometry(width, height, depth), color);
  result.position.set(x, y, z);
  return result;
}

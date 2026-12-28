// Hands the pure geometry from assets/ to Three.js.
import * as THREE from 'three';

function toGeometry({ positions, normals, colors }) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

/** One draw call for a whole merged block of the city. */
export function createStaticMesh(data, material, { castShadow }) {
  const mesh = new THREE.Mesh(toGeometry(data), material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false; // never moves
  return mesh;
}

/** One draw call for every copy of a prototype. */
export function createInstancedMesh({ prototype, items, castShadow }, material) {
  const mesh = new THREE.InstancedMesh(toGeometry(prototype), material, items.length);
  const dummy = new THREE.Object3D();
  items.forEach((item, i) => {
    dummy.position.set(item.x, 0, item.z);
    dummy.rotation.y = item.yaw;
    dummy.scale.setScalar(item.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.matrixAutoUpdate = false; // instances move by their own matrices
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

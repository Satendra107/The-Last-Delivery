// Shows an outline of the van when something stands between it and the camera.
import * as THREE from 'three';

/**
 * Drawn after the city but before the van, and only where it is *behind* what is already there.
 * That order stops the van's own panels from triggering it.
 */
export function createVanSilhouette(van, size) {
  van.traverse((child) => {
    if (child.isMesh) child.renderOrder = 2;
  });

  const material = new THREE.MeshBasicMaterial({
    color: 0xf0a868,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
    fog: false,
  });
  // Slightly inside the body and clear of the road, so it never shows on open ground.
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(size.width * 0.85, size.height * 0.6, size.length * 0.85),
    material,
  );
  proxy.position.y = 0.2;
  proxy.renderOrder = 1;
  return proxy;
}

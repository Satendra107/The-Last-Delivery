import * as THREE from 'three';

export function createRenderer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  // PCFShadowMap is soft in current releases; PCFSoftShadowMap is deprecated.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  // Without this a lost context (driver reset, sleeping laptop) never comes back.
  renderer.domElement.addEventListener('webglcontextlost', (event) => event.preventDefault());
  // A context menu swallows key releases, which would leave the van driving by itself.
  renderer.domElement.addEventListener('contextmenu', (event) => event.preventDefault());
  return renderer;
}

export function resizeRenderer(renderer, width, height, scale = 1) {
  // Re-read the ratio every time: it changes when a window moves between monitors.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * scale);
  renderer.setSize(width, height);
}

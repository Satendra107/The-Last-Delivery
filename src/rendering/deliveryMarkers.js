// World markers: a ground ring and floating beacon per place, plus salvage caches.
import * as THREE from 'three';

const COLOURS = { board: 0x8fc7ff, pickup: 0xf2b441, deliver: 0x7ee08a };

export function createDeliveryMarkers(scene, caches) {
  const flat = (color, opacity) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false });

  const markers = {};
  for (const [kind, color] of Object.entries(COLOURS)) {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32), flat(color, 0.9));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;
    // Drawn over everything, so buildings can't hide where you are going.
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1),
      new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, fog: false }),
    );
    beacon.renderOrder = 3;
    group.add(ring, beacon);
    group.visible = false;
    scene.add(group);
    markers[kind] = { group, ring, beacon };
  }

  const crate = new THREE.BoxGeometry(0.9, 0.9, 0.9);
  const gold = new THREE.MeshBasicMaterial({ color: 0xffd766, fog: false });
  const crates = caches.map(({ id, x, z }) => {
    const mesh = new THREE.Mesh(crate, gold);
    mesh.position.set(x, 0.8, z);
    scene.add(mesh);
    return { id, mesh };
  });

  let time = 0;
  const projected = new THREE.Vector3();

  return {
    /** A place's beacon in normalised screen coordinates, as the camera sees it now. */
    project({ x, z }, camera) {
      camera.updateMatrixWorld(); // the camera has moved since the last draw
      projected.set(x, 6, z).project(camera);
      return { x: projected.x, y: projected.y };
    },

    /** `place` is { x, z, radius } or null to hide that marker. */
    set(kind, place) {
      const { group, ring } = markers[kind];
      group.visible = Boolean(place);
      if (!place) return;
      group.position.set(place.x, 0, place.z);
      ring.scale.setScalar(place.radius);
    },

    hideCollected(ids) {
      for (const { id, mesh } of crates) mesh.visible = !ids.includes(id);
    },

    update(dt) {
      time += dt;
      for (const { beacon } of Object.values(markers)) {
        beacon.position.y = 6 + Math.sin(time * 2.5) * 0.4;
        beacon.rotation.y = time;
      }
      for (const { mesh } of crates) mesh.rotation.y = time * 1.5;
    },
  };
}

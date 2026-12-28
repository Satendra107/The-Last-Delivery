// Visuals for discoveries, barricades, hazards and events. No rules here.
import * as THREE from 'three';

const DISCOVERY = { cache: 0xc58cff, vehicle: 0x6fe3e3, viewpoint: 0xffffff, site: 0xbfe39a };
const SURFACE = { flood: 0x3f7fa8, damaged: 0x2e2a26, debris: 0x6b5a48, pothole: 0x14110f };
const SHOW_WITHIN = { cache: 16, vehicle: 30, viewpoint: 30, site: 30 };

export function createExplorationMarkers(scene, { discoveries, shortcuts, hazards }) {
  const solid = (color) => new THREE.MeshBasicMaterial({ color });
  const flat = (color, opacity) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };

  // Hazards: a patch on the road with traffic cones at its corners.
  const cones = [];
  const lumps = [];
  const surfaces = new Map(); // one material per hazard type
  for (const h of hazards) {
    const pothole = h.type === 'pothole';
    const geometry = pothole ? new THREE.CircleGeometry(h.width / 2, 12) : new THREE.PlaneGeometry(h.width, h.depth);
    geometry.rotateX(-Math.PI / 2);
    if (!surfaces.has(h.type)) surfaces.set(h.type, flat(SURFACE[h.type], h.type === 'flood' ? 0.65 : 0.8));
    add(geometry, surfaces.get(h.type), h.x, 0.07, h.z);
    const corners = pothole ? [[1, 0]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [sx, sz] of corners) {
      cones.push({ x: h.x + (sx * h.width) / 2, y: 0.4, z: h.z + (sz * h.depth) / 2, yaw: 0 });
    }
    if (h.type === 'debris') {
      for (let i = 0; i < 14; i += 1) {
        // Fixed scatter pattern, so the pile looks the same on every run.
        lumps.push({
          x: h.x + (((i * 7) % 13) / 13 - 0.5) * h.width,
          y: 0.1,
          z: h.z + (((i * 5) % 11) / 11 - 0.5) * h.depth,
          yaw: i * 1.7,
        });
      }
    }
  }

  const dummy = new THREE.Object3D();
  const instances = (geometry, material, placements) => {
    const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
    placements.forEach(({ x, y, z, yaw }, i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.y = yaw;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    scene.add(mesh);
  };
  instances(new THREE.ConeGeometry(0.3, 0.8, 8), solid(0xf28c28), cones);
  instances(new THREE.BoxGeometry(0.6, 0.18, 0.4), solid(SURFACE.debris), lumps);

  const gem = new THREE.OctahedronGeometry(0.6);
  const gemColours = new Map(Object.entries(DISCOVERY).map(([kind, color]) => [kind, solid(color)]));
  const finds = discoveries.map((d) => ({
    d,
    mesh: add(gem, gemColours.get(d.kind), d.x, d.kind === 'cache' ? 0.8 : 3.2, d.z),
  }));

  const stripe = solid(0xd9482f);
  const gates = new Map(
    shortcuts.map((s) => [s.id, add(new THREE.BoxGeometry(s.width, 1.2, s.depth), stripe, s.x, 0.6, s.z)]),
  );

  const event = add(new THREE.BoxGeometry(1.2, 1.2, 1.2), solid(0xff6fb5), 0, 1, 0);
  event.visible = false;

  let time = 0;
  return {
    removeGate(id) {
      scene.remove(gates.get(id));
    },

    update(dt, van, found, eventSpot) {
      time += dt;
      for (const { d, mesh } of finds) {
        mesh.visible = !found.includes(d.id) && Math.hypot(d.x - van.x, d.z - van.z) < SHOW_WITHIN[d.kind];
        mesh.rotation.y = time;
      }
      event.visible = Boolean(eventSpot);
      if (eventSpot) {
        event.position.set(eventSpot.x, 1 + Math.sin(time * 3) * 0.3, eventSpot.z);
        event.rotation.y = time * 2;
      }
    },
  };
}

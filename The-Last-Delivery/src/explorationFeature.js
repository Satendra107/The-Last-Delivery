// Discoveries, shortcuts, hazards and timed events. Shares the delivery feature's save and messages.
import { DISCOVERIES, SHORTCUTS } from './config/discoveries.js';
import { EVENTS } from './config/events.js';
import { HAZARD_TYPES, HAZARDS } from './config/hazards.js';
import { MAX_INTERACTION_SPEED } from './delivery/deliverySystem.js';
import { fitted } from './economy/economy.js';
import { createEventState, stepEvents } from './events/worldEvents.js';
import { createExplorationMarkers } from './rendering/explorationMarkers.js';
import { hazardAt, joltDamage, warningAhead, wearDamage } from './world/hazards.js';
import { touchesSolid } from './world/placement.js';

const GATE_REACH = 5;
const GATE_HEIGHT = 1.2;
const VERBS = { vehicle: 'search', viewpoint: 'take in', site: 'explore' };

const gateSolid = (s) => ({ shape: 'box', kind: 'barricade', x: s.x, z: s.z, yaw: 0, width: s.width, depth: s.depth, height: GATE_HEIGHT });

const describe = ({ reward, fuel, repair }) =>
  [reward && `$${reward}`, fuel && `${fuel} L fuel`, repair && `${repair}% repairs`].filter(Boolean).join(', ');

export function createExplorationFeature({ scene, world, physics, system, ui, feedback = () => {} }) {
  const markers = createExplorationMarkers(scene, { discoveries: DISCOVERIES, shortcuts: SHORTCUTS, hazards: HAZARDS });
  const obstacles = world.solids.filter((s) => s.onRoad);
  const found = (id) => system.profile.discovered.includes(id);
  const closed = new Map(); // shortcut id -> { solid, collider }
  let onGatesChanged = () => {};
  let inside = null;
  let warning = '';

  const { RAPIER, world: physicsWorld } = physics;
  for (const s of SHORTCUTS) {
    if (found(s.id)) {
      markers.removeGate(s.id);
      continue;
    }
    const collider = physicsWorld.createCollider(
      RAPIER.ColliderDesc.cuboid(s.width / 2, GATE_HEIGHT / 2, s.depth / 2).setTranslation(s.x, GATE_HEIGHT / 2, s.z),
    );
    closed.set(s.id, { solid: gateSolid(s), collider });
  }
  system.events ??= createEventState();

  function openClearedGates() {
    for (const [id, gate] of closed) {
      if (!found(id)) continue;
      physicsWorld.removeCollider(gate.collider, true);
      markers.removeGate(id);
      closed.delete(id);
      onGatesChanged();
    }
  }

  const gateNear = (van) =>
    SHORTCUTS.find((s) => closed.has(s.id) && touchesSolid(van.x, van.z, GATE_REACH, gateSolid(s)));
  const spotNear = (van) =>
    DISCOVERIES.find((d) => d.kind !== 'cache' && !found(d.id) && Math.hypot(van.x - d.x, van.z - d.z) <= d.radius);
  const eventSpot = () => system.events.active && EVENTS.spots.find((s) => s.id === system.events.active.spot);
  const eventType = () => EVENTS.types.find((t) => t.id === system.events.active.type);

  function claim(discovery) {
    const result = system.discover(discovery);
    if (!result.ok) return;
    const story = discovery.story ? ` ${discovery.story}` : '';
    ui.toast(`${discovery.name}: ${describe(discovery)}.${story}`, 6);
    feedback('discovery', { amount: discovery.reward });
  }

  return {
    set onGatesChanged(callback) {
      onGatesChanged = callback;
    },

    /** Barricades still standing, so route guidance can go around them. */
    get closedSolids() {
      return [...closed.values()].map((gate) => gate.solid);
    },

    /** Ground conditions from hazards at a position. */
    conditionsAt(x, z) {
      const zone = hazardAt(HAZARDS, x, z);
      const type = zone && HAZARD_TYPES[zone.type];
      return { roughness: type?.rough ?? 0, wading: Boolean(type?.wading) };
    },

    /** Once per fixed step. */
    step(dt, van, velocity) {
      // Hazards
      const zone = hazardAt(HAZARDS, van.x, van.z);
      const protection =
        fitted(system.profile, 'armor').damage * (0.4 + 0.6 * fitted(system.profile, 'suspension').rough);
      if (zone && zone !== inside) {
        const hit = joltDamage(zone, van.speed);
        if (hit) {
          system.damage(hit * protection);
          ui.toast('Thud! Slow down for potholes.', 2);
          feedback('thud', { strength: 0.6 });
        }
      }
      inside = zone;
      system.damage(wearDamage(zone, van.speed, dt) * protection);
      const ahead = warningAhead(HAZARDS, [...obstacles, ...this.closedSolids], van, velocity);
      if (ahead && !warning) feedback('warning');
      warning = ahead;

      // Hidden caches are picked up by driving over them
      for (const d of DISCOVERIES) {
        if (d.kind === 'cache' && !found(d.id) && Math.hypot(van.x - d.x, van.z - d.z) <= d.radius) claim(d);
      }
      openClearedGates();

      // Timed events
      const result = stepEvents(system.events, dt, van, Math.random);
      system.events = result.state;
      if (result.spawned) {
        ui.toast(`Event: ${eventType().label} reported. Look for the pink crate.`, 6);
        feedback('event');
      }
      if (result.expired) {
        ui.toast('The supplies are gone.');
        feedback('expired');
      }
      if (result.spawned || result.expired) {
        system.sync();
        system.persist();
      }

      const spot = eventSpot();
      if (spot && Math.hypot(van.x - spot.x, van.z - spot.z) <= EVENTS.radius) {
        const type = eventType();
        if (system.claimEvent(type).ok) {
          ui.toast(`${type.label} collected: ${describe(type)}.`);
          feedback('reward', { amount: type.reward });
        }
      }
    },

    prompt(van) {
      const stopped = van.speed <= MAX_INTERACTION_SPEED;
      const gate = gateNear(van);
      if (gate) return stopped ? `Press E to clear the ${gate.name.toLowerCase()}` : 'Stop to clear the barricade';
      const spot = spotNear(van);
      if (!spot) return '';
      return stopped ? `Press E to ${VERBS[spot.kind]}: ${spot.name}` : `Stop to ${VERBS[spot.kind]}: ${spot.name}`;
    },

    interact(van) {
      if (van.speed > MAX_INTERACTION_SPEED) return;
      const gate = gateNear(van);
      if (gate) {
        if (system.discover({ id: gate.id }).ok) {
          ui.toast(`${gate.name} cleared. Shortcut open.`);
          feedback('discovery', { sound: 'gate' });
        }
        openClearedGates();
        return;
      }
      const spot = spotNear(van);
      if (spot) claim(spot);
    },

    render(dt, van) {
      const spot = eventSpot();
      markers.update(dt, van, system.profile.discovered, spot);
      const total = DISCOVERIES.length + SHORTCUTS.length;
      const count = [...DISCOVERIES, ...SHORTCUTS].filter((d) => found(d.id)).length;
      ui.setExploration(
        `Discoveries ${count} / ${total}`,
        spot
          ? `${eventType().label}: ${Math.round(Math.hypot(spot.x - van.x, spot.z - van.z))} m, ${Math.ceil(system.events.active.remaining)} s`
          : '',
      );
      ui.setWarning(warning);
    },
  };
}

// Connects the delivery and economy rules to the van, the keys, the screen and the world markers.
import { CARGO_TYPES, CONTRACTS, SETTLEMENT_CONTRACTS } from './config/contracts.js';
import { SETTLEMENTS } from './config/settlements.js';
import { CACHE_RADIUS, CACHES } from './config/exploration.js';
import { ECONOMY, UPGRADES } from './config/upgrades.js';
import { yawFromQuaternion } from './core/heading.js';
import { createSaveStore } from './delivery/saveStore.js';
import { DeliverySystem } from './delivery/deliverySystem.js';
import { createRouter } from './delivery/route.js';
import {
  buyUpgrade,
  cargoCapacity,
  fitted,
  fuelQuote,
  refuel,
  repair,
  repairQuote,
  tankSize,
} from './economy/economy.js';
import { KEY_BINDINGS } from './input/controls.js';
import { createDeliveryMarkers } from './rendering/deliveryMarkers.js';
import { createDeliveryUi } from './ui/deliveryUi.js';
import { placeEdgeMarker } from './ui/edgeMarker.js';
import { tunedConfig } from './vehicle/tunedConfig.js';
import { touchesSolid } from './world/placement.js';
import { JOB_BOARD_ID, LOCATIONS } from './world/locations.js';
import { createSurface } from './world/surface.js';

const CHECKPOINT_SECONDS = 1;
const HARD_IMPACT = 5; // m/s of velocity change that forfeits the careful-driving bonus
const DAMAGE_COOLDOWN = 0.5; // one crash can span several physics steps
const PICKS = ['pick1', 'pick2', 'pick3', 'pick4', 'pick5', 'pick6', 'pick7', 'pick8'];
const ALL_CONTRACTS = [...CONTRACTS, ...SETTLEMENT_CONTRACTS];

const money = (value) => `$${value.toLocaleString('en')}`;
const cargoLine = (c) => `${CARGO_TYPES[c.cargoType].label} · ${c.cargoWeight} kg`;
const bonusRule = (c) => {
  if (!c.bonusReward) return 'No bonus';
  const condition = c.timeLimit === null ? 'no hard crashes' : `within ${c.timeLimit} s of loading`;
  return `Bonus ${money(c.bonusReward)}: ${condition}`;
};

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked by privacy settings
  }
}

export function createDeliveryFeature({ scene, world, keyboard, vehicleConfig, feedback = () => {} }) {
  const system = new DeliverySystem({
    contracts: ALL_CONTRACTS,
    settlements: SETTLEMENTS,
    locations: LOCATIONS,
    store: createSaveStore(browserStorage()),
    jobBoardId: JOB_BOARD_ID,
  });
  let router = createRouter(world);
  let extras = null; // exploration: hazards, discoveries and events
  let town = null; // settlement progress and its community board
  const roughnessAt = createSurface(world);
  const markers = createDeliveryMarkers(scene, CACHES);
  const ui = createDeliveryUi(document, {
    onAccept: (id) => accept(id),
    onCancel: () => cancel(),
    onClose: () => ui.hideBoard(),
    onPurchase: (offer) => purchase(offer),
    onTab: () => openBoard(),
  });

  let van = { x: world.spawn.x, z: world.spawn.z, yaw: world.spawn.yaw, speed: 0 };
  let sinceCheckpoint = 0;
  let confirmCancel = 0;
  let routeTimer = 0;
  let routeDistance = null;
  let damageCooldown = 0;
  let handlingKey = '';
  let handlingConfig = vehicleConfig;
  let warnedLowFuel = false;
  let warnedEmpty = false;
  let ground = { roughness: 0, wading: false };

  const nameOf = (id) => LOCATIONS[id].name;

  function jobRows() {
    const capacity = cargoCapacity(system.profile);
    return ALL_CONTRACTS.map((c) => ({
      id: c.id,
      title: c.title,
      status: system.statusOf(c.id),
      cargo: cargoLine(c),
      way: `${nameOf(c.origin)} → ${nameOf(c.destination)}`,
      bonus: bonusRule(c),
      reward: money(c.reward),
      locked: !system.isUnlocked(c)
        ? `Needs Old Town stage ${c.requires.level}`
        : c.cargoWeight > capacity ? `Needs ${c.cargoWeight} kg capacity` : '',
    }));
  }

  function upgradeRows() {
    const { profile } = system;
    return UPGRADES.map((upgrade) => {
      const level = profile.upgrades[upgrade.id];
      const current = upgrade.levels[level];
      const next = upgrade.levels[level + 1];
      const lines = [`Now: ${upgrade.stat(current)}`];
      if (next) lines.push(`Next: ${upgrade.stat(next)}`, next.text);
      else lines.push(current.text);
      return {
        name: upgrade.name,
        level,
        max: upgrade.levels.length - 1,
        lines,
        offer: next && {
          id: `upgrade:${upgrade.id}`,
          upgrade: upgrade.id,
          level: level + 1,
          label: 'Buy',
          price: money(next.cost),
          blocked: next.cost > profile.money ? 'Not enough money' : '',
        },
      };
    });
  }

  function serviceRows() {
    const { profile } = system;
    const row = (id, name, line, quote, fullText, label) => ({
      name,
      lines: [line],
      offer: {
        id,
        label,
        price: money(quote.cost),
        blocked: quote.needed < 0.5 ? fullText : quote.cost <= 0 ? 'Not enough money' : '',
      },
    });
    const fuel = fuelQuote(profile);
    const fix = repairQuote(profile);
    return [
      row(
        'refuel',
        'Fuel',
        `${profile.fuel.toFixed(0)} of ${tankSize(profile)} L · $${ECONOMY.fuelPrice} per litre`,
        fuel,
        'Tank is full',
        fuel.litres < fuel.needed - 0.05 ? `Buy ${fuel.litres.toFixed(0)} L` : 'Fill up',
      ),
      row(
        'repair',
        'Repairs',
        `Condition ${profile.condition.toFixed(0)}% · $${ECONOMY.repairPrice} per point`,
        fix,
        'No damage',
        fix.points < fix.needed - 0.5 ? 'Partial repair' : 'Repair',
      ),
    ];
  }

  function openBoard() {
    system.sync();
    system.fold();
    ui.showBoard({
      money: money(system.money),
      busy: Boolean(system.current),
      jobs: jobRows(),
      upgrades: upgradeRows(),
      services: serviceRows(),
    });
  }

  function purchase(offer) {
    const action =
      offer.id === 'refuel' ? refuel
      : offer.id === 'repair' ? repair
      : (profile) => buyUpgrade(profile, offer.upgrade, offer.level);
    const result = system.transact(action, van);
    ui.toast(result.ok ? `Paid ${money(result.cost)}.` : result.reason, 3);
    const sound = offer.id === 'refuel' || offer.id === 'repair' ? offer.id : 'upgrade';
    feedback(result.ok ? 'purchase' : 'deny', { amount: result.cost, sound: result.ok ? sound : undefined });
    openBoard();
  }

  function accept(id) {
    const result = system.accept(id, van);
    if (!result.ok) {
      feedback('deny');
      return ui.toast(result.reason);
    }
    feedback('accept');
    ui.hideBoard();
    ui.toast(`Accepted: ${result.contract.title}. Collect at ${nameOf(result.contract.origin)}.`);
    routeTimer = 0;
  }

  /** Cancelling takes two presses, so a stray key can't throw a job away. */
  function cancel() {
    if (!system.current) return;
    if (confirmCancel <= 0) {
      confirmCancel = 3;
      ui.toast('Press Cancel (or X) again to drop this contract.', 3);
      return;
    }
    confirmCancel = 0;
    const result = system.cancel();
    if (result.ok) {
      ui.toast(`Cancelled: ${result.contract.title}. It is back on the board.`);
      feedback('cancel');
    }
    routeTimer = 0;
    if (ui.boardOpen) openBoard();
  }

  function interact() {
    const action = system.interactionAt(van);
    if (!action) return town?.interact() || extras?.interact(van);
    if (action.type === 'board') {
      feedback('open');
      return openBoard();
    }
    const result = action.type === 'pickup' ? system.pickup(van) : system.deliver(van);
    if (!result.ok) return ui.toast(result.reason);
    routeTimer = 0;
    if (action.type === 'pickup') {
      feedback('load');
      ui.toast(`Loaded ${cargoLine(result.contract)}. Deliver to ${nameOf(result.contract.destination)}.`);
    } else {
      const extra = result.bonus ? ` (includes ${money(result.bonus)} bonus)` : '';
      const more = result.reposted ? ' New runs are on the job board.' : '';
      const standing = result.reputation.map((r) => ` +${r.gain} ${r.name} reputation.`).join('');
      feedback('delivery', { amount: result.pay });
      const restored = town?.announce() ?? '';
      ui.toast(`Delivery complete! You earned ${money(result.pay)}${extra}.${standing}${more} ${restored}`.trim(), restored ? 9 : 6);
    }
  }

  function readKeys() {
    const pressed = (name) => keyboard.consumePress(KEY_BINDINGS[name]);
    const close = pressed('close');
    const use = pressed('interact');
    if (pressed('cancelJob')) cancel();
    PICKS.forEach((name, i) => {
      if (pressed(name) && ui.boardOpen && ui.tab === 'jobs' && ALL_CONTRACTS[i]) accept(ALL_CONTRACTS[i].id);
    });
    if (town?.open) {
      if (close || use) {
        town.close();
        feedback('close');
      }
    } else if (ui.boardOpen) {
      if (close || use) {
        ui.hideBoard();
        feedback('close');
      }
    } else if (use) {
      interact();
    }
  }

  function promptText() {
    if (ui.boardOpen || town?.open) return '';
    const action = system.interactionAt(van);
    if (!action) return town?.prompt() || (extras?.prompt(van) ?? '');
    const verb = { pickup: 'load cargo', deliver: 'deliver cargo', board: 'open the garage' }[action.type];
    return action.stopped || action.type === 'board' ? `Press E to ${verb}` : `Stop to ${verb}`;
  }

  function jobView() {
    const contract = system.contract;
    if (!contract) return null;
    const loaded = system.current.status === 'active';
    const state = system.bonusState();
    let bonus = bonusRule(contract);
    if (loaded && state.timed) {
      bonus = state.earned
        ? `Bonus ${money(contract.bonusReward)}: ${Math.ceil(state.remaining)} s left`
        : 'Bonus missed: out of time';
    } else if (loaded && !state.earned) {
      bonus = 'Bonus lost: hard crash';
    }
    return {
      heading: loaded ? 'DELIVERING' : 'GO TO PICKUP',
      title: contract.title,
      cargo: `${cargoLine(contract)}${loaded ? ' · on board' : ''}`,
      way: `${loaded ? 'Destination' : 'Pickup'}: ${nameOf(system.targetId)}`,
      bonus: `${bonus} · reward ${money(contract.reward)}`,
    };
  }

  /** The destination arrow: on the screen edge toward the target, or above it when visible. */
  function compassView(pose, viewCamera) {
    const id = system.targetId;
    if (!id) return null;
    const target = LOCATIONS[id];
    const straight = Math.hypot(target.x - pose.position.x, target.z - pose.position.z);
    return {
      ...placeEdgeMarker(markers.project(target, viewCamera), window.innerWidth, window.innerHeight),
      distance: `${Math.round(routeDistance ?? straight)} m`,
      label: system.current.status === 'active' ? 'DROP-OFF' : 'PICKUP',
    };
  }

  function collectCaches() {
    for (const cache of CACHES) {
      if (system.profile.discovered.includes(cache.id)) continue;
      if (Math.hypot(van.x - cache.x, van.z - cache.z) > CACHE_RADIUS) continue;
      const result = system.discover(cache);
      if (!result.ok) continue;
      ui.toast(`Salvage found: ${money(cache.reward)}.`);
      feedback('discovery', { amount: cache.reward });
    }
  }

  function fuelWarnings() {
    const empty = system.fuel <= 0;
    const low = system.fuel < tankSize(system.profile) * 0.2;
    if (empty && !warnedEmpty) ui.toast('Out of fuel. Crawling on fumes. R returns you to the garage.', 6);
    else if (low && !empty && !warnedLowFuel) ui.toast('Fuel is low.');
    if ((empty && !warnedEmpty) || (low && !empty && !warnedLowFuel)) feedback('lowFuel');
    warnedEmpty = empty;
    warnedLowFuel = low;
  }

  return {
    system,
    ui,

    attach(exploration, settlement = null) {
      town = settlement;
      extras = exploration;
      const reroute = () => {
        router = createRouter({ ...world, solids: [...world.solids, ...exploration.closedSolids] });
        routeTimer = 0;
      };
      exploration.onGatesChanged = reroute;
      reroute();
    },

    /** While true the van ignores the driving keys. */
    get blocksDriving() {
      return ui.boardOpen || Boolean(town?.open);
    },

    /** The van's handling right now: upgrades, cargo, ground, fuel and damage. */
    handling(position) {
      const hazard = extras?.conditionsAt(position.x, position.z) ?? { roughness: 0, wading: false };
      const state = {
        cargoKg: system.cargoWeight,
        roughness: Math.max(roughnessAt(position.x, position.z), hazard.roughness),
        wading: hazard.wading,
        condition: Math.ceil(system.condition),
        empty: system.fuel <= 0,
      };
      ground = { roughness: state.roughness, wading: state.wading };
      const key = `${Object.values(system.profile.upgrades)}|${Object.values(state)}`;
      if (key !== handlingKey) {
        handlingKey = key;
        handlingConfig = tunedConfig(vehicleConfig, system.profile, state);
      }
      return handlingConfig;
    },

    /** What the van's sound and visuals need to know about its surroundings. */
    get conditions() {
      return {
        ...ground,
        loaded: system.current?.status === 'active',
        empty: system.fuel <= 0,
        town: town?.ambience(van) ?? 0,
        scene: ui.boardOpen ? 'garage' : town?.open ? 'menu' : 'explore',
      };
    },

    /** Where the van was when the last session ended, if that spot is still usable. */
    savedPose() {
      const pose = system.vehiclePose;
      const { minX, maxX, minZ, maxZ } = world.bounds;
      const usable =
        system.current &&
        pose &&
        pose.x > minX && pose.x < maxX && pose.z > minZ && pose.z < maxZ &&
        !world.solids.some((s) => touchesSolid(pose.x, pose.z, 0.5, s));
      return usable ? pose : null;
    },

    /** The van is being sent home. */
    onReset() {
      town?.close();
      ui.hideBoard();
      if (system.returnCargo()) ui.toast('Van reset. Cargo returned to the pickup point.');
      routeTimer = 0;
      sinceCheckpoint = CHECKPOINT_SECONDS;
    },

    /** Once per fixed step, after physics. `before` is the velocity the van was asked to have. */
    step(dt, pose, before, after) {
      van = {
        x: pose.position.x,
        z: pose.position.z,
        yaw: yawFromQuaternion(pose.rotation),
        speed: Math.hypot(after.x, after.z),
      };
      system.tick(dt);
      if (van.speed > 0.3) {
        system.drive(van.speed * dt, system.cargoWeight / vehicleConfig.mass);
      }

      damageCooldown = Math.max(0, damageCooldown - dt);
      const jolt = Math.hypot(after.x - before.x, after.z - before.z);
      if (jolt > ECONOMY.damageThreshold && damageCooldown === 0) {
        damageCooldown = DAMAGE_COOLDOWN;
        const armor = fitted(system.profile, 'armor').damage;
        system.damage((jolt - ECONOMY.damageThreshold) * ECONOMY.damagePerSpeed * armor);
        feedback('crash', { strength: (jolt - ECONOMY.damageThreshold) / 10 });
      }
      if (jolt > HARD_IMPACT && system.impact()) {
        ui.toast('Hard crash! The careful-driving bonus is gone.');
      }

      fuelWarnings();
      collectCaches();
      extras?.step(dt, van, after);
      town?.step(van);
      readKeys();
      confirmCancel = Math.max(0, confirmCancel - dt);
      sinceCheckpoint += dt;
      if (sinceCheckpoint >= CHECKPOINT_SECONDS) this.save();
    },

    save() {
      sinceCheckpoint = 0;
      system.checkpoint({ x: van.x, z: van.z, yaw: van.yaw });
    },

    render(dt, pose, viewCamera) {
      routeTimer -= dt;
      if (routeTimer <= 0) {
        routeTimer = 0.25;
        const id = system.targetId;
        routeDistance = id ? (router.route(van, LOCATIONS[id])?.distance ?? null) : null;
      }
      const contract = system.contract;
      const loaded = system.current?.status === 'active';
      markers.set('board', contract ? null : LOCATIONS[JOB_BOARD_ID]);
      markers.set('pickup', contract && !loaded ? LOCATIONS[contract.origin] : null);
      markers.set('deliver', contract ? LOCATIONS[contract.destination] : null);
      markers.hideCollected(system.profile.discovered);
      markers.update(dt);

      ui.setJob(jobView());
      ui.setCompass(compassView(pose, viewCamera));
      ui.setStatus({
        money: money(system.money),
        fuel: `Fuel ${system.fuel.toFixed(0)} / ${tankSize(system.profile)} L`,
        condition: `Condition ${Math.ceil(system.condition)}%`,
        fuelRatio: system.fuel / tankSize(system.profile),
        conditionRatio: system.condition / 100,
        note: system.saveFailed
          ? 'Progress is not being saved'
          : `${system.completedThisRound} of ${system.openContracts.length} delivered`,
      });
      ui.setPrompt(promptText());
      extras?.render(dt, van);
      town?.render(dt, van);
      ui.tick(dt);
    },
  };
}

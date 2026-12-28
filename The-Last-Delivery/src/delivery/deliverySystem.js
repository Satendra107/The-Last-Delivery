// The delivery rules and the player's saved state. Pure logic: no Three.js, no DOM, no physics.
// Money lives in the same save record as completed jobs, so a payment is one atomic write.
//
//   available --accept--> accepted --pickup--> active --deliver--> completed
//       ^                    |                    |
//       +------ cancel ------+------- cancel -----+
//
// Only one contract can be accepted or active at a time.

import { ECONOMY } from '../config/upgrades.js';
import { cargoCapacity, collect, createProfile, normaliseProfile } from '../economy/economy.js';
import { endEvent, isEventState } from '../events/worldEvents.js';
import { progressOf, reputationFor } from '../settlement/settlement.js';

export const MAX_INTERACTION_SPEED = 1.5; // m/s: the van must be practically stopped

const fail = (reason) => ({ ok: false, reason });
const finite = (value) => Number.isFinite(value);

export class DeliverySystem {
  constructor({ contracts, locations, store, jobBoardId, settlements = [] }) {
    this.settlements = settlements;
    this.progressCache = new Map();
    this.claimed = {}; // settlement id -> stage numbers already rewarded
    this.stageNews = []; // stages reached since the screen last asked
    this.contracts = contracts;
    this.byId = new Map(contracts.map((c) => [c.id, c]));
    this.locations = locations;
    this.store = store;
    this.jobBoardId = jobBoardId;
    this.completed = []; // { id, pay, bonus, round }
    this.round = 0; // goes up when the board posts its jobs again
    this.profile = createProfile();
    this.fuelUsed = 0; // wear since the last write, kept apart so sync() can't undo it
    this.damageTaken = 0;
    this.events = null; // timed world events, owned by the exploration feature
    this.current = null; // { id, status: 'accepted' | 'active', elapsed, damaged }
    this.vehiclePose = null; // { x, z, yaw }
    this.saveFailed = false;
    this.sync();
  }

  /** Adopts what is on disk, so a second tab cannot pay for the same job twice. */
  sync() {
    // After a failed write the disk is behind memory; adopting it would undo progress.
    if (this.saveFailed) return;
    const data = this.store.load();
    if (!data) return;
    this.hasSave = true;

    const seen = new Set();
    this.completed = (Array.isArray(data.completed) ? data.completed : []).filter((entry) => {
      if (!entry || !finite(entry.pay) || seen.has(`${entry.id}:${entry.round ?? 0}`)) return false;
      seen.add(`${entry.id}:${entry.round ?? 0}`);
      return true;
    });
    this.round = Number.isInteger(data.round) && data.round > 0 ? data.round : 0;
    // Timers run in memory; only adopt the disk's events if another tab spawned or removed one.
    if (isEventState(data.events) && (!this.events || data.events.serial > this.events.serial)) {
      this.events = data.events;
    }
    // Only the rewarded stages are trusted from disk; the rest is worked out from `completed`.
    this.claimed = Object.fromEntries(
      this.settlements.map(({ id, stages }) => {
        const list = data.settlements?.[id]?.claimed;
        const valid = Array.isArray(list)
          ? list.filter((n) => Number.isInteger(n) && n >= 1 && n <= stages.length)
          : [];
        return [id, [...new Set(valid)]];
      }),
    );
    // A save from before the economy starts with everything it had earned.
    this.profile = data.economy ? normaliseProfile(data.economy) : createProfile(this.earnings);

    const saved = data.current;
    const valid =
      saved &&
      this.byId.has(saved.id) &&
      !seen.has(`${saved.id}:${this.round}`) &&
      (saved.status === 'accepted' || saved.status === 'active');
    if (!valid) {
      this.current = null;
    } else {
      const same = this.current?.id === saved.id && this.current.status === saved.status;
      const elapsed = finite(saved.elapsed) ? Math.max(0, saved.elapsed) : 0;
      this.current = {
        id: saved.id,
        status: saved.status,
        elapsed: same ? Math.max(elapsed, this.current.elapsed) : elapsed,
        damaged: Boolean(saved.damaged) || (same && this.current.damaged),
      };
    }

    const pose = data.vehicle;
    this.vehiclePose = pose && finite(pose.x) && finite(pose.z) && finite(pose.yaw) ? pose : null;
  }

  persist() {
    this.fold();
    this.advance(); // before refill, so newly unlocked jobs count as open
    this.refill();
    this.saveFailed = !this.store.save({
      settlements: this.settlementRecords(),
      completed: this.completed,
      round: this.round,
      current: this.current,
      vehicle: this.vehiclePose,
      economy: this.profile,
      events: this.events,
    });
    if (!this.saveFailed) this.hasSave = true;
  }

  /** Applies pending fuel use and damage to the profile. */
  fold() {
    this.profile = { ...this.profile, fuel: this.fuel, condition: this.condition };
    this.fuelUsed = 0;
    this.damageTaken = 0;
  }

  /** Once every job the van can carry is done, the board posts them again. */
  refill() {
    if (this.current) return;
    const capacity = cargoCapacity(this.profile);
    const open = this.openContracts.some((c) => c.cargoWeight <= capacity && this.statusOf(c.id) !== 'completed');
    if (!open) this.round += 1;
  }

  /** Pays each newly reached restoration stage, once. Saved in the same write as the delivery. */
  advance() {
    for (const settlement of this.settlements) {
      const claimed = this.claimed[settlement.id] ?? [];
      const { restorationLevel } = this.progress(settlement.id);
      for (let level = 1; level <= restorationLevel; level += 1) {
        if (claimed.includes(level)) continue;
        const stage = settlement.stages[level - 1];
        claimed.push(level);
        this.profile = { ...this.profile, money: this.profile.money + stage.reward };
        this.stageNews.push({ settlement: settlement.name, level, name: stage.name, reward: stage.reward });
      }
      this.claimed[settlement.id] = claimed;
    }
  }

  takeNews() {
    return this.stageNews.splice(0);
  }

  /** The settlement's state now, or null if it is not known. */
  progress(id) {
    const settlement = this.settlements.find((s) => s.id === id);
    if (!settlement) return null;
    // Asked for several times every frame; only the log or the claims can change the answer.
    const claimed = this.claimed[id] ?? [];
    const key = `${this.completed.length}|${claimed}`;
    const hit = this.progressCache.get(id);
    if (hit?.log === this.completed && hit.key === key) return hit.value;
    const value = progressOf(settlement, this.completed, this.byId, claimed);
    this.progressCache.set(id, { log: this.completed, key, value });
    return value;
  }

  settlementRecords() {
    return Object.fromEntries(
      this.settlements.map((s) => {
        const { next, areas, ...state } = this.progress(s.id);
        return [s.id, { ...state, claimed: this.claimed[s.id] ?? [] }];
      }),
    );
  }

  isUnlocked(contract) {
    const need = contract.requires;
    return !need || (this.progress(need.settlement)?.restorationLevel ?? 0) >= need.level;
  }

  get openContracts() {
    return this.contracts.filter((c) => this.isUnlocked(c));
  }

  get money() {
    return this.profile.money;
  }

  get fuel() {
    return Math.max(0, this.profile.fuel - this.fuelUsed);
  }

  get condition() {
    return Math.max(0, this.profile.condition - this.damageTaken);
  }

  get completedThisRound() {
    return this.contracts.filter((c) => this.statusOf(c.id) === 'completed').length;
  }

  /** Burns fuel for distance driven; a loaded van uses more. */
  drive(metres, cargoRatio = 0) {
    this.fuelUsed += metres * ECONOMY.fuelPerMetre * (1 + cargoRatio);
  }

  damage(points) {
    this.damageTaken += points;
  }

  /**
   * A purchase: `action` takes a profile and returns { ok, profile } or { ok, reason }.
   * Without a `place` ({ x, z, radius }) it has to happen at the garage.
   */
  transact(action, van, place = null) {
    this.sync();
    this.fold();
    if (place) {
      if (Math.hypot(van.x - place.x, van.z - place.z) > place.radius) return fail('You have left that spot.');
    } else if (!this.isAt(this.jobBoardId, van)) {
      return fail('That is only available at the garage.');
    }
    const result = action(this.profile);
    if (!result.ok) return result;
    this.profile = result.profile;
    this.persist();
    return result;
  }

  claimEvent(type) {
    const serial = this.events?.serial;
    this.sync();
    this.fold();
    if (!this.events?.active || this.events.serial !== serial) return fail('Already collected.');
    // Events repeat, so their payment is not remembered by ID; the serial stops a double claim.
    const { profile } = collect({ ...this.profile, discovered: [] }, { ...type, id: 'event' });
    this.profile = { ...profile, discovered: this.profile.discovered };
    this.events = endEvent(this.events, Math.random);
    this.persist();
    return { ok: true };
  }

  discover(cache) {
    this.sync();
    this.fold();
    const result = collect(this.profile, cache);
    if (!result.ok) return result;
    this.profile = result.profile;
    this.persist();
    return result;
  }

  /** Periodic save of the timer and where the van is. */
  checkpoint(pose) {
    // The player deleted the save to start over: don't write the old game straight back.
    if (this.hasSave && !this.store.exists()) return;
    this.sync();
    this.vehiclePose = pose;
    this.persist();
  }

  get contract() {
    return this.current ? this.byId.get(this.current.id) : null;
  }

  get earnings() {
    return this.completed.reduce((sum, entry) => sum + entry.pay, 0);
  }

  get cargoWeight() {
    return this.current?.status === 'active' ? this.contract.cargoWeight : 0;
  }

  statusOf(id) {
    if (this.completed.some((e) => e.id === id && (e.round ?? 0) === this.round)) return 'completed';
    return this.current?.id === id ? this.current.status : 'available';
  }

  /** The place the player should head for next, or null. */
  get targetId() {
    if (!this.current) return null;
    return this.current.status === 'accepted' ? this.contract.origin : this.contract.destination;
  }

  isAt(locationId, van) {
    const place = this.locations[locationId];
    return Boolean(place) && Math.hypot(van.x - place.x, van.z - place.z) <= place.radius;
  }

  accept(id, van) {
    this.sync();
    if (!this.byId.has(id)) return fail('Unknown contract.');
    if (!this.isUnlocked(this.byId.get(id))) return fail('That job is not on the board yet.');
    if (this.statusOf(id) === 'completed') return fail('That contract is already completed.');
    if (this.current) return fail('Finish or cancel your current contract first.');
    if (!this.isAt(this.jobBoardId, van)) return fail('Contracts are accepted at the garage.');
    if (this.byId.get(id).cargoWeight > cargoCapacity(this.profile)) {
      return fail('Too heavy. Upgrade Cargo Capacity first.');
    }
    this.current = { id, status: 'accepted', elapsed: 0, damaged: false };
    this.persist();
    return { ok: true, contract: this.contract };
  }

  pickup(van) {
    this.sync();
    if (this.current?.status !== 'accepted') return fail('There is no cargo waiting for you.');
    const { origin } = this.contract;
    if (!this.isAt(origin, van)) return fail('You are not at the pickup.');
    if (van.speed > MAX_INTERACTION_SPEED) return fail('Stop the van to load.');
    this.current = { ...this.current, status: 'active', elapsed: 0, damaged: false };
    this.persist();
    return { ok: true, contract: this.contract };
  }

  deliver(van) {
    this.sync();
    if (this.current?.status !== 'active') return fail('You are not carrying any cargo.');
    const contract = this.contract;
    if (!this.isAt(contract.destination, van)) return fail('You are not at the destination.');
    if (van.speed > MAX_INTERACTION_SPEED) return fail('Stop the van to unload.');
    const bonus = this.bonusState().earned ? contract.bonusReward : 0;
    const pay = contract.reward + bonus;
    this.completed.push({ id: contract.id, pay, bonus, round: this.round });
    this.profile = { ...this.profile, money: this.profile.money + pay };
    this.current = null;
    const round = this.round;
    this.persist(); // payment and completion are one write
    const reputation = this.settlements
      .map((s) => ({ name: s.name, gain: reputationFor(s, contract) }))
      .filter((r) => r.gain > 0);
    return { ok: true, contract, pay, bonus, reposted: this.round > round, reputation };
  }

  cancel() {
    this.sync();
    if (!this.current) return fail('There is nothing to cancel.');
    const contract = this.contract;
    this.current = null;
    this.persist();
    return { ok: true, contract };
  }

  /** The van was teleported home: the cargo goes back to where it was collected. */
  returnCargo() {
    this.sync();
    if (this.current?.status !== 'active') return false;
    this.current = { ...this.current, status: 'accepted', elapsed: 0, damaged: false };
    this.persist();
    return true;
  }

  /** Call once per simulation step. */
  tick(dt) {
    if (this.current?.status === 'active') this.current.elapsed += dt;
  }

  /** A hard crash while loaded forfeits the careful-driving bonus. */
  impact() {
    if (this.current?.status !== 'active' || this.current.damaged) return false;
    this.sync(); // never write over newer progress from another tab
    if (this.current?.status !== 'active' || this.current.damaged) return false;
    this.current.damaged = true;
    this.persist();
    return this.contract.timeLimit === null;
  }

  bonusState() {
    const contract = this.contract;
    if (!contract) return { earned: false, timed: false, remaining: null };
    if (contract.timeLimit === null) {
      return { earned: !this.current.damaged, timed: false, remaining: null };
    }
    const remaining = Math.max(0, contract.timeLimit - this.current.elapsed);
    return { earned: remaining > 0, timed: true, remaining };
  }

  /** What pressing the interact key would do right now. */
  interactionAt(van) {
    const stopped = van.speed <= MAX_INTERACTION_SPEED;
    if (this.current && this.isAt(this.targetId, van)) {
      return { type: this.current.status === 'accepted' ? 'pickup' : 'deliver', stopped };
    }
    if (this.isAt(this.jobBoardId, van)) return { type: 'board', stopped };
    return null;
  }
}

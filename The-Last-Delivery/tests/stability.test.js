import assert from 'node:assert/strict';
import test from 'node:test';
import { CONTRACTS } from '../src/config/contracts.js';
import { DeliverySystem } from '../src/delivery/deliverySystem.js';
import { createSaveStore } from '../src/delivery/saveStore.js';
import { JOB_BOARD_ID, LOCATIONS } from '../src/world/locations.js';

function memory() {
  const values = new Map();
  return {
    full: false,
    getItem: (key) => values.get(key) ?? null,
    setItem(key, value) {
      if (this.full) throw new Error('quota exceeded');
      values.set(key, value);
    },
  };
}

const open = (storage) =>
  new DeliverySystem({
    contracts: CONTRACTS,
    locations: LOCATIONS,
    store: createSaveStore(storage),
    jobBoardId: JOB_BOARD_ID,
  });

const at = (id) => ({ x: LOCATIONS[id].x, z: LOCATIONS[id].z, speed: 0 });
const job = CONTRACTS[0];

test('a full or blocked save does not roll progress back or pay twice', () => {
  const storage = memory();
  const system = open(storage);
  assert.ok(system.accept(job.id, at(JOB_BOARD_ID)).ok);

  storage.full = true;
  assert.ok(system.pickup(at(job.origin)).ok);
  const before = system.money;
  const result = system.deliver(at(job.destination));
  assert.ok(result.ok);
  assert.equal(system.money, before + result.pay);
  assert.ok(system.saveFailed);
  assert.equal(system.deliver(at(job.destination)).ok, false);
  assert.equal(system.money, before + result.pay);
});

test('a crash in a stale tab cannot overwrite a finished delivery', () => {
  const storage = memory();
  const first = open(storage);
  first.accept(job.id, at(JOB_BOARD_ID));
  first.pickup(at(job.origin));
  const stale = open(storage);
  assert.ok(first.deliver(at(job.destination)).ok);

  assert.equal(stale.impact(), false);
  assert.equal(open(storage).completed.length, 1);
});

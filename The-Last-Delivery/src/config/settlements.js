// Settlements as data. To add another community, add an entry here (and, if it should look
// different when restored, a scenery builder in rendering/assets/restoration.js).
// IDs are written into saves, so never rename or reuse one.

const freeze = Object.freeze;

export const FACILITIES = freeze({
  pump: freeze({ name: 'Square fuel pump', text: 'Refuel from the community board.' }),
  workshop: freeze({ name: 'Community workshop', text: 'Repair the van from the community board.' }),
  rates: freeze({ name: 'Neighbour rates', text: '20% off fuel and repairs in the square.', discount: 0.8 }),
});

export const SETTLEMENTS = freeze([
  freeze({
    id: 'old_town',
    name: 'Old Town',
    community: 'Old Town survivors',
    unlocked: true,
    // Where the player stops and presses E.
    board: freeze({ name: 'Community board', x: -61.5, z: -10.2, radius: 3 }),
    // Deliveries to these places help the settlement in full.
    places: freeze(['main_garage', 'old_town_clinic', 'old_town_mart', 'old_town_diner']),
    // Reputation per delivery. Loads collected here but taken elsewhere earn `outbound` of it.
    reputation: freeze({ medicine: 30, food: 25, machinery: 35, outbound: 0.5 }),
    // Restoration stages in order. `at` is the reputation needed; `reward` is paid once.
    stages: freeze([
      freeze({
        name: 'Lights On',
        at: 50,
        reward: 100,
        facilities: freeze(['pump']),
        changes: 'Lamps in the square, the clinic open and the first neighbours back.',
      }),
      freeze({
        name: 'Shops Reopen',
        at: 130,
        reward: 200,
        facilities: freeze(['workshop']),
        changes: 'Lit shopfronts, market stalls and vegetable gardens.',
      }),
      freeze({
        name: 'Community Restored',
        at: 260,
        reward: 350,
        facilities: freeze(['rates']),
        changes: 'Every home lived in, flowers, bunting and a running fountain.',
        area: 'riverside',
      }),
    ]),
  }),
]);

/** Places a future milestone can open. Nothing to visit yet. */
export const FUTURE_AREAS = freeze({
  riverside: freeze({ name: 'Riverside', text: 'Scouts have marked the route. Coming later.' }),
});

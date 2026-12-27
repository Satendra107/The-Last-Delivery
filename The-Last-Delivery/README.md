# The Last Delivery: Milestone 6 (settlements and restoration)

A browser-based isometric driving game built with Three.js, Rapier and Vite. You drive a delivery
van around Greywood, an abandoned city that nature is taking back, and take on delivery contracts.

## Run it

Needs Node.js 20.19+ or 22.12+ and a browser with WebGL 2.

```bash
npm install
npm run dev       # open the URL it prints, usually http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve that build locally
npm test          # unit tests (Node's built-in runner)
```

## Controls

| Input | Action |
| --- | --- |
| W | Accelerate (brakes if you are rolling backward) |
| S | Brake, then reverse |
| A / D | Steer left / right |
| Space | Handbrake / drift |
| Mouse wheel, `+` / `-` | Zoom |
| E | Open the garage or community board, load cargo, deliver |
| 1 to 8 | Accept that contract on the Jobs tab |
| X, twice | Cancel the current contract |
| Esc | Close the board |
| R | Reset the van to the garage (loaded cargo goes back to its pickup) |
| P | Show or hide frame rate, draw calls and triangle count |

## Deliveries

1. At the garage, press **E** and accept a contract.
2. Follow the compass to the amber marker, stop, and press **E** to load.
3. Follow it to the green marker, stop, and press **E** to deliver and get paid.

An arrow on the screen edge shows which way the target is, with the driving distance underneath.
When the target comes into view, the arrow sits above it.

- One contract at a time. When every job your van can carry is done, the board posts them again.
- The bonus needs either delivery within the time limit, or no hard crash if there is no limit.
  Missing it never reduces the base reward.
- Heavier cargo means slower acceleration, longer braking and lazier steering.
- Progress saves in the browser (localStorage, versioned). Reloading keeps the contract, timer,
  money, upgrades, fuel and condition. A Milestone 3 save is converted, with its earnings as money.
  To start over, run this in the browser console and reload:
  `localStorage.removeItem('the-last-delivery/save')`

Jobs are data in `src/config/contracts.js`; places are in `src/world/locations.js`. Location and
contract IDs are stored in saves, so don't rename or reuse them.

## Money, fuel and upgrades

- Earn from deliveries, bonuses and eight one-off salvage caches (gold cubes, $50 each).
- At the garage, the **Upgrades** tab sells three levels each of Engine, Tires, Suspension, Fuel
  Tank, Cargo Capacity and Armor. The **Service** tab sells fuel and repairs. Click, then confirm.
- The stock van carries 400 kg. Heavier jobs unlock with Cargo Capacity.
- Dirt and grass reduce grip and speed; Suspension softens this.
- Crashes damage the van; below 60% condition it loses power. Armor reduces damage.
- With an empty tank the van crawls, so you can never be stranded. R returns you to the garage.

Prices and effects are in `src/config/upgrades.js`; caches in `src/config/exploration.js`.

## Exploration, hazards and events

All of it is optional.

- **20 discoveries:** 6 hidden stashes (purple, visible only up close; drive over them), 6 wrecks to
  salvage, 3 viewpoints, 3 abandoned places and 2 barricades to clear (stop and press E). Each pays
  once. The gold salvage cubes are still there too.
- **Shortcuts:** clearing a barricade opens the container yard or truck depot for good.
- **Hazards:** flooded road (speed capped), broken road and debris (less grip), potholes (damage if
  fast). Orange cones mark them and a warning appears as you approach. Fallen trees are solid.
  Suspension and Armor reduce the effects, and there is always another route.
- **Events:** every few minutes a pink crate with money, fuel or repairs appears for two minutes.

Data is in `src/config/discoveries.js`, `hazards.js` and `events.js`.

## Settlements and restoration

Old Town's survivors rebuild as you deliver to them. Stop on the blue ring in the town square
(just north of the fountain) and press **E** to read the community board.

**Reputation per delivery** to the garage, clinic, mart or diner: medicine 30, food 25,
machinery 35. A load collected in town and taken elsewhere earns half.

| Stage | Reputation | Reward | Unlocks | In the world |
| --- | --- | --- | --- | --- |
| 1 Lights On | 50 | $100 | Square fuel pump, Seed Crates job | Square lamps, clinic lit, two homes repaired, first neighbours |
| 2 Shops Reopen | 130 | $200 | Workshop (repairs), Clinic Generator job | Shopfronts, market stalls, vegetable gardens, chimney smoke, more homes |
| 3 Community Restored | 260 | $350 | 20% off fuel and repairs in the square, Riverside marked as a future area | Every home lit, flowers, bunting, running fountain |

- Each stage reward is paid once. Stages never go backwards.
- Reputation is worked out from the delivery log, so a delivery cannot count twice. A Milestone 5
  save is credited for past deliveries (and paid for stages already reached) when first loaded.
- The save stores each settlement's reputation, deliveries, stage, facilities and paid rewards.
- Survivors wander a little and step out of the van's way. Restoration scenery is not solid.

To tune it or add a settlement, edit `src/config/settlements.js`. New settlement jobs go in
`SETTLEMENT_CONTRACTS` in `src/config/contracts.js`. The scenery is in
`src/rendering/assets/restoration.js`. Only the first settlement in the list is drawn and has a
board at present; another one needs that wiring in `src/settlementFeature.js`.

## What is in Greywood

About 260 x 160 m, walled, with tree belts beyond the walls.

- **Old Town (west):** houses, gardens, shops, a square with a fountain and clock tower, narrow
  streets, and the main garage where you start.
- **Rail yard (middle):** abandoned wagons and level crossings between the two districts.
- **Industrial Zone (east):** container yard with a gantry crane, foundry, warehouses with a loading
  dock, truck depot with a water tower, wider roads.
- **Routes across:** North Road, Main Street and the dirt Freight Track.
- **Obstacles:** fallen trees, abandoned cars and trucks, barriers and rubble. Tests check that each
  leaves at least 4 m to get past.

Buildings, walls, fences, vehicles, containers, posts and tree trunks are solid. Grass, bushes,
litter and cracks are decoration only. When a building hides the van, its outline shows through.

## Code layout

```
src/
  main.js, game.js     startup and wiring
  config/              tunable numbers (atmosphere.js holds fog and light)
  core/ input/         fixed timestep, maths, keys
  physics/ vehicle/    Rapier world, colliders, handling model
  camera/              isometric follow camera
  ui/                  speedometer, performance readout, job board and delivery panels
  delivery/            contract rules, saving, route finding (no Three.js or DOM)
  settlement/          reputation and restoration rules (no Three.js or DOM)
  settlementFeature.js connects them to the board, scenery and facilities
  deliveryFeature.js   connects those rules to the van, keys, screen and markers
  world/               the city as plain data
    roads.js           road network, sidewalks, rail
    districts/         oldTown, industrial, outskirts
    layout.js          combines districts and places decoration
    colliders.js       collision boxes for each kind of object
  rendering/
    assets/            low-poly geometry: ground, buildings, industrial, street,
                       vehicles, vegetation, signs
    environment.js     turns that geometry into Three.js meshes
```

The city is handcrafted. Small decoration (grass, litter, outer trees) is scattered with a fixed
seed, so it is identical on every run.

Physics and visuals both read `world/`. To add a district, add a file under `world/districts/`,
include it in `layout.js`, and add its roads to `roads.js`.

## Performance

- Buildings and ground are merged into 48 m blocks; repeated objects use `InstancedMesh`.
- One material is shared by the whole environment.
- One 2048 px shadow map follows the van.
- Colliders are simple boxes, separate from the visible meshes.
- Measured from the generated geometry: about 185,000 triangles and 39 environment batches in
  total (not all are on screen at once), and about 405 colliders.

## Milestone 6 status

**Milestone 6 has not been run.** No tests, build or browser check were done on it; the code was
only reviewed by reading. New tests are in `tests/settlement.test.js`. Please check:

- [ ] `npm test`, `npm run dev` and `npm run build` succeed, with no console errors
- [ ] The community board opens in the square and its buttons work
- [ ] Each stage appears on the buildings without floating or clipping
- [ ] Rewards are not paid again after a reload
- [ ] Frame rate is unchanged (press P)

Still open from Milestone 5 (checked only with stand-in libraries):

- [ ] Hazard patches, cones, finds and crates are visible and sit on the road
- [ ] Flood, potholes and debris feel fair; warnings give time to react
- [ ] A barricade blocks the van until cleared
- [ ] The destination arrow behaves as before

## Known limitations

- Rewards, damage and event timing are first guesses.
- Hazards are flat patches; the van does not bounce or splash.
- The route distance ignores hazards.
- R is a free tow to the garage.

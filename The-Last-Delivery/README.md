# The Last Delivery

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

Made for desktop Chrome and Edge with a keyboard. There are no touch controls.

## Publish it (free static hosting)

The build is a folder of static files in `dist/`. There is no server, database or key, and players
need no account. You need a free account with the host to publish.

First check the build on your own machine:

```bash
npm install
npm test
npm run build
npm run preview   # play it at the address shown
```

**Quickest, no Git:**

- Cloudflare Pages: in the dashboard, Workers & Pages, create an application, choose drag and drop,
  and upload the `dist` folder.
- Netlify: drag the `dist` folder onto <https://app.netlify.com/drop>.

**From a Git repository (rebuilds on every push):** push the project, including the
`package-lock.json` that `npm install` creates, then connect the repository.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output / publish directory | `dist` |
| Node version | 22 (from `.nvmrc`; Netlify also reads `netlify.toml`) |

Asset paths are relative, so `dist/` also works in a subfolder. The game is one page with no
routing, so no rewrite rules are needed; unknown addresses get `404.html`. `public/_headers` sets
long caching for the hashed files in `assets/`.

Saves live in each visitor's browser and belong to the site's address. Progress made on
`localhost` does not appear on the published site, and changing the domain starts a new save.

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
| M | Mute or unmute |
| P | Show or hide frame rate, draw calls and triangle count |

## Sound

Sound starts with your first click or key press (browsers require this). The **♪ Sound** button
at the bottom right has Master, Music, Effects and Ambience sliders, music and effects on/off
buttons, and Mute all. Your choice is saved separately from game progress.

Everything is synthesised with Web Audio, so no audio files are needed:

- **Van:** idle, engine pitch and volume by speed, coasting, road noise, braking, handbrake,
  skids, rough ground, water, and crashes scaled by impact.
- **World:** wind, birds, creaks, factory noise in the east, and a restored town.
- **Cues:** menus, jobs, money, upgrades, fuel, repairs, discoveries, barricades, events,
  hazard and fuel warnings, and restoration stages.
- **Music:** separate moods for the road, the garage and the community board.

`src/audio/AudioManager.js` owns playback; limits are in `src/config/audio.js`. To use your own
files for one-shot sounds, see `public/audio/README.md`. There is no weather system, so no rain or
storm sounds, and no enemies, so the `hostile` cue is not triggered.

Audio check (not yet done): listen through each item above, check the sliders and buttons survive
a reload, and check sound stops when the window loses focus.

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
  audio/               synthesised sound, volume settings
  effects/             particle pool and presets (no Three.js)
  feedback.js          turns game events into sound and screen feedback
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
- The van is merged by material: about 7 to 9 draw calls, down from 22.
- All particles share one draw call; leaves and birds use one each.
- Static meshes skip per-frame matrix updates, and settlement progress is cached.
- The shadow map is fitted to the visible area, so shadows are sharper when zoomed in.
- If frames stay slow, render resolution drops to 85% then 75%, and recovers when there is room.
- Colliders are simple boxes, separate from the visible meshes.

## Release status

The final stabilisation and audio changes were made by reading the code. **Nothing was run after them**: not
the tests, the build, the game or a deployment. (The Milestone 7 code before them passed its unit
tests and a browser run with stand-in Three.js and Rapier libraries.)

Manual checks before publishing:

- [ ] `npm test` passes, including `tests/stability.test.js`
- [ ] `npm run build` then `npm run preview`: the game loads with no console errors or warnings
- [ ] Drive, crash, use the handbrake, zoom and reset; try keys after Alt+Tab
- [ ] Accept, load, deliver and get paid once; cancel a job; reload in the middle of one
- [ ] Buy an upgrade, fuel and repairs; check the money each time
- [ ] Find a cache, clear a barricade, collect a timed event, reach a restoration stage
- [ ] Reload afterwards: money, upgrades, discoveries and stage are kept, and nothing pays twice
- [ ] Chrome and Edge at 1920x1080, 1366x768 and a narrow window: nothing clipped, no scrolling
- [ ] Sound levels, mute (M), and silence while the window is unfocused
- [ ] Shadows, particles and animations look right; frame rate is steady (press P)
- [ ] The published site loads, and an old save from your browser still opens locally

## Known issues and limitations

- Hostile encounters are not part of this codebase; "threats" means the road hazards.
- Sound is synthesised, so the engine and effects are stylised rather than realistic.
- Survivors walk short fixed paths and do not collide with the van; they step aside.
- Under a slow or power-saving display, the automatic resolution may lower sharpness.
- Rewards, damage, event timing and reputation thresholds are first guesses.
- Hazards are flat patches, and route distance ignores them.
- R is a free tow to the garage.
- Desktop only: no touch or gamepad controls. Very small windows may overlap panels.
- The first load downloads the whole game, including the physics engine (a few megabytes).
- Two open tabs share one save. Playing both in turn is guarded, but one tab is safest.
- If the browser blocks or fills storage, the game plays on and says progress is not being saved.

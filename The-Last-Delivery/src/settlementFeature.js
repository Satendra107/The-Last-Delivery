// Connects settlement progress to the screen and the world. Money, fuel and repairs go
// through the existing delivery and economy rules; nothing is duplicated here.
import { FACILITIES, FUTURE_AREAS } from './config/settlements.js';
import { fuelQuote, refuel, repair, repairQuote } from './economy/economy.js';
import { createSettlementView } from './rendering/settlementView.js';
import { reputationFor } from './settlement/settlement.js';
import { createSettlementUi } from './ui/settlementUi.js';
import { LOCATIONS } from './world/locations.js';

const money = (value) => `$${value.toLocaleString('en')}`;

export function createSettlementFeature({ scene, world, system, ui, settlements, feedback = () => {} }) {
  // One settlement is drawn for now; the rules and save already handle a list.
  const town = settlements[0];
  const view = createSettlementView(scene, { world, board: town.board });
  const panel = createSettlementUi(document, ui.root, {
    onClose: () => panel.hide(),
    onService: (offer) => use(offer),
  });
  let van = { x: world.spawn.x, z: world.spawn.z, speed: 0 };

  const near = () => Math.hypot(van.x - town.board.x, van.z - town.board.z) <= town.board.radius;

  function services(state) {
    const has = (id) => state.facilities.includes(id);
    const factor = has('rates') ? FACILITIES.rates.discount : 1;
    const { profile } = system;
    const offer = (id, quote, full, label) => ({
      id,
      label,
      price: money(quote.cost),
      blocked: quote.needed < 0.5 ? full : quote.cost <= 0 ? 'Not enough money' : '',
    });
    return state.facilities.map((id) => {
      const facility = { name: FACILITIES[id].name, lines: [FACILITIES[id].text] };
      if (id === 'pump') {
        facility.lines.push(`Fuel ${profile.fuel.toFixed(0)} L`);
        facility.offer = offer('refuel', fuelQuote(profile, factor), 'Tank is full', 'Refuel');
      }
      if (id === 'workshop') {
        facility.lines.push(`Condition ${profile.condition.toFixed(0)}%`);
        facility.offer = offer('repair', repairQuote(profile, factor), 'No damage', 'Repair');
      }
      return facility;
    });
  }

  function panelView() {
    const state = system.progress(town.id);
    const previous = state.restorationLevel ? town.stages[state.restorationLevel - 1].at : 0;
    const fraction = state.next
      ? Math.max(0, Math.min(1, (state.reputation - previous) / (state.next.at - previous)))
      : 1;
    return {
      title: town.name.toUpperCase(),
      money: money(system.money),
      summary: `${town.community} · Reputation ${state.reputation} · Stage ${state.restorationLevel} of ${town.stages.length} · ${state.completedDeliveries} deliveries`,
      fraction,
      goal: state.next
        ? `${state.next.at - state.reputation} more reputation to “${state.next.name}”`
        : 'Fully restored',
      stages: town.stages.map((stage, i) => {
        const done = i < state.restorationLevel;
        const jobs = system.contracts.filter((c) => c.requires?.settlement === town.id && c.requires.level === i + 1);
        const unlocks = [
          ...stage.facilities.map((id) => FACILITIES[id].name),
          ...jobs.map((c) => `job “${c.title}”`),
          ...(stage.area ? [`${FUTURE_AREAS[stage.area].name} (${FUTURE_AREAS[stage.area].text})`] : []),
        ];
        return {
          name: `${i + 1}. ${stage.name}`,
          done,
          need: `${stage.at} rep`,
          lines: [stage.changes, `Unlocks: ${unlocks.join(', ')}. Reward ${money(stage.reward)}.`],
        };
      }),
      services: services(state),
      jobs: system.contracts
        .filter((c) => reputationFor(town, c) > 0)
        .map((c) => {
          const locked = !system.isUnlocked(c);
          return {
            title: c.title,
            way: `${LOCATIONS[c.origin].name} → ${LOCATIONS[c.destination].name}`,
            locked,
            note: locked ? `Stage ${c.requires.level}` : `+${reputationFor(town, c)} rep`,
          };
        }),
    };
  }

  function show() {
    system.sync();
    system.fold();
    panel.show(panelView());
  }

  function use(offer) {
    const discounted = system.progress(town.id).facilities.includes('rates');
    const factor = discounted ? FACILITIES.rates.discount : 1;
    const action = offer.id === 'refuel' ? refuel : repair;
    const result = system.transact((profile) => action(profile, factor), van, town.board);
    ui.toast(result.ok ? `Paid ${money(result.cost)}.` : result.reason, 3);
    feedback(result.ok ? 'purchase' : 'deny', { amount: result.cost, sound: result.ok ? offer.id : undefined });
    show();
  }

  /** Text for any stages just reached, or ''. */
  function announce() {
    const news = system.takeNews();
    if (news.length) feedback('restored', { amount: news.reduce((sum, n) => sum + n.reward, 0) });
    return news
      .map((n) => `${n.settlement} restored: ${n.name}! Reward ${money(n.reward)}.`)
      .join(' ');
  }

  return {
    announce,

    get open() {
      return panel.open;
    },

    close() {
      panel.hide();
    },

    step(next) {
      van = next;
      const news = announce();
      if (news) ui.toast(news, 7);
    },

    prompt() {
      return near() ? `Press E to read the ${town.name} community board` : '';
    },

    /** True when the key press was for the board. */
    interact() {
      if (!near()) return false;
      feedback('open');
      show();
      return true;
    },

    /** How lively the settlement sounds from here, 0 to 1. */
    ambience(at) {
      const state = system.progress(town.id);
      const near = Math.max(0, 1 - Math.hypot(at.x - town.board.x, at.z - town.board.z) / 60);
      return (state.restorationLevel / town.stages.length) * near;
    },

    render(dt, next) {
      const state = system.progress(town.id);
      view.setLevel(state.restorationLevel);
      view.update(dt, next);
      ui.setTown(`${town.name}: stage ${state.restorationLevel} · rep ${state.reputation}`);
    },
  };
}

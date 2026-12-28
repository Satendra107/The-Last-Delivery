/**
 * Garage (jobs, upgrades, service), delivery panel, money, compass, prompt and messages.
 * Draws what it is given; no game rules.
 */
const TABS = [
  ['jobs', 'Jobs'],
  ['upgrades', 'Upgrades'],
  ['service', 'Service'],
];

export function createDeliveryUi(document, { onAccept, onCancel, onClose, onPurchase, onTab }) {
  const make = (tag, className, text, parent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent?.appendChild(node);
    return node;
  };
  const button = (className, text, parent, action) => {
    const node = make('button', className, text, parent);
    node.type = 'button';
    node.addEventListener('click', () => {
      node.blur(); // keep Enter and Space for driving
      action();
    });
    return node;
  };

  const root = make('div', '', '', document.body);
  root.id = 'delivery';

  const job = make('section', 'card job', '', root);
  const heading = make('div', 'label', '', job);
  const title = make('h2', '', '', job);
  const cargo = make('div', 'line', '', job);
  const way = make('div', 'line', '', job);
  const bonus = make('div', 'line bonus', '', job);
  const cancel = button('cancel', '', job, onCancel);

  const purse = make('section', 'card purse', '', root);
  make('div', 'label', 'MONEY', purse);
  const money = make('b', '', '', purse);
  const fuel = make('div', 'line', '', purse);
  const condition = make('div', 'line', '', purse);
  const count = make('div', 'line bonus', '', purse);
  const townLine = make('div', 'line', '', purse);
  const gauge = (after) => {
    const bar = make('div', 'gauge', '');
    after.after(bar);
    return { bar, fill: make('div', '', '', bar) };
  };
  const fuelGauge = gauge(fuel);
  const conditionGauge = gauge(condition);
  const level = ({ bar, fill }, ratio) => {
    const width = `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`;
    if (fill.style.width !== width) fill.style.width = width;
    bar.classList.toggle('low', ratio < 0.25);
  };

  const explore = make('div', 'line', '', purse);
  const eventLine = make('div', 'line event', '', purse);
  const warning = make('div', 'card warning', '', root);
  warning.hidden = true;

  const pops = make('div', 'pops', '', root); // stacks, so two rewards never overlap
  const compass = make('div', 'compass', '', root);
  const needle = make('div', 'needle', '▲', compass);
  const distance = make('b', '', '', compass);
  const towards = make('div', 'label', '', compass);

  const prompt = make('div', 'card prompt', '', root);
  const toast = make('div', 'card toast', '', root);
  toast.setAttribute('role', 'status');

  const board = make('section', 'card board', '', root);
  board.setAttribute('role', 'dialog');
  board.setAttribute('aria-label', 'Garage');
  const header = make('div', 'header', '', board);
  make('h2', '', 'GREYWOOD GARAGE', header);
  const balance = make('b', '', '', header);
  const tabs = make('nav', 'tabs', '', board);
  const list = make('div', '', '', board);
  button('close', 'Close (Esc)', board, onClose);

  job.hidden = true;
  compass.hidden = true;
  board.hidden = true;
  prompt.hidden = true;
  toast.hidden = true;

  const shown = new Map();
  const set = (node, text) => {
    if (shown.get(node) === text) return; // leave the DOM alone unless something changed
    shown.set(node, text);
    node.textContent = text;
  };
  let toastTimer = 0;
  let tab = 'jobs';
  let armed = null; // the purchase waiting for a second click
  let view = null;

  const tabButtons = TABS.map(([id, label]) =>
    button('tab', label, tabs, () => {
      tab = id;
      armed = null;
      onTab();
    }),
  );

  /** A buy button that asks "Confirm?" before doing anything. */
  function buyButton(parent, offer) {
    const label = armed === offer.id ? `Confirm ${offer.price}` : offer.label;
    const node = button(armed === offer.id ? 'confirm' : '', label, parent, () => {
      if (armed !== offer.id) {
        armed = offer.id;
        render();
        return;
      }
      armed = null;
      onPurchase(offer);
    });
    node.disabled = Boolean(offer.blocked);
    if (offer.blocked) make('span', 'why', offer.blocked, parent);
  }

  function article(className, heading_, lines) {
    const item = make('article', `contract ${className}`, '', list);
    const text = make('div', '', '', item);
    make('h3', '', heading_, text);
    for (const line of lines) make('div', 'line', line, text);
    return make('div', 'side', '', item);
  }

  function render() {
    set(balance, view.money);
    TABS.forEach(([id], i) => tabButtons[i].classList.toggle('selected', id === tab));
    list.replaceChildren();

    if (tab === 'jobs') {
      view.jobs.forEach((row, index) => {
        const side = article(row.status, `${index + 1}. ${row.title}`, [row.cargo, row.way, row.bonus]);
        make('b', '', row.reward, side);
        if (row.status === 'available') {
          const accept = button('', 'Accept', side, () => onAccept(row.id));
          accept.disabled = view.busy || Boolean(row.locked);
          if (row.locked) make('span', 'why', row.locked, side);
        } else if (row.status === 'completed') {
          make('span', '', 'Done', side);
        } else {
          button('cancel', 'Cancel job', side, onCancel);
        }
      });
    } else if (tab === 'upgrades') {
      for (const item of view.upgrades) {
        const side = article('', `${item.name} · level ${item.level} of ${item.max}`, item.lines);
        if (item.offer) {
          make('b', '', item.offer.price, side);
          buyButton(side, item.offer);
        } else {
          make('span', '', 'Maximum level', side);
        }
      }
    } else {
      for (const item of view.services) {
        const side = article('', item.name, item.lines);
        make('b', '', item.offer.price, side);
        buyButton(side, item.offer);
      }
    }
  }

  return {
    root,

    setTown(text) {
      set(townLine, text);
    },

    get boardOpen() {
      return !board.hidden;
    },

    get tab() {
      return tab;
    },

    showBoard(next) {
      view = next;
      board.hidden = false;
      render();
    },

    hideBoard() {
      board.hidden = true;
      armed = null;
      tab = 'jobs';
    },

    setJob(next) {
      job.hidden = !next;
      if (!next) return;
      set(heading, next.heading);
      set(title, next.title);
      set(cargo, next.cargo);
      set(way, next.way);
      set(bonus, next.bonus);
      set(cancel, 'Cancel job (X)');
    },

    /** `next` is { x, y, angle, distance, label } in screen pixels, angle clockwise from up; or null. */
    setCompass(next) {
      compass.hidden = !next;
      if (!next) return;
      compass.style.transform = `translate(${next.x.toFixed(1)}px, ${next.y.toFixed(1)}px)`;
      needle.style.transform = `rotate(${next.angle.toFixed(3)}rad)`;
      set(distance, next.distance);
      set(towards, next.label);
    },

    setStatus(next) {
      set(money, next.money);
      set(fuel, next.fuel);
      set(condition, next.condition);
      level(fuelGauge, next.fuelRatio ?? 1);
      level(conditionGauge, next.conditionRatio ?? 1);
      set(count, next.note);
    },

    setExploration(progress, event) {
      set(explore, progress);
      set(eventLine, event);
    },

    setWarning(text) {
      warning.hidden = !text;
      set(warning, text && `⚠ ${text}`);
    },

    setPrompt(text) {
      prompt.hidden = !text;
      set(prompt, text);
    },

    /** A short rising note beside the money, e.g. "+$325". */
    pop(text, tone) {
      const node = make('div', `pop ${tone}`, text, pops);
      node.addEventListener('animationend', () => node.remove());
      setTimeout(() => node.remove(), 2500); // in case animations are switched off
    },

    /** A red pulse round the screen for damage. */
    flash() {
      const node = make('div', 'damage', '', root);
      node.addEventListener('animationend', () => node.remove());
      setTimeout(() => node.remove(), 1000);
    },

    toast(message, seconds = 4) {
      set(toast, message);
      toast.hidden = false;
      toastTimer = seconds;
    },

    tick(dt) {
      if (toast.hidden) return;
      toastTimer -= dt;
      if (toastTimer <= 0) toast.hidden = true;
    },
  };
}

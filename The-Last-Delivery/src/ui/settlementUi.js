/** The community board: reputation, restoration, facilities and jobs. Draws what it is given. */
export function createSettlementUi(document, parent, { onClose, onService }) {
  const make = (tag, className, text, into) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    into?.appendChild(node);
    return node;
  };
  const button = (className, text, into, action) => {
    const node = make('button', className, text, into);
    node.type = 'button';
    node.addEventListener('click', () => {
      node.blur(); // keep Enter and Space for driving
      action();
    });
    return node;
  };

  const panel = make('section', 'card board', '', parent);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Community board');
  const header = make('div', 'header', '', panel);
  const title = make('h2', '', '', header);
  const balance = make('b', '', '', header);
  const body = make('div', '', '', panel);
  button('close', 'Close (Esc)', panel, onClose);
  panel.hidden = true;

  let view = null;
  let armed = null; // the purchase waiting for a second click

  function row(heading, lines, className = '') {
    const item = make('article', `contract ${className}`, '', body);
    const text = make('div', '', '', item);
    make('h3', '', heading, text);
    for (const line of lines) make('div', 'line', line, text);
    return make('div', 'side', '', item);
  }

  function render() {
    title.textContent = view.title;
    balance.textContent = view.money;
    body.replaceChildren();

    make('div', 'line', view.summary, body);
    const bar = make('div', 'meter', '', body);
    make('div', '', '', bar).style.width = `${Math.round(view.fraction * 100)}%`;
    make('div', 'line bonus', view.goal, body);

    make('div', 'label', 'RESTORATION', body);
    for (const stage of view.stages) {
      const side = row(stage.name, stage.lines, stage.done ? '' : 'pending');
      make('span', '', stage.done ? 'Done' : stage.need, side);
    }

    make('div', 'label', 'SERVICES', body);
    if (!view.services.length) make('div', 'line', 'None open yet.', body);
    for (const service of view.services) {
      const side = row(service.name, service.lines);
      if (!service.offer) continue;
      const { offer } = service;
      make('b', '', offer.price, side);
      const confirming = armed === offer.id;
      const buy = button(confirming ? 'confirm' : '', confirming ? `Confirm ${offer.price}` : offer.label, side, () => {
        if (armed !== offer.id) {
          armed = offer.id;
          render();
          return;
        }
        armed = null;
        onService(offer);
      });
      buy.disabled = Boolean(offer.blocked);
      if (offer.blocked) make('span', 'why', offer.blocked, side);
    }

    make('div', 'label', 'RUNS THAT HELP (accept at the garage)', body);
    for (const job of view.jobs) {
      const side = row(job.title, [job.way], job.locked ? 'pending' : '');
      make('span', '', job.note, side);
    }
  }

  return {
    get open() {
      return !panel.hidden;
    },

    show(next) {
      view = next;
      panel.hidden = false;
      render();
    },

    hide() {
      panel.hidden = true;
      armed = null;
    },
  };
}

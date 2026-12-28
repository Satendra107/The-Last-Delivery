/** The sound button and its volume panel. */
const SLIDERS = [
  ['master', 'Master'],
  ['music', 'Music'],
  ['effects', 'Effects'],
  ['ambience', 'Ambience'],
];

export function createSoundUi(document, audio) {
  const make = (tag, className, text, parent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent?.appendChild(node);
    return node;
  };

  const root = make('div', '', '', document.body);
  root.id = 'sound';
  const panel = make('section', 'panel', '', root);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Sound settings');
  panel.hidden = true;
  make('div', 'label', 'SOUND', panel);

  const sliders = SLIDERS.map(([channel, label]) => {
    const row = make('label', '', '', panel);
    make('span', '', label, row);
    const input = make('input', '', '', row);
    Object.assign(input, { type: 'range', min: '0', max: '100', step: '5' });
    input.addEventListener('input', () => audio.set({ [channel]: Number(input.value) / 100 }));
    // Hand the keyboard back to driving after a mouse drag.
    input.addEventListener('pointerup', () => input.blur());
    return [channel, input];
  });

  const button = (text, parent, action) => {
    const node = make('button', '', text, parent);
    node.type = 'button';
    node.addEventListener('click', () => {
      node.blur();
      action();
    });
    return node;
  };
  const channelToggles = [['musicMuted', 'Music'], ['effectsMuted', 'Effects']].map(([flag, label]) => {
    const node = button('', panel, () => {
      audio.set({ [flag]: !audio.settings[flag] });
      refresh();
    });
    return [flag, label, node];
  });
  const mute = button('', panel, () => {
    audio.toggleMute();
    refresh();
  });
  const toggle = button('', root, () => {
    panel.hidden = !panel.hidden;
    refresh();
  });

  function refresh() {
    const settings = audio.settings;
    for (const [channel, input] of sliders) input.value = String(Math.round(settings[channel] * 100));
    for (const [flag, label, node] of channelToggles) {
      node.textContent = `${label}: ${settings[flag] ? 'off' : 'on'}`;
      node.setAttribute('aria-pressed', String(settings[flag]));
    }
    mute.textContent = settings.muted ? 'Unmute all (M)' : 'Mute all (M)';
    mute.setAttribute('aria-pressed', String(settings.muted));
    toggle.textContent = settings.muted ? '♪ Muted' : '♪ Sound';
  }
  refresh();

  return { refresh };
}

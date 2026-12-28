// What the player hears and sees when something happens. The game features only report events;
// this is the one place that decides the sound, particles and on-screen flourish.
const money = (value) => `$${Math.round(value).toLocaleString('en')}`;

export function createFeedback({ audio, effects, ui, van }) {
  /** `data` may hold { amount, strength, sound }; `sound` replaces the event's usual cue. */
  return function feedback(name, data = {}) {
    const { amount = 0, strength } = data;
    const at = van();
    audio.play(data.sound ?? name, strength);
    switch (name) {
      case 'delivery':
        effects.burst('confetti', at.x, at.z, 2);
        ui.pop(`+${money(amount)}`, 'gain');
        break;
      case 'restored':
        effects.burst('confetti', at.x, at.z, 3);
        if (amount) ui.pop(`+${money(amount)} restoration`, 'gain');
        break;
      case 'discovery':
      case 'reward':
        effects.burst('sparkle', at.x, at.z, 1.5);
        ui.pop(amount ? `+${money(amount)}` : 'Found!', 'find');
        break;
      case 'purchase':
        ui.pop(`−${money(amount)}`, 'spend');
        break;
      case 'crash':
        effects.burst('sparks', at.x, at.z, 0.8);
        ui.flash();
        break;
      case 'thud':
        effects.burst('dust', at.x, at.z, 0.3);
        ui.flash();
        break;
      default:
    }
    if (name === 'crash' || name === 'thud') at.kick?.(strength ?? 0.5);
  };
}

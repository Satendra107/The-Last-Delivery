/** The speedometer. The rest of the HUD is static markup in index.html. */
export function createHud(document) {
  const speed = document.getElementById('speed-value');
  let shown = '';

  return {
    setSpeed(metresPerSecond) {
      const text = String(Math.round(metresPerSecond * 3.6)).padStart(3, '0');
      if (text === shown) return; // avoid touching the DOM every frame
      shown = text;
      speed.textContent = text;
    },
  };
}

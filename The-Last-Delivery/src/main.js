const container = document.getElementById('app');
const status = document.getElementById('status');

function showStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

function failureMessage() {
  const webgl = document.createElement('canvas').getContext('webgl2');
  return webgl
    ? 'The game could not start. Reload the page; details are in the browser console.'
    : 'This game needs WebGL 2. Turn on hardware acceleration or try a current Chrome or Edge.';
}

showStatus('Loading Greywood…');

// Loaded on demand, so this small script can report a download that fails.
import('./game.js')
  .then(({ createGame }) => createGame({ container, showStatus }))
  .then((game) => game.start())
  .catch((error) => {
    console.error(error);
    showStatus(failureMessage());
  });

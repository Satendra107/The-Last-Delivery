import { createGame } from './game.js';

const container = document.getElementById('app');
const status = document.getElementById('status');

function showStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

createGame({ container, showStatus })
  .then((game) => game.start())
  .catch((error) => {
    console.error(error);
    showStatus('The game could not start. See the browser console for details.');
  });

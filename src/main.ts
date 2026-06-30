import './style.css';
import { getState, setRenderer } from './app';
import { renderSetupPlayers, renderSetupList, renderReviewList, renderListComplete } from './setup';
import { renderGame } from './game';

const app = document.getElementById('app')!;

function render(): void {
  const state = getState();
  switch (state.screen) {
    case 'setup-players':
      renderSetupPlayers(app, state);
      app.querySelector<HTMLInputElement>('#player-input')?.focus();
      break;
    case 'setup-list':
      renderSetupList(app, state);
      break;
    case 'review-list':
      renderReviewList(app, state);
      break;
    case 'game':
      renderGame(app, state);
      break;
    case 'list-complete':
      renderListComplete(app, state);
      break;
  }
}

setRenderer(render);
render();

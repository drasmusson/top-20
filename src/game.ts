import { getState, setState } from './app';
import { guessItem, missTurn, undoLast, pointsRemaining, selectPlayer, endList, resetSession, goToSetupList } from './state';
import { esc, showConfirm, showMenu } from './ui';
import type { AppState } from './types';

export function renderGame(app: HTMLElement, state: AppState): void {
  const list = state.currentList!;
  const guessedRanks = new Set(list.guesses.map(g => g.rank));
  const remaining = list.items.filter(i => !guessedRanks.has(i.rank));
  const guessed = list.guesses.slice().sort((a, b) => a.rank - b.rank);
  const ptsLeft = pointsRemaining(state);
  const hasSelected = !!list.selectedPlayer;
  const allDone = remaining.length === 0;

  const sortedPlayers = [...state.players].sort(
    (a, b) => (state.cumScores[b] ?? 0) - (state.cumScores[a] ?? 0)
  );
  const maxScore = sortedPlayers.length > 0 ? (state.cumScores[sortedPlayers[0]] ?? 0) : 0;

  app.innerHTML = `
    <div class="header">
      <button class="menu-btn" id="menu-open" aria-label="Menu">☰</button>
      <div class="header-center">
        <div class="header-title">${esc(list.title || 'Top 20')}</div>
        <div class="header-sub">${ptsLeft} pts left · ${remaining.length} item${remaining.length !== 1 ? 's' : ''} remaining</div>
      </div>
      <div style="width:40px;flex-shrink:0"></div>
    </div>

    <div class="game-scroll">
      <div class="section">
        <div class="section-label">Scores</div>
        <div class="leaderboard">
          ${sortedPlayers.map(p => `
            <div class="score-chip${(state.cumScores[p] ?? 0) === maxScore && maxScore > 0 ? ' leader' : ''}">
              <div class="score-name">${esc(p)}</div>
              <div class="score-val">${state.cumScores[p] ?? 0}</div>
            </div>
          `).join('')}
        </div>
      </div>

      ${allDone ? `
        <div class="section" style="text-align:center">
          <div style="font-size:1.8rem;margin-bottom:8px">🎉</div>
          <div style="font-weight:700;margin-bottom:4px">All items guessed!</div>
          <div style="color:var(--text-muted);font-size:0.88rem;margin-bottom:16px">Great round.</div>
          <button class="btn btn-primary" id="end-list-inline">End List →</button>
        </div>
      ` : `
        <div class="section">
          <div class="section-label">Who's guessing?</div>
          <div class="player-grid">
            ${state.players.map(p => `
              <button class="player-btn${list.selectedPlayer === p ? ' selected' : ''}" data-player="${esc(p)}">${esc(p)}</button>
            `).join('')}
          </div>
        </div>

        <div class="section">
          <div class="action-row">
            <button class="action-btn miss-btn" id="miss-btn" ${!hasSelected ? 'disabled' : ''}>✕ Miss</button>
            <button class="action-btn undo-btn" id="undo-btn" ${list.history.length === 0 ? 'disabled' : ''}>↩ Undo</button>
          </div>
        </div>

        <div class="section">
          <div class="section-label">Remaining (${remaining.length})</div>
          <div class="items-list">
            ${remaining.map(i => `
              <div class="item-row${hasSelected ? ' tappable' : ''}" data-rank="${i.rank}">
                <div class="item-rank">#${i.rank}</div>
                <div class="item-name">${esc(i.name)}</div>
                <div class="item-pts">${i.rank}pt</div>
              </div>
            `).join('')}
          </div>
        </div>
      `}

      ${guessed.length > 0 ? `
        <div class="section">
          <div class="section-label">Guessed (${guessed.length})</div>
          <div class="items-list">
            ${guessed.map(g => {
              const itemName = list.items.find(i => i.rank === g.rank)?.name ?? '';
              return `
                <div class="item-row guessed">
                  <div class="item-rank">#${g.rank}</div>
                  <div class="item-name struck">${esc(itemName)}</div>
                  <div class="item-player">${esc(g.player)}</div>
                  <div class="item-pts">${g.points}pt</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  app.querySelector('#menu-open')!.addEventListener('click', () => {
    showMenu([
      {
        label: 'End list',
        action: () => {
          const s = getState();
          const cur = s.currentList!;
          const rem = cur.items.filter(i => !cur.guesses.some(g => g.rank === i.rank));
          if (rem.length > 0) {
            showConfirm(
              'End list?',
              `${rem.length} item${rem.length !== 1 ? 's' : ''} still unguessed. End the list anyway?`,
              'End List',
              () => setState(endList(getState()))
            );
          } else {
            setState(endList(getState()));
          }
        },
      },
      {
        label: 'Reset session',
        danger: true,
        action: () => {
          showConfirm(
            'Reset session?',
            'This clears all players, scores, and lists. Cannot be undone.',
            'Reset',
            () => setState(resetSession()),
            true
          );
        },
      },
    ]);
  });

  app.querySelector('#end-list-inline')?.addEventListener('click', () => {
    setState(endList(getState()));
  });

  app.querySelector('#miss-btn')?.addEventListener('click', () => {
    setState(missTurn(getState()));
  });

  app.querySelector('#undo-btn')?.addEventListener('click', () => {
    setState(undoLast(getState()));
  });

  app.querySelectorAll<HTMLButtonElement>('.player-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setState(selectPlayer(getState(), btn.dataset.player!));
    });
  });

  app.querySelectorAll<HTMLElement>('.item-row.tappable').forEach(row => {
    row.addEventListener('click', () => {
      setState(guessItem(getState(), parseInt(row.dataset.rank!)));
    });
  });
}

// kept for setup.ts to reuse the menu reset action
export { resetSession, goToSetupList };

import { getState, setState } from './app';
import {
  addPlayer,
  removePlayer,
  startListReview,
  updateReviewItem,
  moveReviewItem,
  startGame,
  goToSetupList,
  resetSession,
  endList,
} from './state';
import { parseList } from './parser';
import { esc, showConfirm } from './ui';
import type { AppState } from './types';

export function renderSetupPlayers(app: HTMLElement, state: AppState): void {
  app.innerHTML = `
    <div class="header">
      <div style="width:40px;flex-shrink:0"></div>
      <div class="header-center">
        <div class="header-title">Top 20</div>
      </div>
      <div style="width:40px;flex-shrink:0"></div>
    </div>
    <div class="screen">
      <div class="form-group">
        <label class="form-label" for="player-input">Players</label>
        <div class="input-row">
          <input type="text" id="player-input" placeholder="Add player name…" autocomplete="off" autocorrect="off" />
          <button class="add-btn" id="add-player-btn">Add</button>
        </div>
      </div>
      ${state.players.length > 0 ? `
        <div class="player-list" id="player-list">
          ${state.players.map(p => `
            <div class="player-list-item">
              <span>${esc(p)}</span>
              <button class="remove-btn" data-player="${esc(p)}" aria-label="Remove ${esc(p)}">×</button>
            </div>
          `).join('')}
        </div>
      ` : `<div class="hint">Add at least one player to continue.</div>`}
      <div class="mt-auto">
        <button class="btn btn-primary" id="next-btn" ${state.players.length === 0 ? 'disabled' : ''}>
          Next →
        </button>
      </div>
    </div>
  `;

  const input = app.querySelector<HTMLInputElement>('#player-input')!;

  const doAdd = () => {
    const name = input.value.trim();
    if (!name) return;
    setState(addPlayer(getState(), name));
  };

  app.querySelector('#add-player-btn')!.addEventListener('click', doAdd);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') doAdd();
  });

  app.querySelectorAll<HTMLButtonElement>('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setState(removePlayer(getState(), btn.dataset.player!));
    });
  });

  app.querySelector('#next-btn')!.addEventListener('click', () => {
    setState({ ...getState(), screen: 'setup-list' });
  });
}

export function renderSetupList(app: HTMLElement, state: AppState): void {
  const listNum = state.completedLists.length + 1;
  app.innerHTML = `
    <div class="header">
      <div style="width:40px;flex-shrink:0"></div>
      <div class="header-center">
        <div class="header-title">New List</div>
      </div>
      <div style="width:40px;flex-shrink:0"></div>
    </div>
    <div class="screen">
      <div class="form-group">
        <label class="form-label" for="title-input">List title (optional)</label>
        <input type="text" id="title-input" placeholder="e.g. Tallest Mountains" autocorrect="off" />
      </div>
      <div class="form-group">
        <label class="form-label" for="list-input">Paste your list</label>
        <textarea id="list-input" placeholder="One item per line, top to bottom:&#10;&#10;Mount Everest&#10;K2&#10;Kangchenjunga&#10;…&#10;&#10;Or with rank prefixes:&#10;&#10;1. Mount Everest&#10;2. K2&#10;…"></textarea>
      </div>
      <div id="parse-error" style="color:var(--red);font-size:0.85rem;display:none"></div>
      <div class="mt-auto" style="display:flex;flex-direction:column;gap:10px">
        <button class="btn btn-primary" id="parse-btn">Parse List →</button>
        ${state.players.length > 0 ? `
          <button class="btn btn-ghost" id="back-players-btn">← Edit Players</button>
        ` : ''}
      </div>
    </div>
  `;

  app.querySelector('#parse-btn')!.addEventListener('click', () => {
    const titleInput = app.querySelector<HTMLInputElement>('#title-input')!;
    const listInput = app.querySelector<HTMLTextAreaElement>('#list-input')!;
    const errorEl = app.querySelector<HTMLElement>('#parse-error')!;
    const title = titleInput.value.trim() || `List ${listNum}`;
    const text = listInput.value.trim();

    if (!text) {
      errorEl.textContent = 'Please paste a list first.';
      errorEl.style.display = 'block';
      return;
    }

    const items = parseList(text);
    if (items.length === 0) {
      errorEl.textContent = 'Could not parse any items. Check the format and try again.';
      errorEl.style.display = 'block';
      return;
    }

    setState(startListReview(getState(), title, items));
  });

  app.querySelector('#back-players-btn')?.addEventListener('click', () => {
    setState({ ...getState(), screen: 'setup-players' });
  });
}

export function renderReviewList(app: HTMLElement, state: AppState): void {
  const list = state.currentList!;

  app.innerHTML = `
    <div class="header">
      <div style="width:40px;flex-shrink:0"></div>
      <div class="header-center">
        <div class="header-title">Review List</div>
        <div class="header-sub">${list.items.length} items · ${esc(list.title)}</div>
      </div>
      <div style="width:40px;flex-shrink:0"></div>
    </div>
    <div class="screen">
      <p class="hint">Edit names or reorder with ↑↓ if needed. Rank 1 = top item (fewest points).</p>
      <div id="review-items">
        ${list.items.map((item, i) => `
          <div class="review-item">
            <div class="review-rank">${item.rank}</div>
            <input class="review-input" type="text" data-idx="${i}" value="${esc(item.name)}" autocorrect="off" />
            <div class="review-arrows">
              <button class="arrow-btn" data-idx="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
              <button class="arrow-btn" data-idx="${i}" data-dir="1" ${i === list.items.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="mt-auto" style="display:flex;flex-direction:column;gap:10px">
        <button class="btn btn-primary" id="start-btn">Start Game →</button>
        <button class="btn btn-ghost" id="back-list-btn">← Back</button>
      </div>
    </div>
  `;

  // Track edits locally; only flush on action (avoids re-render-while-typing)
  const pendingNames = new Map<number, string>();

  app.querySelectorAll<HTMLInputElement>('.review-input').forEach(input => {
    input.addEventListener('input', () => {
      pendingNames.set(parseInt(input.dataset.idx!), input.value);
    });
  });

  const flushPending = (base: AppState): AppState => {
    let s = base;
    pendingNames.forEach((name, idx) => {
      const trimmed = name.trim();
      if (trimmed) s = updateReviewItem(s, idx, trimmed);
    });
    return s;
  };

  app.querySelectorAll<HTMLButtonElement>('.arrow-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx!);
      const dir = parseInt(btn.dataset.dir!) as -1 | 1;
      setState(moveReviewItem(flushPending(getState()), idx, dir));
    });
  });

  app.querySelector('#start-btn')!.addEventListener('click', () => {
    setState(startGame(flushPending(getState())));
  });

  app.querySelector('#back-list-btn')!.addEventListener('click', () => {
    setState({ ...getState(), screen: 'setup-list' });
  });
}

export function renderListComplete(app: HTMLElement, state: AppState): void {
  const lastList = state.completedLists[state.completedLists.length - 1];
  const sortedPlayers = [...state.players].sort(
    (a, b) => (state.cumScores[b] ?? 0) - (state.cumScores[a] ?? 0)
  );

  const thisRoundRows = lastList
    ? Object.entries(lastList.scores)
        .sort(([, a], [, b]) => b - a)
        .map(([p, s]) => `<tr><td>${esc(p)}</td><td>${s}</td></tr>`)
        .join('')
    : '';

  const overallRows = sortedPlayers
    .map(p => `<tr><td>${esc(p)}</td><td>${state.cumScores[p] ?? 0}</td></tr>`)
    .join('');

  app.innerHTML = `
    <div class="screen">
      <div class="complete-header">
        <div class="complete-title">List complete</div>
        <div class="complete-sub">${esc(lastList?.title ?? '')}</div>
      </div>

      ${thisRoundRows ? `
        <div class="card">
          <div class="card-label">This round</div>
          <table class="score-table">${thisRoundRows}</table>
        </div>
      ` : ''}

      <div class="card">
        <div class="card-label">Overall · ${state.completedLists.length} ${state.completedLists.length === 1 ? 'list' : 'lists'}</div>
        <table class="score-table">${overallRows}</table>
      </div>

      <div class="mt-auto" style="display:flex;flex-direction:column;gap:10px">
        <button class="btn btn-primary" id="next-list-btn">Next List →</button>
        <button class="btn btn-ghost" id="end-session-btn">End Session</button>
      </div>
    </div>
  `;

  app.querySelector('#next-list-btn')!.addEventListener('click', () => {
    setState(goToSetupList(getState()));
  });

  app.querySelector('#end-session-btn')!.addEventListener('click', () => {
    showConfirm(
      'End session?',
      'This clears all players, scores, and lists.',
      'End Session',
      () => setState(resetSession()),
      true
    );
  });
}

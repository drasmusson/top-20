import type { AppState, ActiveList, Guess, ListItem, CompletedList } from './types';

const STORAGE_KEY = 'top20_state';

export function createInitialState(): AppState {
  return {
    screen: 'setup-players',
    players: [],
    cumScores: {},
    completedLists: [],
    currentList: null,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {
    // corrupted storage — start fresh
  }
  return createInitialState();
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function addPlayer(state: AppState, name: string): AppState {
  const trimmed = name.trim();
  if (!trimmed || state.players.includes(trimmed)) return state;
  return {
    ...state,
    players: [...state.players, trimmed],
    cumScores: { ...state.cumScores, [trimmed]: state.cumScores[trimmed] ?? 0 },
  };
}

export function removePlayer(state: AppState, name: string): AppState {
  const players = state.players.filter(p => p !== name);
  const cumScores = { ...state.cumScores };
  delete cumScores[name];
  return { ...state, players, cumScores };
}

export function goToSetupList(state: AppState): AppState {
  return { ...state, screen: 'setup-list', currentList: null };
}

export function startListReview(state: AppState, title: string, items: ListItem[]): AppState {
  const list: ActiveList = {
    title,
    items,
    guesses: [],
    history: [],
    selectedPlayer: null,
  };
  return { ...state, screen: 'review-list', currentList: list };
}

export function updateReviewItem(state: AppState, index: number, name: string): AppState {
  if (!state.currentList) return state;
  const items = state.currentList.items.map((item, i) =>
    i === index ? { ...item, name } : item
  );
  return { ...state, currentList: { ...state.currentList, items } };
}

export function moveReviewItem(state: AppState, index: number, direction: -1 | 1): AppState {
  if (!state.currentList) return state;
  const items = [...state.currentList.items];
  const target = index + direction;
  if (target < 0 || target >= items.length) return state;
  [items[index], items[target]] = [items[target], items[index]];
  const reranked = items.map((item, i) => ({ ...item, rank: i + 1 }));
  return { ...state, currentList: { ...state.currentList, items: reranked } };
}

export function startGame(state: AppState): AppState {
  return { ...state, screen: 'game' };
}

export function selectPlayer(state: AppState, player: string): AppState {
  if (!state.currentList) return state;
  const selected = state.currentList.selectedPlayer === player ? null : player;
  return {
    ...state,
    currentList: { ...state.currentList, selectedPlayer: selected },
  };
}

export function guessItem(state: AppState, rank: number): AppState {
  const list = state.currentList;
  if (!list || !list.selectedPlayer) return state;
  if (list.guesses.some(g => g.rank === rank)) return state;

  const player = list.selectedPlayer;
  const guess: Guess = { rank, player, points: rank };
  const cumScores = {
    ...state.cumScores,
    [player]: (state.cumScores[player] ?? 0) + rank,
  };

  return {
    ...state,
    cumScores,
    currentList: {
      ...list,
      guesses: [...list.guesses, guess],
      history: [...list.history, guess],
      selectedPlayer: null,
    },
  };
}

export function missTurn(state: AppState): AppState {
  if (!state.currentList?.selectedPlayer) return state;
  return {
    ...state,
    currentList: { ...state.currentList, selectedPlayer: null },
  };
}

export function undoLast(state: AppState): AppState {
  const list = state.currentList;
  if (!list || list.history.length === 0) return state;

  const last = list.history[list.history.length - 1];
  const history = list.history.slice(0, -1);
  const guesses = list.guesses.filter(g => g.rank !== last.rank);
  const cumScores = {
    ...state.cumScores,
    [last.player]: (state.cumScores[last.player] ?? 0) - last.points,
  };

  return {
    ...state,
    cumScores,
    currentList: { ...list, guesses, history },
  };
}

export function pointsRemaining(state: AppState): number {
  const list = state.currentList;
  if (!list) return 0;
  return list.items
    .filter(i => !list.guesses.some(g => g.rank === i.rank))
    .reduce((sum, i) => sum + i.rank, 0);
}

export function endList(state: AppState): AppState {
  const list = state.currentList;
  if (!list) return state;

  const scores: Record<string, number> = {};
  for (const g of list.guesses) {
    scores[g.player] = (scores[g.player] ?? 0) + g.points;
  }
  const completed: CompletedList = { title: list.title, scores };

  return {
    ...state,
    screen: 'list-complete',
    completedLists: [...state.completedLists, completed],
    currentList: null,
  };
}

export function resetSession(): AppState {
  return createInitialState();
}

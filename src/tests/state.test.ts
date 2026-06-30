import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  addPlayer,
  removePlayer,
  startListReview,
  startGame,
  selectPlayer,
  guessItem,
  missTurn,
  undoLast,
  pointsRemaining,
  endList,
  updateReviewItem,
  moveReviewItem,
  resetSession,
} from '../state';
import type { AppState, ListItem } from '../types';

const ITEMS: ListItem[] = [
  { rank: 1, name: 'Everest' },
  { rank: 2, name: 'K2' },
  { rank: 3, name: 'Kangchenjunga' },
];

function withActiveList(players = ['Alice', 'Bob']): AppState {
  let s = createInitialState();
  for (const p of players) s = addPlayer(s, p);
  s = startListReview(s, 'Mountains', ITEMS);
  return startGame(s);
}

describe('addPlayer', () => {
  it('adds a player and initialises score to 0', () => {
    const s = addPlayer(createInitialState(), 'Alice');
    expect(s.players).toContain('Alice');
    expect(s.cumScores['Alice']).toBe(0);
  });

  it('ignores duplicate names', () => {
    let s = addPlayer(createInitialState(), 'Alice');
    s = addPlayer(s, 'Alice');
    expect(s.players.filter(p => p === 'Alice')).toHaveLength(1);
  });

  it('ignores blank names', () => {
    const s = addPlayer(createInitialState(), '   ');
    expect(s.players).toHaveLength(0);
  });
});

describe('removePlayer', () => {
  it('removes the player and their score', () => {
    let s = addPlayer(createInitialState(), 'Alice');
    s = addPlayer(s, 'Bob');
    s = removePlayer(s, 'Alice');
    expect(s.players).not.toContain('Alice');
    expect(s.cumScores['Alice']).toBeUndefined();
    expect(s.players).toContain('Bob');
  });
});

describe('guessItem', () => {
  it('moves item to guessed and adds points to player', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 3);

    expect(s.currentList!.guesses).toHaveLength(1);
    expect(s.currentList!.guesses[0]).toEqual({ rank: 3, player: 'Alice', points: 3 });
    expect(s.cumScores['Alice']).toBe(3);
  });

  it('deselects player after guess', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    expect(s.currentList!.selectedPlayer).toBeNull();
  });

  it('does nothing if no player is selected', () => {
    const s = withActiveList();
    const after = guessItem(s, 1);
    expect(after.currentList!.guesses).toHaveLength(0);
  });

  it('does nothing if item already guessed', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    s = selectPlayer(s, 'Bob');
    const after = guessItem(s, 1);
    expect(after.currentList!.guesses).toHaveLength(1);
  });

  it('accumulates points across multiple guesses', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 2);
    expect(s.cumScores['Alice']).toBe(3);
  });
});

describe('missTurn', () => {
  it('deselects player without recording a guess', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = missTurn(s);
    expect(s.currentList!.guesses).toHaveLength(0);
    expect(s.currentList!.selectedPlayer).toBeNull();
    expect(s.cumScores['Alice']).toBe(0);
  });

  it('does nothing if no player selected', () => {
    const s = withActiveList();
    const after = missTurn(s);
    expect(after).toEqual(s);
  });
});

describe('undoLast', () => {
  it('reverses the last guess and deducts points', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 2);
    s = undoLast(s);

    expect(s.currentList!.guesses).toHaveLength(0);
    expect(s.currentList!.history).toHaveLength(0);
    expect(s.cumScores['Alice']).toBe(0);
  });

  it('only undoes one step at a time', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    s = selectPlayer(s, 'Bob');
    s = guessItem(s, 2);
    s = undoLast(s);

    expect(s.currentList!.guesses).toHaveLength(1);
    expect(s.currentList!.guesses[0].rank).toBe(1);
    expect(s.cumScores['Bob']).toBe(0);
    expect(s.cumScores['Alice']).toBe(1);
  });

  it('is a no-op when history is empty', () => {
    const s = withActiveList();
    const after = undoLast(s);
    expect(after).toEqual(s);
  });
});

describe('pointsRemaining', () => {
  it('returns total of all ranks when nothing guessed', () => {
    const s = withActiveList();
    // ranks 1+2+3 = 6
    expect(pointsRemaining(s)).toBe(6);
  });

  it('subtracts guessed item ranks', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    expect(pointsRemaining(s)).toBe(5);
  });

  it('returns 0 when all items guessed', () => {
    let s = withActiveList();
    for (const rank of [1, 2, 3]) {
      s = selectPlayer(s, 'Alice');
      s = guessItem(s, rank);
    }
    expect(pointsRemaining(s)).toBe(0);
  });

  it('returns 0 with no active list', () => {
    expect(pointsRemaining(createInitialState())).toBe(0);
  });
});

describe('endList', () => {
  it('moves to list-complete screen and clears currentList', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    s = endList(s);

    expect(s.screen).toBe('list-complete');
    expect(s.currentList).toBeNull();
    expect(s.completedLists).toHaveLength(1);
    expect(s.completedLists[0].title).toBe('Mountains');
  });

  it('preserves cumScores across endList', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 2);
    s = endList(s);
    expect(s.cumScores['Alice']).toBe(2);
  });

  it('records per-list scores in completedLists', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 3);
    s = selectPlayer(s, 'Bob');
    s = guessItem(s, 1);
    s = endList(s);

    const scores = s.completedLists[0].scores;
    expect(scores['Alice']).toBe(3);
    expect(scores['Bob']).toBe(1);
  });
});

describe('updateReviewItem', () => {
  it('updates the name at the given index', () => {
    let s = createInitialState();
    s = addPlayer(s, 'Alice');
    s = startListReview(s, 'Test', ITEMS);
    s = updateReviewItem(s, 1, 'Updated K2');
    expect(s.currentList!.items[1].name).toBe('Updated K2');
    expect(s.currentList!.items[0].name).toBe('Everest');
  });
});

describe('moveReviewItem', () => {
  it('swaps adjacent items and reassigns ranks', () => {
    let s = createInitialState();
    s = addPlayer(s, 'Alice');
    s = startListReview(s, 'Test', ITEMS);
    s = moveReviewItem(s, 0, 1);

    const items = s.currentList!.items;
    expect(items[0].name).toBe('K2');
    expect(items[0].rank).toBe(1);
    expect(items[1].name).toBe('Everest');
    expect(items[1].rank).toBe(2);
  });

  it('does nothing when moving past the end', () => {
    let s = createInitialState();
    s = addPlayer(s, 'Alice');
    s = startListReview(s, 'Test', ITEMS);
    const before = s.currentList!.items.map(i => i.name);
    s = moveReviewItem(s, 2, 1);
    expect(s.currentList!.items.map(i => i.name)).toEqual(before);
  });
});

describe('selectPlayer', () => {
  it('selects a player', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    expect(s.currentList!.selectedPlayer).toBe('Alice');
  });

  it('deselects when same player tapped again', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = selectPlayer(s, 'Alice');
    expect(s.currentList!.selectedPlayer).toBeNull();
  });

  it('switches selection to new player', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = selectPlayer(s, 'Bob');
    expect(s.currentList!.selectedPlayer).toBe('Bob');
  });
});

describe('resetSession', () => {
  it('returns initial state', () => {
    let s = withActiveList();
    s = selectPlayer(s, 'Alice');
    s = guessItem(s, 1);
    const reset = resetSession();
    expect(reset.players).toHaveLength(0);
    expect(reset.cumScores).toEqual({});
    expect(reset.screen).toBe('setup-players');
  });
});

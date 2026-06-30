export interface ListItem {
  rank: number;
  name: string;
}

export interface Guess {
  rank: number;
  player: string;
  points: number;
}

export interface CompletedList {
  title: string;
  scores: Record<string, number>;
}

export interface ActiveList {
  title: string;
  items: ListItem[];
  guesses: Guess[];
  history: Guess[];
  selectedPlayer: string | null;
}

export type Screen = 'setup-players' | 'setup-list' | 'review-list' | 'game' | 'list-complete';

export interface AppState {
  screen: Screen;
  players: string[];
  cumScores: Record<string, number>;
  completedLists: CompletedList[];
  currentList: ActiveList | null;
}

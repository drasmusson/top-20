# Top 20

A mobile-friendly, offline-first companion app for the Top 20 trivia game. The Game Master runs it on their phone — no internet connection needed during gameplay.

## Game rules

One person (the GM) knows a ranked top-20 list. Players take turns guessing items. A correct guess scores **points equal to the item's rank** (rank 1 = 1 pt, rank 20 = 20 pts). A wrong guess scores 0. The GM taps items to mark them as guessed or marks a turn as a miss.

## Commands

```bash
npm install        # install deps (first time)
npm run dev        # dev server at http://localhost:5173
npm run build      # produces dist/index.html — single self-contained file
npm test           # run tests once
npm run test:watch # watch mode
```

The build output (`dist/index.html`) has all JS and CSS inlined — it can be AirDropped to a phone or transferred via USB and opened in any browser without a server.

## Tech stack

- **Vite 5** + **TypeScript** — build tooling
- **vite-plugin-singlefile** — inlines everything into one HTML file for offline transfer
- **Vitest** — unit tests (co-located config in vite.config.ts)
- No runtime framework — vanilla DOM with `innerHTML` rendering

## Architecture

### State management

All state lives in a single `AppState` object (`src/types.ts`). The flow for every action:

1. Event handler calls a **pure mutation** from `src/state.ts` (e.g. `guessItem(state, rank)`)
2. Passes result to `setState()` in `src/app.ts`
3. `setState` writes to `localStorage` and triggers a full re-render

Event handlers always call `getState()` for a fresh snapshot rather than closing over the state at render time — this prevents stale-closure bugs when multiple events fire in sequence (e.g. input blur followed immediately by button click).

### Key files

| File | Purpose |
|------|---------|
| `src/types.ts` | `AppState`, `ActiveList`, `Guess`, `ListItem`, `CompletedList` interfaces |
| `src/state.ts` | Pure mutation functions — no side effects, fully unit-testable |
| `src/parser.ts` | Parses pasted list text; handles plain lines and `1.`/`1)` prefixes |
| `src/app.ts` | Singleton state holder; `getState` / `setState` / `setRenderer` |
| `src/main.ts` | Bootstrap; maps `state.screen` to the right render function |
| `src/game.ts` | Game screen (player selection, items, miss/undo, end-list menu) |
| `src/setup.ts` | All other screens: player setup, list input, review, list-complete |
| `src/ui.ts` | Shared helpers: `esc()`, `showConfirm()`, `showMenu()` |
| `src/style.css` | All styles — dark theme, CSS custom properties, mobile-first |

### Screen flow

```
setup-players → setup-list → review-list → game → list-complete
                    ↑                                    │
                    └────────── Next List ───────────────┘
                    ↑
             (reset) → setup-players
```

### Scoring

- `points = rank` for a correct guess (rank 1 = 1 pt, rank 20 = 20 pts)
- `cumScores` accumulates across all lists in the session
- Undo reverses the last guess and its points; undo is scoped to the current list only

### Review screen

The review screen lets the GM fix item names and reorder items before the game starts. Edits are tracked locally (`pendingNames` map) and flushed to state only when an arrow button or "Start" is clicked — this avoids re-rendering while the user types.

## Tests

`src/tests/parser.test.ts` — parser edge cases (plain lists, numbered lists, blank lines, sorting)  
`src/tests/state.test.ts` — all state mutations (guessing, miss, undo, scoring, end-list, reset)

Tests import directly from `src/state.ts` and `src/parser.ts` — no DOM or localStorage needed. Environment is `node` (set in `vite.config.ts`).

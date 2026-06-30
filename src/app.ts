import type { AppState } from './types';
import { loadState, saveState } from './state';

let _state: AppState = loadState();
let _render: (() => void) | null = null;

export function getState(): AppState {
  return _state;
}

export function setState(newState: AppState): void {
  _state = newState;
  saveState(_state);
  _render?.();
}

export function setRenderer(fn: () => void): void {
  _render = fn;
}

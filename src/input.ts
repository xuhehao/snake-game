import type { Direction } from './game';

export interface InputHandlers {
  onTurn: (dir: Direction) => void;
  onStartOrPause: () => void;
  onReset: () => void;
}

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

export function attachInput(target: Window, handlers: InputHandlers): () => void {
  const listener = (event: KeyboardEvent) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    const direction = DIRECTION_KEYS[key];
    if (direction) {
      event.preventDefault();
      if (!event.repeat) handlers.onTurn(direction);
      return;
    }

    if (key === ' ') {
      event.preventDefault();
      if (!event.repeat) handlers.onStartOrPause();
      return;
    }

    if (key === 'r') {
      event.preventDefault();
      if (!event.repeat) handlers.onReset();
    }
  };

  target.addEventListener('keydown', listener);
  return () => target.removeEventListener('keydown', listener);
}

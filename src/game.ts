export const GRID = 20;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type Phase = 'idle' | 'running' | 'paused' | 'gameover';

export interface Point {
  x: number;
  y: number;
}

export interface GameState {
  snake: Point[];
  food: Point;
  poison: Point | null;
  dir: Direction;
  nextDir: Direction;
  score: number;
  phase: Phase;
}

export type Rng = () => number;

const INITIAL_LENGTH = 3;
const BASE_INTERVAL_MS = 200;
const STEP_MS = 8;
const MIN_INTERVAL_MS = 80;
const POISON_CHANCE = 0.15;

const VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function keyOf(point: Point): string {
  return `${point.x},${point.y}`;
}

function spawnFood(snake: Point[], rng: Rng, extraExcluded: Point[] = []): Point | null {
  const occupied = new Set([...snake, ...extraExcluded].map(keyOf));
  const empty: Point[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
    }
  }
  if (empty.length === 0) return null;
  const index = Math.min(empty.length - 1, Math.floor(rng() * empty.length));
  return empty[index];
}

function rollPoison(snake: Point[], food: Point, rng: Rng): Point | null {
  if (snake.length <= INITIAL_LENGTH) return null;
  if (rng() >= POISON_CHANCE) return null;
  return spawnFood(snake, rng, [food]);
}

export function createGame(rng: Rng = Math.random): GameState {
  const snake: Point[] = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  return {
    snake,
    food: spawnFood(snake, rng) ?? { x: 0, y: 0 },
    poison: null,
    dir: 'right',
    nextDir: 'right',
    score: 0,
    phase: 'idle',
  };
}

export function start(state: GameState): GameState {
  return state.phase === 'idle' ? { ...state, phase: 'running' } : state;
}

export function togglePause(state: GameState): GameState {
  if (state.phase === 'running') return { ...state, phase: 'paused' };
  if (state.phase === 'paused') return { ...state, phase: 'running' };
  return state;
}

export function turn(state: GameState, dir: Direction): GameState {
  if (state.phase !== 'running') return state;
  const current = VECTORS[state.dir];
  const next = VECTORS[dir];
  if (current.x + next.x === 0 && current.y + next.y === 0) return state;
  if (dir === state.dir || dir === state.nextDir) return state;
  return { ...state, nextDir: dir };
}

export function tick(state: GameState, rng: Rng = Math.random): GameState {
  if (state.phase !== 'running') return state;

  const dir = state.nextDir;
  const head = state.snake[0];
  const vector = VECTORS[dir];
  const newHead: Point = { x: head.x + vector.x, y: head.y + vector.y };

  if (newHead.x < 0 || newHead.x >= GRID || newHead.y < 0 || newHead.y >= GRID) {
    return { ...state, dir, phase: 'gameover' };
  }

  const eatingPoison = state.poison !== null && samePoint(newHead, state.poison);
  if (eatingPoison) {
    const snake =
      state.snake.length > INITIAL_LENGTH
        ? [newHead, ...state.snake.slice(0, -2)]
        : [newHead, ...state.snake.slice(0, -1)];
    return {
      ...state,
      dir,
      snake,
      poison: null,
      score: Math.max(0, state.score - 1),
    };
  }

  const eating = samePoint(newHead, state.food);
  const bodyToCheck = eating ? state.snake : state.snake.slice(0, -1);
  if (bodyToCheck.some((p) => samePoint(p, newHead))) {
    return { ...state, dir, phase: 'gameover' };
  }

  if (eating) {
    const snake = [newHead, ...state.snake];
    const food = spawnFood(snake, rng);
    if (food === null) {
      return { ...state, dir, snake, food: newHead, score: state.score + 1, phase: 'gameover' };
    }
    const poison = state.poison ?? rollPoison(snake, food, rng);
    return { ...state, dir, snake, food, poison, score: state.score + 1 };
  }

  const snake = [newHead, ...state.snake.slice(0, -1)];
  return { ...state, dir, snake };
}

export function reset(_state: GameState, rng: Rng = Math.random): GameState {
  return createGame(rng);
}

export function intervalFor(snakeLength: number): number {
  const growth = Math.max(0, snakeLength - INITIAL_LENGTH);
  return Math.max(MIN_INTERVAL_MS, BASE_INTERVAL_MS - growth * STEP_MS);
}

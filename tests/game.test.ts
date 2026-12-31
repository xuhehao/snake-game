import { describe, expect, it } from 'vitest';
import {
  createGame,
  GRID,
  intervalFor,
  reset,
  start,
  tick,
  togglePause,
  turn,
  type GameState,
  type Point,
} from '../src/game';

const zeroRng = () => 0;

function runningState(overrides: Partial<GameState> = {}): GameState {
  return { ...start(createGame(zeroRng)), ...overrides };
}

function isOnSnake(point: Point, snake: Point[]): boolean {
  return snake.some((p) => p.x === point.x && p.y === point.y);
}

function sequenceRng(values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

describe('createGame', () => {
  it('starts idle with a snake of length 3 heading right', () => {
    const state = createGame(zeroRng);

    expect(state.phase).toBe('idle');
    expect(state.score).toBe(0);
    expect(state.dir).toBe('right');
    expect(state.snake).toHaveLength(3);
    expect(state.snake[0]).toEqual({ x: 10, y: 10 });
  });

  it('places food on an empty cell inside the grid', () => {
    for (const rngValue of [0, 0.25, 0.5, 0.75, 0.999]) {
      const state = createGame(() => rngValue);
      const food = state.food;

      expect(food.x).toBeGreaterThanOrEqual(0);
      expect(food.x).toBeLessThan(GRID);
      expect(food.y).toBeGreaterThanOrEqual(0);
      expect(food.y).toBeLessThan(GRID);
      expect(isOnSnake(food, state.snake)).toBe(false);
    }
  });

  it('is deterministic for a fixed rng', () => {
    expect(createGame(zeroRng).food).toEqual({ x: 0, y: 0 });
  });
});

describe('start', () => {
  it('moves idle to running', () => {
    expect(start(createGame(zeroRng)).phase).toBe('running');
  });

  it('does nothing when already running or gameover', () => {
    const running = runningState();
    expect(start(running)).toBe(running);

    const gameover = { ...running, phase: 'gameover' as const };
    expect(start(gameover)).toBe(gameover);
  });
});

describe('tick', () => {
  it('does not move while idle or paused', () => {
    const idle = createGame(zeroRng);
    expect(tick(idle, zeroRng)).toBe(idle);

    const paused = togglePause(runningState());
    expect(tick(paused, zeroRng)).toBe(paused);
  });

  it('moves the head one cell in the current direction and drops the tail', () => {
    const next = tick(runningState(), zeroRng);

    expect(next.phase).toBe('running');
    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
    ]);
    expect(next.score).toBe(0);
  });

  it('grows and scores when eating food', () => {
    const state = runningState({ food: { x: 11, y: 10 } });
    const next = tick(state, zeroRng);

    expect(next.snake).toHaveLength(4);
    expect(next.snake[0]).toEqual({ x: 11, y: 10 });
    expect(next.score).toBe(1);
    expect(isOnSnake(next.food, next.snake)).toBe(false);
    expect(next.phase).toBe('running');
  });

  it('ends the game on wall collision', () => {
    const state = runningState({
      snake: [
        { x: 19, y: 10 },
        { x: 18, y: 10 },
        { x: 17, y: 10 },
      ],
    });

    expect(tick(state, zeroRng).phase).toBe('gameover');
  });

  it('ends the game on self collision', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 4 },
      { x: 6, y: 4 },
    ];
    const state = runningState({ snake, dir: 'up', nextDir: 'up' });

    expect(tick(state, zeroRng).phase).toBe('gameover');
  });

  it('allows moving into the cell the tail is leaving', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 },
      { x: 4, y: 5 },
    ];
    const state = runningState({ snake, dir: 'left', nextDir: 'left' });
    const next = tick(state, zeroRng);

    expect(next.phase).toBe('running');
    expect(next.snake).toHaveLength(6);
    expect(next.snake[0]).toEqual({ x: 4, y: 5 });
  });

  it('ends the game when the snake fills the board', () => {
    const snake: Point[] = [];
    for (let x = 0; x < GRID; x++) {
      if (x % 2 === 0) {
        for (let y = 1; y < GRID; y++) snake.push({ x, y });
      } else {
        for (let y = GRID - 1; y >= 1; y--) snake.push({ x, y });
      }
    }
    snake.push({ x: GRID - 1, y: 0 });
    for (let x = GRID - 2; x >= 1; x--) snake.push({ x, y: 0 });

    const state = runningState({
      snake,
      food: { x: 0, y: 0 },
      dir: 'up',
      nextDir: 'up',
    });
    const next = tick(state, zeroRng);

    expect(state.snake).toHaveLength(GRID * GRID - 1);
    expect(next.phase).toBe('gameover');
    expect(next.score).toBe(1);
  });
});

describe('turn', () => {
  it('sets nextDir and takes effect on the next tick', () => {
    const turned = turn(runningState(), 'up');

    expect(turned.nextDir).toBe('up');
    expect(turned.dir).toBe('right');
    expect(tick(turned, zeroRng).snake[0]).toEqual({ x: 10, y: 9 });
  });

  it('ignores 180-degree reversals', () => {
    const turned = turn(runningState(), 'left');

    expect(turned.nextDir).toBe('right');
  });

  it('rejects a second quick key that would reverse the current direction', () => {
    const first = turn(runningState(), 'up');
    const second = turn(first, 'left');

    expect(second.nextDir).toBe('up');
  });

  it('does nothing when not running', () => {
    const idle = createGame(zeroRng);
    expect(turn(idle, 'up')).toBe(idle);

    const paused = togglePause(runningState());
    expect(turn(paused, 'up')).toBe(paused);

    const gameover = { ...runningState(), phase: 'gameover' as const };
    expect(turn(gameover, 'up')).toBe(gameover);
  });
});

describe('togglePause', () => {
  it('switches between running and paused', () => {
    const paused = togglePause(runningState());
    expect(paused.phase).toBe('paused');
    expect(togglePause(paused).phase).toBe('running');
  });

  it('does nothing from idle or gameover', () => {
    const idle = createGame(zeroRng);
    expect(togglePause(idle)).toBe(idle);

    const gameover = { ...runningState(), phase: 'gameover' as const };
    expect(togglePause(gameover)).toBe(gameover);
  });
});

describe('reset', () => {
  it('returns a fresh idle game', () => {
    const played = tick(runningState({ food: { x: 11, y: 10 } }), zeroRng);
    const fresh = reset(played, zeroRng);

    expect(fresh.phase).toBe('idle');
    expect(fresh.score).toBe(0);
    expect(fresh.snake).toHaveLength(3);
    expect(fresh.snake[0]).toEqual({ x: 10, y: 10 });
    expect(fresh.food).toEqual({ x: 0, y: 0 });
  });
});

describe('intervalFor', () => {
  it('speeds up as the snake grows and stops at the floor', () => {
    expect(intervalFor(3)).toBe(200);
    expect(intervalFor(4)).toBe(192);
    expect(intervalFor(10)).toBe(144);
    expect(intervalFor(18)).toBe(80);
    expect(intervalFor(100)).toBe(80);
  });
});

describe('poison', () => {
  it('starts with no poison on the board', () => {
    expect(createGame(zeroRng).poison).toBeNull();
  });

  it('spawns poison with 15% chance after eating food', () => {
    const state = runningState({ food: { x: 11, y: 10 } });
    // rng calls: food placement (0), poison roll (0.1 < 0.15), poison placement (0)
    const next = tick(state, sequenceRng([0, 0.1, 0]));

    expect(next.poison).not.toBeNull();
    expect(next.poison).not.toEqual(next.food);
    expect(isOnSnake(next.poison as Point, next.snake)).toBe(false);
  });

  it('does not spawn poison when the roll is at or above 15%', () => {
    const state = runningState({ food: { x: 11, y: 10 } });
    const next = tick(state, sequenceRng([0, 0.15]));

    expect(next.poison).toBeNull();
  });

  it('keeps an existing poison and does not spawn another', () => {
    const existing = { x: 2, y: 2 };
    const state = runningState({ food: { x: 11, y: 10 }, poison: existing });
    const next = tick(state, zeroRng);

    expect(next.poison).toEqual(existing);
  });

  it('shrinks the snake and loses one point when eaten', () => {
    const state = runningState({
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
        { x: 7, y: 10 },
      ],
      food: { x: 0, y: 0 },
      poison: { x: 11, y: 10 },
      score: 2,
    });
    const next = tick(state, zeroRng);

    expect(next.phase).toBe('running');
    expect(next.snake).toEqual([
      { x: 11, y: 10 },
      { x: 10, y: 10 },
      { x: 9, y: 10 },
    ]);
    expect(next.score).toBe(1);
    expect(next.poison).toBeNull();
  });

  it('never shrinks the snake below length 3', () => {
    const state = runningState({
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ],
      food: { x: 0, y: 0 },
      poison: { x: 11, y: 10 },
      score: 5,
    });
    const next = tick(state, zeroRng);

    expect(next.snake).toHaveLength(3);
    expect(next.snake[0]).toEqual({ x: 11, y: 10 });
    expect(next.score).toBe(4);
    expect(next.phase).toBe('running');
  });

  it('never drops the score below zero', () => {
    const state = runningState({
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
        { x: 7, y: 10 },
      ],
      food: { x: 0, y: 0 },
      poison: { x: 11, y: 10 },
      score: 0,
    });
    const next = tick(state, zeroRng);

    expect(next.snake).toHaveLength(3);
    expect(next.score).toBe(0);
  });
});

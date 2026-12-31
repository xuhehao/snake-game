import './style.css';
import {
  createGame,
  intervalFor,
  reset,
  start,
  tick,
  togglePause,
  turn,
  type GameState,
} from './game';
import { attachInput } from './input';
import { createRenderer } from './render';
import { getHighScore, setHighScore } from './storage';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`页面缺少元素: ${selector}`);
  return element;
}

const canvas = requireElement<HTMLCanvasElement>('#game');
const scoreEl = requireElement<HTMLElement>('#score');
const highScoreEl = requireElement<HTMLElement>('#high-score');

const render = createRenderer(canvas);

let game: GameState = createGame();
let highScore = getHighScore();
let lastTime = 0;
let accumulator = 0;

function syncHighScore(): void {
  if (game.score > highScore) {
    highScore = game.score;
    setHighScore(highScore);
  }
}

function draw(): void {
  render(game);
  scoreEl.textContent = `分数: ${game.score}`;
  highScoreEl.textContent = `最高: ${highScore}`;
}

attachInput(window, {
  onTurn: (dir) => {
    game = turn(game, dir);
  },
  onStartOrPause: () => {
    if (game.phase === 'idle') game = start(game);
    else if (game.phase === 'running' || game.phase === 'paused') game = togglePause(game);
  },
  onReset: () => {
    game = start(reset(game));
    accumulator = 0;
  },
});

function frame(time: number): void {
  const delta = lastTime === 0 ? 0 : time - lastTime;
  lastTime = time;

  if (game.phase === 'running') {
    accumulator += delta;
    while (accumulator >= intervalFor(game.snake.length) && game.phase === 'running') {
      accumulator -= intervalFor(game.snake.length);
      game = tick(game);
      syncHighScore();
    }
  } else {
    accumulator = 0;
  }

  draw();
  requestAnimationFrame(frame);
}

draw();
requestAnimationFrame(frame);

import { GRID, type GameState } from './game';

export const CELL = 20;
export const BOARD_SIZE = GRID * CELL;

const COLORS = {
  background: '#0f172a',
  grid: '#1e293b',
  snakeBody: '#38bdf8',
  snakeHead: '#7dd3fc',
  food: '#f87171',
  poison: '#a78bfa',
  overlay: 'rgba(15, 23, 42, 0.72)',
  text: '#e2e8f0',
};

const MESSAGES: Record<GameState['phase'], string | null> = {
  idle: '按 空格 开始',
  running: null,
  paused: '已暂停 · 空格继续',
  gameover: '游戏结束 · R 重新开始',
};

export type Renderer = (state: GameState) => void;

function drawCell(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  const padding = 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x * CELL + padding, y * CELL + padding, CELL - padding * 2, CELL - padding * 2, 4);
  ctx.fill();
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D');

  return (state: GameState) => {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      const offset = i * CELL + 0.5;
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset, BOARD_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, offset);
      ctx.lineTo(BOARD_SIZE, offset);
      ctx.stroke();
    }

    if (state.phase !== 'gameover') {
      drawCell(ctx, state.food.x, state.food.y, COLORS.food);
      if (state.poison) drawCell(ctx, state.poison.x, state.poison.y, COLORS.poison);
    }

    for (let i = state.snake.length - 1; i >= 0; i--) {
      const segment = state.snake[i];
      drawCell(ctx, segment.x, segment.y, i === 0 ? COLORS.snakeHead : COLORS.snakeBody);
    }

    const message = MESSAGES[state.phase];
    if (message) {
      ctx.fillStyle = COLORS.overlay;
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(message, BOARD_SIZE / 2, BOARD_SIZE / 2);
    }
  };
}

export type SnakeDirection = 'up' | 'down' | 'left' | 'right';

export interface GridPoint {
  x: number;
  y: number;
}

export interface SnakeFood extends GridPoint {
  color: '#f59e0b' | '#f43f5e';
}

export const SNAKE_GRID_SIZE = 18;
export const SNAKE_HIGH_SCORE_KEY = 'finalido_snake_high_score';
export const SNAKE_INITIAL_TICK_MS = 145;
export const SNAKE_MIN_TICK_MS = 80;
export const BREAK_NUDGE_SECONDS = 300; // 05:00

const OPPOSITE: Record<SnakeDirection, SnakeDirection> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export function createInitialSnake(gridSize = SNAKE_GRID_SIZE): GridPoint[] {
  const mid = Math.floor(gridSize / 2);
  return [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
}

export function getTickIntervalMs(score: number): number {
  const steps = Math.floor(Math.max(0, score) / 5);
  return Math.max(SNAKE_MIN_TICK_MS, SNAKE_INITIAL_TICK_MS - steps * 10);
}

export function formatBreakTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isOppositeDirection(a: SnakeDirection, b: SnakeDirection): boolean {
  return OPPOSITE[a] === b;
}

/**
 * Buffers up to 2 valid turns relative to the last queued direction so rapid
 * key taps (e.g., Up then Left while moving Right) turn cleanly without ever
 * reversing 180 degrees into the snake's own body on the same tick.
 */
export function enqueueDirection(
  currentDirection: SnakeDirection,
  queue: readonly SnakeDirection[],
  nextDirection: SnakeDirection
): SnakeDirection[] {
  const reference = queue.length > 0 ? queue[queue.length - 1] : currentDirection;
  if (nextDirection === reference || isOppositeDirection(reference, nextDirection)) {
    return [...queue];
  }
  if (queue.length >= 2) {
    return [...queue];
  }
  return [...queue, nextDirection];
}

export function spawnFoodOnFreeTile(
  snake: readonly GridPoint[],
  gridSize = SNAKE_GRID_SIZE,
  rng: () => number = Math.random
): SnakeFood | null {
  const occupied = new Set(snake.map((seg) => `${seg.x},${seg.y}`));
  const freeCells: GridPoint[] = [];
  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (!occupied.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (freeCells.length === 0) return null;
  const idx = Math.min(freeCells.length - 1, Math.max(0, Math.floor(rng() * freeCells.length)));
  const cell = freeCells[idx];
  const color: '#f59e0b' | '#f43f5e' = rng() < 0.5 ? '#f59e0b' : '#f43f5e';
  return { x: cell.x, y: cell.y, color };
}

export interface StepResult {
  snake: GridPoint[];
  direction: SnakeDirection;
  directionQueue: SnakeDirection[];
  ateFood: boolean;
  gameOver: boolean;
}

export function stepSnake(
  snake: readonly GridPoint[],
  currentDirection: SnakeDirection,
  queue: readonly SnakeDirection[],
  food: SnakeFood | null,
  gridSize = SNAKE_GRID_SIZE
): StepResult {
  const nextQueue = [...queue];
  let direction = currentDirection;
  if (nextQueue.length > 0) {
    const candidate = nextQueue.shift()!;
    if (!isOppositeDirection(currentDirection, candidate)) {
      direction = candidate;
    }
  }

  const head = snake[0];
  let nextX = head.x;
  let nextY = head.y;
  if (direction === 'up') nextY -= 1;
  else if (direction === 'down') nextY += 1;
  else if (direction === 'left') nextX -= 1;
  else if (direction === 'right') nextX += 1;

  // Classic wall collision
  if (nextX < 0 || nextX >= gridSize || nextY < 0 || nextY >= gridSize) {
    return {
      snake: [...snake],
      direction,
      directionQueue: nextQueue,
      ateFood: false,
      gameOver: true,
    };
  }

  const ateFood = Boolean(food && nextX === food.x && nextY === food.y);
  const bodyToCheck = ateFood ? snake : snake.slice(0, snake.length - 1);
  const hitSelf = bodyToCheck.some((seg) => seg.x === nextX && seg.y === nextY);

  if (hitSelf) {
    return {
      snake: [...snake],
      direction,
      directionQueue: nextQueue,
      ateFood: false,
      gameOver: true,
    };
  }

  const nextHead: GridPoint = { x: nextX, y: nextY };
  const nextSnake = ateFood ? [nextHead, ...snake] : [nextHead, ...snake.slice(0, -1)];

  return {
    snake: nextSnake,
    direction,
    directionQueue: nextQueue,
    ateFood,
    gameOver: false,
  };
}

export function loadSnakeHighScore(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(SNAKE_HIGH_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveSnakeHighScore(score: number): number {
  const safe = Math.max(0, Math.floor(score));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SNAKE_HIGH_SCORE_KEY, String(safe));
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
  return safe;
}

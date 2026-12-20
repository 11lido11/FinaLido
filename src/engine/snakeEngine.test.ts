import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SNAKE_GRID_SIZE,
  createInitialSnake,
  enqueueDirection,
  formatBreakTimer,
  getTickIntervalMs,
  spawnFoodOnFreeTile,
  stepSnake,
} from './snakeEngine';

test('direction queue prevents 180-degree self reversal on rapid double taps', () => {
  // Moving right, tap up then left rapidly -> both queued cleanly (no instant reversal!)
  let q = enqueueDirection('right', [], 'up');
  assert.deepEqual(q, ['up']);
  q = enqueueDirection('right', q, 'left');
  assert.deepEqual(q, ['up', 'left']);

  // Attempting direct reversal from right to left on empty queue is rejected
  assert.deepEqual(enqueueDirection('right', [], 'left'), []);

  // Stepping consumes 'up' first, then 'left' on next tick
  const snake = createInitialSnake(SNAKE_GRID_SIZE);
  const step1 = stepSnake(snake, 'right', q, null, SNAKE_GRID_SIZE);
  assert.equal(step1.gameOver, false);
  assert.equal(step1.direction, 'up');
  assert.deepEqual(step1.directionQueue, ['left']);

  const step2 = stepSnake(step1.snake, step1.direction, step1.directionQueue, null, SNAKE_GRID_SIZE);
  assert.equal(step2.gameOver, false);
  assert.equal(step2.direction, 'left');
  assert.deepEqual(step2.directionQueue, []);
});

test('wall collision and self-collision end the round cleanly', () => {
  // Wall collision on top edge
  const topWall = stepSnake(
    [
      { x: 3, y: 0 },
      { x: 3, y: 1 },
      { x: 3, y: 2 },
    ],
    'up',
    [],
    null,
    SNAKE_GRID_SIZE
  );
  assert.equal(topWall.gameOver, true);

  // Self collision into body
  const selfHit = stepSnake(
    [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 },
    ],
    'down',
    [],
    null,
    SNAKE_GRID_SIZE
  );
  assert.equal(selfHit.gameOver, true);
});

test('food spawns strictly on unoccupied tiles and speed curve floors at 80ms', () => {
  // Almost full 2x2 grid — only (1,1) is free
  const almostFull = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
  ];
  const food = spawnFoodOnFreeTile(almostFull, 2, () => 0.99);
  assert.ok(food !== null);
  assert.equal(food.x, 1);
  assert.equal(food.y, 1);

  // Full board returns null safely (no infinite loop)
  assert.equal(spawnFoodOnFreeTile([...almostFull, { x: 1, y: 1 }], 2), null);

  assert.equal(getTickIntervalMs(0), 145);
  assert.equal(getTickIntervalMs(5), 135);
  assert.equal(getTickIntervalMs(100), 80);
  assert.equal(formatBreakTimer(0), '00:00');
  assert.equal(formatBreakTimer(305), '05:05');
});

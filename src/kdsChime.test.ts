import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_MENU, type Order } from './data';
import {
  createInitialKdsChimeTracker,
  detectKdsChimeEvents,
  isOrderLineLate,
  makeKdsLineKey,
} from './kdsChime';

const TEST_MENU = SEED_MENU;

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 101,
    table: 3,
    channel: 'dine',
    customer: 'Aarav',
    lines: [{ itemId: 'kulhad', qty: 2, size: 'full' }],
    status: 'new',
    createdAt: 1_000_000,
    paid: false,
    by: 'guest',
    ...overrides,
  };
}

test('KDS chime tracker seeds existing orders on initial hydration without firing false chimes', () => {
  const now = 1_000_000 + 20 * 60 * 1000; // 20 min elapsed -> already late
  const existing = makeOrder({ id: 101, table: 2, status: 'new' });

  const { events, nextState } = detectKdsChimeEvents(
    [existing],
    now,
    TEST_MENU,
    createInitialKdsChimeTracker()
  );

  assert.equal(events.length, 0);
  assert.equal(nextState.initialized, true);
  assert.equal(nextState.seenOrderIds.has(101), true);
  assert.equal(nextState.alertedLateKeys.has(makeKdsLineKey(101, 0, 'kulhad')), true);
});

test('emits new-order chime when a new table order arrives even if new count stays constant', () => {
  const now = 1_000_000 + 60_000;
  const order1 = makeOrder({ id: 101, table: 1, status: 'new', createdAt: 1_000_000 });

  const init = detectKdsChimeEvents([order1], now, TEST_MENU, createInitialKdsChimeTracker());
  assert.equal(init.events.length, 0);

  // Order 1 moves to cooking while Order 2 arrives as new (total 'new' count is still 1!)
  const order1Cooking = { ...order1, status: 'cooking' as const };
  const order2New = makeOrder({
    id: 102,
    table: 5,
    customer: 'Priya',
    status: 'new',
    createdAt: now,
  });

  const step2 = detectKdsChimeEvents([order1Cooking, order2New], now + 1000, TEST_MENU, init.nextState);
  assert.equal(step2.events.length, 1);
  assert.equal(step2.events[0].type, 'new-order');
  assert.equal(step2.events[0].orderId, 102);
  assert.equal(step2.events[0].table, 5);
  assert.match(step2.events[0].message, /Table 5/);

  // Re-running with the same orders does not repeat the chime
  const step3 = detectKdsChimeEvents([order1Cooking, order2New], now + 2000, TEST_MENU, step2.nextState);
  assert.equal(step3.events.length, 0);
});

test('emits late-item chime once when an order item crosses its prep threshold', () => {
  // Kulhad Chai has prep = 5 min (300s)
  const createdAt = 2_000_000;
  const order = makeOrder({
    id: 201,
    table: 4,
    status: 'cooking',
    createdAt,
    lines: [{ itemId: 'kulhad', qty: 2, size: 'full' }],
  });

  const init = detectKdsChimeEvents(
    [order],
    createdAt + 120_000, // 2 min elapsed -> on time
    TEST_MENU,
    createInitialKdsChimeTracker()
  );
  assert.equal(init.events.length, 0);
  assert.equal(isOrderLineLate(order, order.lines[0], 0, createdAt + 120_000, TEST_MENU), false);

  // Advance past 5 minutes -> item becomes late
  const lateNow = createdAt + 6 * 60 * 1000;
  assert.equal(isOrderLineLate(order, order.lines[0], 0, lateNow, TEST_MENU), true);

  const lateStep = detectKdsChimeEvents([order], lateNow, TEST_MENU, init.nextState);
  assert.equal(lateStep.events.length, 1);
  assert.equal(lateStep.events[0].type, 'late-item');
  assert.equal(lateStep.events[0].orderId, 201);
  assert.match(lateStep.events[0].message, /Kulhad Chai/);

  // Next tick should NOT re-fire chime for the already-alerted late item
  const nextTick = detectKdsChimeEvents([order], lateNow + 5000, TEST_MENU, lateStep.nextState);
  assert.equal(nextTick.events.length, 0);
});

test('emits late-item chime immediately when an order item is manually marked late', () => {
  const createdAt = 3_000_000;
  const now = createdAt + 30_000; // Only 30s elapsed -> not auto-late yet
  const order = makeOrder({
    id: 301,
    table: 7,
    status: 'cooking',
    createdAt,
    lines: [{ itemId: 'momo', qty: 1, size: 'full' }],
  });

  const init = detectKdsChimeEvents([order], now, TEST_MENU, createInitialKdsChimeTracker());
  assert.equal(init.events.length, 0);

  const manualLate = new Set<string>([makeKdsLineKey(301, 0, 'momo')]);
  const marked = detectKdsChimeEvents([order], now + 1000, TEST_MENU, init.nextState, manualLate);
  assert.equal(marked.events.length, 1);
  assert.equal(marked.events[0].type, 'late-item');
  assert.equal(marked.events[0].orderId, 301);

  // Ready or served orders never emit late-item chimes even if marked
  const readyOrder = { ...order, status: 'ready' as const };
  const readyStep = detectKdsChimeEvents([readyOrder], now + 2000, TEST_MENU, init.nextState, manualLate);
  assert.equal(readyStep.events.length, 0);
});

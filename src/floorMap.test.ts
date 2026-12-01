import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignTableZoneAndLayout,
  classifyTableFloorState,
  computeFloorSummary,
  matchesFloorFilter,
} from './floorMap';

describe('Staff Interactive Floor Map pure logic', () => {
  it('maps free tables to free bucket with --st-eating CSS token', () => {
    const meta = classifyTableFloorState('free');
    assert.equal(meta.bucket, 'free');
    assert.equal(meta.tokenVar, 'var(--st-eating)');
    assert.equal(meta.isUrgentHelp, false);
    assert.equal(meta.isWaitingAction, false);
  });

  it('maps served/eating tables to busy bucket with --st-eating CSS token', () => {
    const meta = classifyTableFloorState('eating');
    assert.equal(meta.bucket, 'busy');
    assert.equal(meta.tokenVar, 'var(--st-eating)');
    assert.equal(meta.bucketLabel, 'BUSY · DINING');
    assert.equal(meta.isWaitingAction, false);
  });

  it('maps ordering, cooking, bill, and help statuses to waiting bucket with respective index.css tokens', () => {
    const ordering = classifyTableFloorState('ordering');
    assert.equal(ordering.bucket, 'waiting');
    assert.equal(ordering.tokenVar, 'var(--st-ordering)');

    const cooking = classifyTableFloorState('cooking');
    assert.equal(cooking.bucket, 'waiting');
    assert.equal(cooking.tokenVar, 'var(--st-cooking)');

    const bill = classifyTableFloorState('bill');
    assert.equal(bill.bucket, 'waiting');
    assert.equal(bill.tokenVar, 'var(--st-bill)');

    const help = classifyTableFloorState('help', { openCallKinds: ['Pani', 'Waiter'] });
    assert.equal(help.bucket, 'waiting');
    assert.equal(help.tokenVar, 'var(--st-help)');
    assert.equal(help.bgTokenVar, 'var(--st-help-bg)');
    assert.equal(help.isUrgentHelp, true);
    assert.ok(help.subLabel.includes('Pani'));
  });

  it('Computes accurate floor summary counts across free, busy, waiting, and help', () => {
    const metas = [
      classifyTableFloorState('free'),
      classifyTableFloorState('free'),
      classifyTableFloorState('eating'),
      classifyTableFloorState('cooking'),
      classifyTableFloorState('bill'),
      classifyTableFloorState('help', { openCallKinds: ['Waiter'] }),
    ];
    const counts = computeFloorSummary(metas);
    assert.equal(counts.total, 6);
    assert.equal(counts.free, 2);
    assert.equal(counts.busy, 1);
    assert.equal(counts.waiting, 3);
    assert.equal(counts.help, 1);

    assert.equal(matchesFloorFilter(metas[0], 'free'), true);
    assert.equal(matchesFloorFilter(metas[2], 'busy'), true);
    assert.equal(matchesFloorFilter(metas[3], 'waiting'), true);
    assert.equal(matchesFloorFilter(metas[5], 'help'), true);
    assert.equal(matchesFloorFilter(metas[2], 'help'), false);
  });

  it('Assigns tables into Window Bay, Main Dining Hall, and Kulhad Chai Patio zones', () => {
    const layout = assignTableZoneAndLayout([1, 2, 3, 4, 5, 6]);
    assert.equal(layout.length, 6);
    assert.equal(layout[0].zone, 'window');
    assert.equal(layout[1].zone, 'hall');
    assert.equal(layout[2].zone, 'patio');
    assert.ok(layout.every((t) => [2, 4, 6].includes(t.seats)));
  });
});

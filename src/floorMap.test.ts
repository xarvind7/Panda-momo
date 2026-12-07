import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignTableZoneAndLayout,
  classifyTableFloorState,
  computeFloorSummary,
  matchesFloorFilter,
} from './floorMap';

describe('Staff Interactive Floor Map pure logic', () => {
  it('maps free tables to Free displayStatus and stageIndex 0', () => {
    const meta = classifyTableFloorState('free');
    assert.equal(meta.bucket, 'free');
    assert.equal(meta.displayStatus, 'Free');
    assert.equal(meta.stageIndex, 0);
    assert.equal(meta.tokenVar, 'var(--st-eating)');
    assert.equal(meta.indicatorVar, 'var(--st-free)');
    assert.equal(meta.isUrgentHelp, false);
    assert.equal(meta.isWaitingAction, false);
  });

  it('maps served/eating tables to Eating displayStatus and stageIndex 3', () => {
    const meta = classifyTableFloorState('eating');
    assert.equal(meta.bucket, 'busy');
    assert.equal(meta.displayStatus, 'Eating');
    assert.equal(meta.stageIndex, 3);
    assert.equal(meta.tokenVar, 'var(--st-eating)');
    assert.equal(meta.indicatorVar, 'var(--st-eating)');
    assert.equal(meta.bucketLabel, 'BUSY · DINING');
    assert.equal(meta.isWaitingAction, false);
  });

  it('maps ordering, cooking, bill, and help statuses to respective displayStatus and index.css tokens', () => {
    const ordering = classifyTableFloorState('ordering');
    assert.equal(ordering.bucket, 'waiting');
    assert.equal(ordering.displayStatus, 'Ordering');
    assert.equal(ordering.stageIndex, 1);
    assert.equal(ordering.tokenVar, 'var(--st-ordering)');
    assert.equal(ordering.indicatorVar, 'var(--st-ordering)');

    const cooking = classifyTableFloorState('cooking');
    assert.equal(cooking.bucket, 'waiting');
    assert.equal(cooking.displayStatus, 'Cooking');
    assert.equal(cooking.stageIndex, 2);
    assert.equal(cooking.tokenVar, 'var(--st-cooking)');
    assert.equal(cooking.indicatorVar, 'var(--st-cooking)');

    const bill = classifyTableFloorState('bill');
    assert.equal(bill.bucket, 'waiting');
    assert.equal(bill.displayStatus, 'Bill');
    assert.equal(bill.tokenVar, 'var(--st-bill)');

    const help = classifyTableFloorState('help', { openCallKinds: ['Pani', 'Waiter'] });
    assert.equal(help.bucket, 'waiting');
    assert.equal(help.displayStatus, 'Help');
    assert.equal(help.tokenVar, 'var(--st-help)');
    assert.equal(help.bgTokenVar, 'var(--st-help-bg)');
    assert.equal(help.isUrgentHelp, true);
    assert.ok(help.subLabel.includes('Pani'));
  });

  it('Computes accurate floor summary counts across Free, Ordering, Cooking, Eating, Bill, and Help', () => {
    const metas = [
      classifyTableFloorState('free'),
      classifyTableFloorState('free'),
      classifyTableFloorState('ordering'),
      classifyTableFloorState('cooking'),
      classifyTableFloorState('eating'),
      classifyTableFloorState('bill'),
      classifyTableFloorState('help', { openCallKinds: ['Waiter'] }),
    ];
    const counts = computeFloorSummary(metas);
    assert.equal(counts.total, 7);
    assert.equal(counts.free, 2);
    assert.equal(counts.ordering, 1);
    assert.equal(counts.cooking, 1);
    assert.equal(counts.eating, 1);
    assert.equal(counts.bill, 1);
    assert.equal(counts.busy, 1);
    assert.equal(counts.waiting, 4);
    assert.equal(counts.help, 1);
    assert.equal(counts.occupied, 5);
    assert.equal(counts.occupancyRate, 71);

    assert.equal(matchesFloorFilter(metas[0], 'free'), true);
    assert.equal(matchesFloorFilter(metas[2], 'ordering'), true);
    assert.equal(matchesFloorFilter(metas[3], 'cooking'), true);
    assert.equal(matchesFloorFilter(metas[4], 'eating'), true);
    assert.equal(matchesFloorFilter(metas[4], 'busy'), true);
    assert.equal(matchesFloorFilter(metas[3], 'waiting'), true);
    assert.equal(matchesFloorFilter(metas[6], 'help'), true);
    assert.equal(matchesFloorFilter(metas[4], 'help'), false);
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

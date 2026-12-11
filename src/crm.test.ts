import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomerInsights,
  buildOrderHistoryRows,
  buildWhatsAppMessageUrl,
  computeEngagementScore,
  computeOrderHistorySummary,
  computePromoAndRetentionRoi,
  computeWaiterPerformance,
  filterAndSortOrderHistory,
  orderHistoryRowsToCsv,
  parseBulkCustomersInput,
  recommendNextAction,
  renderWhatsAppTemplate,
} from './crm';
import { applyStoreAction } from './stateActions';
import { makeSeed, type PromoOffer } from './data';

describe('CRM Pure Logic & Intelligence', () => {
  it('parseBulkCustomersInput parses CSV and phone-first lines and deduplicates by 10-digit phone', () => {
    const raw = [
      'Name, Phone, Points, Tag',
      'Aditi Verma, +91 9876501234, 60, VIP',
      'Rohan Kapoor, 9812345670, 35, Chai Regular',
      'Duplicate Aditi, 9876501234, 90, Extra',
      'Invalid Row Without Phone',
    ].join('\n');

    const parsed = parseBulkCustomersInput(raw);
    assert.equal(parsed.validRows.length, 2);
    assert.ok(parsed.skippedCount >= 1);
    assert.equal(parsed.validRows[0].name, 'Aditi Verma');
    assert.equal(parsed.validRows[0].phone, '9876501234');
    assert.equal(parsed.validRows[1].name, 'Rohan Kapoor');
    assert.equal(parsed.validRows[1].phone, '9812345670');
  });

  it('computeEngagementScore and recommendNextAction reflect RFM recency, frequency, and monetary value', () => {
    const highScore = computeEngagementScore(1, 5, 1100, 150);
    const lowScore = computeEngagementScore(25, 1, 80, 10);
    assert.ok(highScore > 80, `Expected highScore > 80, got ${highScore}`);
    assert.ok(lowScore < 35, `Expected lowScore < 35, got ${lowScore}`);

    assert.equal(recommendNextAction('vip', 2, 160, 5).kind, 'birthday');
    assert.equal(recommendNextAction('dormant', null, 20, 3).kind, 'winback');
    assert.equal(recommendNextAction('vip', null, 180, 6).kind, 'vip_invite');
    assert.equal(recommendNextAction('new', null, 25, 1).kind, 'thanks');
  });

  it('computeWaiterPerformance aggregates assigned tables, orders, tips, and revenue per waiter', () => {
    const state = makeSeed(true);
    const rows = computeWaiterPerformance(state.tables, state.orders, state.menu);
    assert.ok(rows.length > 0);
    const totalAssigned = rows.reduce((sum, r) => sum + r.tablesAssigned, 0);
    assert.equal(totalAssigned, state.tables.length);
  });

  it('computePromoAndRetentionRoi calculates repeat vs first-time revenue share and reward eligibility', () => {
    const state = makeSeed(true);
    const roi = computePromoAndRetentionRoi(state.orders, state.customers, state.menu, state.promos);
    assert.ok(roi.repeatRevenueSharePct >= 0 && roi.repeatRevenueSharePct <= 100);
    assert.equal(roi.activePromosCount, state.promos.filter((p: PromoOffer) => p.active).length);
  });

  it('renderWhatsAppTemplate and buildWhatsAppMessageUrl use custom restaurant brandName', () => {
    const state = makeSeed(true);
    const insights = buildCustomerInsights(state.customers, state.orders, state.menu, Date.now());
    const sample = insights[0];
    assert.ok(sample);

    const msg = renderWhatsAppTemplate(
      'Namaste {name}! Welcome to Panda Momo.',
      sample,
      state.promos[0] || null,
      'CHAI PANDA'
    );
    assert.ok(msg.includes('CHAI PANDA'));
    assert.ok(!msg.includes('Panda Momo'));

    const url = buildWhatsAppMessageUrl(sample.customer, 'promo', state.promos[0] || null, 'CHAI PANDA');
    assert.ok(decodeURIComponent(url).includes('CHAI PANDA'));
  });

  it('applyStoreAction importCustomersBulk adds new customers and merges existing ones cleanly', () => {
    const initial = makeSeed(true);
    const beforeCount = initial.customers.length;
    const res = applyStoreAction(initial, {
      type: 'importCustomersBulk',
      payload: {
        rows: [
          { name: 'Test Bulk Guest 1', phone: '9999911111', loyaltyPoints: 55, tags: ['VIP'] },
          { name: 'Test Bulk Guest 2', phone: '9999922222', loyaltyPoints: 30, tags: ['Chai Regular'] },
        ],
      },
    });
    assert.equal(res.state.customers.length, beforeCount + 2);
    const g1 = res.state.customers.find((c) => c.phone === '9999911111');
    assert.ok(g1);
    assert.equal(g1.name, 'Test Bulk Guest 1');
    assert.equal(g1.loyaltyPoints, 55);
  });

  it('buildOrderHistoryRows, filterAndSortOrderHistory, computeOrderHistorySummary, and orderHistoryRowsToCsv process past orders accurately', () => {
    const state = makeSeed(true);
    const rows = buildOrderHistoryRows(state.orders, state.menu, Date.now());
    assert.equal(rows.length, state.orders.length);
    assert.ok(rows[0].totalAmount > 0);
    assert.ok(rows[0].formattedTime.length > 0);
    assert.ok(rows[0].statusLabel.length > 0);

    const paidOnly = filterAndSortOrderHistory(rows, { statusFilter: 'paid' });
    assert.ok(paidOnly.every((r) => r.order.paid));

    const sortedDesc = filterAndSortOrderHistory(rows, { sortBy: 'amount_desc' });
    for (let i = 1; i < sortedDesc.length; i++) {
      assert.ok(sortedDesc[i - 1].totalAmount >= sortedDesc[i].totalAmount);
    }

    const summary = computeOrderHistorySummary(rows);
    assert.equal(summary.totalOrders, rows.length);
    assert.equal(summary.paidOrdersCount, paidOnly.length);
    assert.ok(summary.totalRevenue > 0);

    const csv = orderHistoryRowsToCsv(paidOnly);
    const csvLines = csv.split('\n');
    assert.equal(csvLines.length, paidOnly.length + 1);
    assert.ok(csvLines[0].includes('Order ID,Timestamp'));
    assert.ok(csvLines[0].includes('Total Amount (INR)'));
  });
});

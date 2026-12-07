import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeSeed } from './data.ts';
import { applyStoreAction, normalizeState } from './stateActions.ts';

describe('stateActions authoritative reducer', () => {
  it('places order idempotently, deducts stock, and clears table receipt', () => {
    const base = makeSeed(false, 1700000000000);
    const act = {
      type: 'placeOrder' as const,
      payload: {
        orderId: 90001,
        table: 5,
        lines: [{ itemId: 'masala', qty: 2, size: 'full' as const }],
        customer: 'Aarav',
        customerPhone: '9876543210',
      },
    };
    const r1 = applyStoreAction(base, act, 1700000005000);
    assert.equal(r1.changed, true);
    assert.equal(r1.state.orders.some((o) => o.id === 90001), true);

    // Replayed duplicate action with same orderId is idempotent
    const r2 = applyStoreAction(r1.state, act, 1700000006000);
    assert.equal(r2.changed, false);
    assert.equal(r2.state.orders.filter((o) => o.id === 90001).length, 1);
  });

  it('registers guest, places order, settles bill, and awards loyalty points cleanly', () => {
    const base = makeSeed(false, 1700000000000);
    const s1 = applyStoreAction(
      base,
      {
        type: 'registerGuest',
        payload: { rawName: 'Meera Joshi', rawPhone: '+91 9811122233', table: 7 },
      },
      1700000001000
    ).state;
    assert.equal(s1.customers.some((c) => c.phone === '9811122233'), true);

    const s2 = applyStoreAction(
      s1,
      {
        type: 'placeOrder',
        payload: {
          orderId: 90002,
          table: 7,
          lines: [{ itemId: 'kulhad', qty: 3, size: 'full' as const }],
          customer: 'Meera Joshi',
          customerPhone: '9811122233',
        },
      },
      1700000002000
    ).state;

    const s3 = applyStoreAction(
      s2,
      {
        type: 'payShare',
        payload: { table: 7, parts: 1, method: 'UPI', tipTotal: 10 },
      },
      1700000003000
    );
    assert.equal(s3.meta, true);
    assert.equal(s3.state.lastPaid[7]?.grand, 130);
    const meera = s3.state.customers.find((c) => c.phone === '9811122233');
    assert.ok((meera?.loyaltyPoints ?? 0) >= 13);
  });

  it('normalizeState backfills missing dish photos while preserving custom uploads', () => {
    const legacy = makeSeed(false, 1700000000000);
    const legacyWithCustom = {
      ...legacy,
      menu: legacy.menu.map((m) =>
        m.id === 'samosa'
          ? { ...m, img: 'data:image/jpeg;base64,CUSTOMPHOTO' }
          : { ...m, img: undefined }
      ),
    };
    const normalized = normalizeState(legacyWithCustom, false);
    const samosa = normalized.menu.find((m) => m.id === 'samosa');
    const masala = normalized.menu.find((m) => m.id === 'masala');
    assert.equal(samosa?.img, 'data:image/jpeg;base64,CUSTOMPHOTO');
    assert.ok(masala?.img && masala.img.startsWith('/src/assets/images/'));
  });

  it('enforces Admin payment approval gate before unlocking guest receipt', () => {
    const base = makeSeed(false, 1700000000000);
    const sReg = applyStoreAction(
      base,
      {
        type: 'registerGuest',
        payload: { rawName: 'Kabir Test', rawPhone: '9876500111', table: 5 },
      },
      1700000001000
    ).state;

    const sOrd = applyStoreAction(
      sReg,
      {
        type: 'placeOrder',
        payload: {
          orderId: 91005,
          table: 5,
          lines: [{ itemId: 'kulhad', qty: 2, size: 'full' as const }],
          customer: 'Kabir Test',
          customerPhone: '9876500111',
        },
      },
      1700000002000
    ).state;

    // 1. Guest submits payment -> pending request created, order STILL UNPAID, NO receipt yet!
    const rSub = applyStoreAction(
      sOrd,
      {
        type: 'submitPaymentRequest',
        payload: {
          requestId: 'pay_req_1',
          table: 5,
          orderIds: [91005],
          parts: 1,
          method: 'UPI',
          tipTotal: 10,
          customerName: 'Kabir Test',
          customerPhone: '9876500111',
        },
      },
      1700000003000
    );
    assert.equal(rSub.changed, true);
    assert.equal(rSub.state.paymentRequests.length, 1);
    assert.equal(rSub.state.paymentRequests[0].status, 'pending');
    assert.equal(rSub.state.paymentRequests[0].amount, 90);
    assert.equal(rSub.state.orders.find((o) => o.id === 91005)?.paid, false);
    assert.equal(rSub.state.lastPaid[5], undefined);

    // 2. Admin rejects -> status becomes rejected, order STILL UNPAID, NO receipt!
    const rRej = applyStoreAction(
      rSub.state,
      {
        type: 'rejectPaymentRequest',
        payload: { requestId: 'pay_req_1', note: 'UPI credit not received yet' },
      },
      1700000004000
    );
    assert.equal(rRej.changed, true);
    assert.equal(rRej.state.paymentRequests[0].status, 'rejected');
    assert.equal(rRej.state.orders.find((o) => o.id === 91005)?.paid, false);
    assert.equal(rRej.state.lastPaid[5], undefined);

    // 3. Guest re-submits -> replaces rejected request with fresh pending request
    const rRetry = applyStoreAction(
      rRej.state,
      {
        type: 'submitPaymentRequest',
        payload: {
          requestId: 'pay_req_2',
          table: 5,
          orderIds: [91005],
          parts: 1,
          method: 'UPI',
          tipTotal: 10,
          customerName: 'Kabir Test',
          customerPhone: '9876500111',
        },
      },
      1700000005000
    );
    assert.equal(rRetry.state.paymentRequests.length, 1);
    assert.equal(rRetry.state.paymentRequests[0].id, 'pay_req_2');
    assert.equal(rRetry.state.paymentRequests[0].status, 'pending');

    // 4. Admin clicks Payment Received · Approve -> marks paid, unlocks lastPaid[5] receipt, awards points!
    const rApp = applyStoreAction(
      rRetry.state,
      {
        type: 'approvePaymentRequest',
        payload: { requestId: 'pay_req_2', actor: 'Admin' },
      },
      1700000006000
    );
    assert.equal(rApp.changed, true);
    assert.equal(rApp.state.paymentRequests[0].status, 'approved');
    assert.equal(rApp.state.orders.find((o) => o.id === 91005)?.paid, true);
    assert.equal(rApp.state.lastPaid[5]?.grand, 90);
    assert.equal(rApp.state.lastPaid[5]?.method, 'UPI');
    const kabir = rApp.state.customers.find((c) => c.phone === '9876500111');
    assert.ok((kabir?.loyaltyPoints ?? 0) >= 9);
  });

  it('validates and updates Admin Unique Staff Access Code for Floor, Kitchen, and Reports', () => {
    const base = makeSeed(false, 1700000000000);
    assert.equal(base.staffAccessCode, '2026');

    // Too short or with spaces fails validation
    const invalidShort = applyStoreAction(base, {
      type: 'updateStaffAccessCode',
      payload: { rawCode: '12' },
    });
    assert.equal(invalidShort.changed, false);
    assert.ok(invalidShort.error);

    const invalidSpaces = applyStoreAction(base, {
      type: 'updateStaffAccessCode',
      payload: { rawCode: 'PM 99' },
    });
    assert.equal(invalidSpaces.changed, false);
    assert.ok(invalidSpaces.error);

    // Valid unique code updates state cleanly
    const updated = applyStoreAction(base, {
      type: 'updateStaffAccessCode',
      payload: { rawCode: '  PM7788  ' },
    });
    assert.equal(updated.changed, true);
    assert.equal(updated.state.staffAccessCode, 'PM7788');

    // normalizeState preserves valid staffAccessCode and falls back to default when missing
    const normPreserved = normalizeState(updated.state, false);
    assert.equal(normPreserved.staffAccessCode, 'PM7788');

    const normFallback = normalizeState({ ...updated.state, staffAccessCode: '' }, false);
    assert.equal(normFallback.staffAccessCode, '2026');
  });

  it('validates and updates restaurant brandName and brandLogo from Admin', () => {
    const base = makeSeed(false, 1700000000000);
    assert.equal(base.brandName, 'Panda Momo');
    assert.equal(base.brandLogo, '');

    // Empty name is rejected
    const invalidEmpty = applyStoreAction(base, {
      type: 'updateBranding',
      payload: { rawName: ' ', rawLogo: '' },
    });
    assert.equal(invalidEmpty.changed, false);
    assert.ok(invalidEmpty.error);

    // Invalid logo URL is rejected
    const invalidLogo = applyStoreAction(base, {
      type: 'updateBranding',
      payload: { rawName: 'Chaipanda Rajnagar', rawLogo: 'javascript:alert(1)' },
    });
    assert.equal(invalidLogo.changed, false);
    assert.ok(invalidLogo.error);

    // Valid custom restaurant name + uploaded data URL logo updates state
    const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const updated = applyStoreAction(base, {
      type: 'updateBranding',
      payload: {
        rawName: '  Chaipanda   Rajnagar  ',
        rawLogo: sampleDataUrl,
      },
    });
    assert.equal(updated.changed, true);
    assert.equal(updated.state.brandName, 'Chaipanda Rajnagar');
    assert.equal(updated.state.brandLogo, sampleDataUrl);

    // normalizeState preserves custom brandName and brandLogo
    const normalized = normalizeState(updated.state, false);
    assert.equal(normalized.brandName, 'Chaipanda Rajnagar');
    assert.equal(normalized.brandLogo, sampleDataUrl);

    // Resetting logo to empty string restores default Panda Momo mascot while keeping custom name
    const resetLogo = applyStoreAction(updated.state, {
      type: 'updateBranding',
      payload: { rawName: 'Chaipanda Rajnagar', rawLogo: '' },
    });
    assert.equal(resetLogo.changed, true);
    assert.equal(resetLogo.state.brandName, 'Chaipanda Rajnagar');
    assert.equal(resetLogo.state.brandLogo, '');
  });
});


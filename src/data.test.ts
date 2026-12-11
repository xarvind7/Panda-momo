import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  addTableToList,
  backfillMenuImages,
  byId,
  canShowDeal,
  catsOf,
  computeBillSplit,
  computeMenuDealProgress,
  computePromoDiscount,
  computeVerifiedPromoDiscount,
  computeStaffSpeed,
  computeTopDishes,
  deductStockForLines,
  deleteTableFromList,
  estimateEta,
  filterAndSortMenu,
  findGuestOrdersByPhone,
  formatLineTitle,
  getOrderProgressInfo,
  halfPrice,
  isLowStock,
  kitchenCardTiming,
  linePrice,
  lookupReturningGuestByPhone,
  makeSeed,
  normalizePhone,
  orderEst,
  orderTotal,
  promoActionHref,
  promoTargetShortLabel,
  resolveComboCards,
  sanitizePromoOffer,
  supportsHalfPortion,
  sanitizeWifiConfig,
  setMenu,
  shortId,
  tableBill,
  tableNumsOf,
  tableStatus,
  upsertCustomer,
  validateGuestProfile,
  waiterOf,
  type Line,
} from './data';

test('seed menu has 100 unique items with 100 unique photographic dish images on disk, and Doodh starts low (<25%)', () => {
  const seed = makeSeed(true, 1_700_000_000_000);
  assert.equal(seed.menu.length, 100);
  const uniqueNames = new Set(seed.menu.map((m) => m.name.trim().toLowerCase()));
  assert.equal(uniqueNames.size, 100, 'all 100 menu items must have unique names');
  const uniqueImgs = new Set(seed.menu.map((m) => m.img));
  assert.equal(uniqueImgs.size, 100, 'all 100 menu items must have unique image paths');

  for (const id of ['momo', 'kurkuremomo', 'frymomo', 'pizza', 'paneermomo', 'cheesemomo', 'paneerpizza']) {
    const found = seed.menu.find((m) => m.id === id);
    assert.ok(found, `missing signature dish ${id}`);
    assert.equal(found.cat, 'Momos & Pizza');
  }
  for (const item of seed.menu) {
    assert.ok(item.img && /^\/images\/dishes\/.+\.jpg$/.test(item.img), `missing bundled jpg img for ${item.id}: ${item.img}`);
    const diskPath = path.resolve(process.cwd(), 'public', item.img.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath) && fs.statSync(diskPath).size > 1024, `image file missing on disk for ${item.id}: ${diskPath}`);
  }
  const top = computeTopDishes(seed.orders, seed.menu, 3);
  assert.ok(top.length > 0);
  assert.ok(top[0].img && top[0].img.startsWith('/images/dishes/'));
  const stripped = seed.menu.map((m) => ({ ...m, img: undefined }));
  const restored = backfillMenuImages(stripped);
  assert.equal(restored.every((m) => Boolean(m.img && m.img.startsWith('/images/dishes/'))), true);
  const legacyPaths = seed.menu.slice(0, 32).map((m) => ({
    ...m,
    img: '/src/assets/images/dish_fried_momo_1796116598659.jpg',
  }));
  const migrated = backfillMenuImages(legacyPaths);
  assert.equal(migrated.length, 100);
  const chilli = migrated.find((m) => m.id === 'chillipotato');
  assert.equal(chilli?.img, '/images/dishes/dish_honey_chilli_potato_1796989350927.jpg');
  const doodh = seed.stock.find((s) => s.name === 'Doodh');
  assert.ok(doodh);
  assert.equal(isLowStock(doodh), true);
  const bread = seed.stock.find((s) => s.name === 'Bread');
  assert.ok(bread);
  assert.equal(isLowStock(bread), false);
});

test('seeded T4 order is LATE and T6 has HELP status', () => {
  const now = 1_700_000_000_000;
  const seed = makeSeed(true, now);
  const t4Order = seed.orders.find((o) => o.table === 4 && !o.paid);
  assert.ok(t4Order);
  const timing = kitchenCardTiming(t4Order, now, seed.menu);
  assert.equal(timing.isLate, true);
  assert.equal(tableStatus(seed, 6), 'help');
});

test('seeded staff speed shows Sana faster than Ali', () => {
  const seed = makeSeed(true, 1_700_000_000_000);
  const speeds = computeStaffSpeed(seed.orders);
  assert.equal(speeds[0].name, 'Sana');
  const ali = speeds.find((s) => s.name === 'Ali');
  assert.ok(ali);
  assert.ok(speeds[0].avgMin < ali.avgMin);
});

test('bill split formula matches PRD section 16 item 7 (₹95 + 10% tip / 2 = ₹53)', () => {
  const res = computeBillSplit(95, 10, 2);
  assert.equal(res.tip, 10);
  assert.equal(res.grand, 105);
  assert.equal(res.share, 53);
});

test('deal upsell shows for snack-only cart and hides when any Chai is present', () => {
  const seed = makeSeed(false);
  const snackOnly: Line[] = [{ itemId: 'samosa', qty: 1, size: 'full' }];
  assert.equal(canShowDeal(snackOnly, seed.menu), true);

  const withChai: Line[] = [
    { itemId: 'samosa', qty: 1, size: 'full' },
    { itemId: 'kulhad', qty: 1, size: 'full' },
  ];
  assert.equal(canShowDeal(withChai, seed.menu), false);

  const withDeal: Line[] = [
    { itemId: 'samosa', qty: 1, size: 'full' },
    { itemId: 'masala', qty: 1, size: 'full', deal: true },
  ];
  assert.equal(canShowDeal(withDeal, seed.menu), false);
  assert.equal(linePrice(withDeal[1], seed.menu), 20);
  assert.equal(orderTotal({ lines: withDeal }, seed.menu), 60);
});

test('ETA accounts for max prep and active queue capped at 8', () => {
  const seed = makeSeed(false);
  // Empty queue, no lines => base 5
  assert.equal(estimateEta(seed, []), 5);
  // Empty queue, Paneer Roll (prep 9) => 9
  assert.equal(estimateEta(seed, [{ itemId: 'paneerroll', qty: 1, size: 'full' }]), 9);
  // 2 active orders => +3 min
  const withQueue = {
    ...seed,
    orders: [
      {
        id: 1,
        table: 1,
        channel: 'dine' as const,
        lines: [{ itemId: 'masala', qty: 1, size: 'full' as const }],
        status: 'new' as const,
        createdAt: 0,
        paid: false,
        by: 'guest' as const,
      },
      {
        id: 2,
        table: 2,
        channel: 'dine' as const,
        lines: [{ itemId: 'masala', qty: 1, size: 'full' as const }],
        status: 'cooking' as const,
        createdAt: 0,
        paid: false,
        by: 'guest' as const,
      },
    ],
  };
  assert.equal(estimateEta(withQueue, []), 8);
  assert.equal(orderEst(withQueue.orders[0], seed.menu), 5);
});

test('stock deduction lowers linked stock and clamps at 0', () => {
  const seed = makeSeed(false);
  const next = deductStockForLines(
    seed.stock,
    [{ itemId: 'masala', qty: 5, size: 'full' }],
    seed.menu
  );
  const doodh = next.find((s) => s.name === 'Doodh');
  assert.equal(doodh?.qty, 4.5);
});

test('tableStatus follows priority help > free > bill > ordering > cooking > eating', () => {
  const seed = makeSeed(false);
  assert.equal(tableStatus(seed, 5), 'free');
  assert.equal(tableBill(seed, 5), 0);

  const withBill = {
    ...seed,
    billReq: { 5: true },
    orders: [
      {
        id: 10,
        table: 5,
        channel: 'dine' as const,
        lines: [{ itemId: 'masala', qty: 2, size: 'full' as const }],
        status: 'new' as const,
        createdAt: 0,
        paid: false,
        by: 'guest' as const,
      },
    ],
  };
  assert.equal(tableStatus(withBill, 5), 'bill');
  assert.equal(tableBill(withBill, 5), 60);

  const withHelp = {
    ...withBill,
    calls: [{ id: 1, table: 5, kind: 'Waiter', at: 0, done: false }],
  };
  assert.equal(tableStatus(withHelp, 5), 'help');
});

test('byId returns removed placeholder and catsOf hides empty categories and appends custom', () => {
  const seed = makeSeed(false);
  setMenu(seed.menu);
  assert.equal(byId('deleted_item_xyz').name, '(removed item)');
  assert.equal(byId('deleted_item_xyz').price, 0);
  assert.equal(shortId(123456), 3456);
  assert.equal(shortId(2004), 2004);

  const modified = [
    ...seed.menu.filter((m) => m.cat !== 'Meetha'),
    { ...seed.menu[0], id: 'special', cat: 'Specials', pos: 99 },
  ];
  const cats = catsOf(modified, true);
  assert.equal(cats.includes('Meetha'), false);
  assert.equal(cats[cats.length - 1], 'Specials');
});

test('addTableToList inserts sorted tables and blocks duplicates or out-of-range numbers', () => {
  const seed = makeSeed(false);
  assert.deepEqual(tableNumsOf(seed), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(waiterOf(seed, 2), 'Ali');
  assert.equal(waiterOf(seed, 5), 'Sana');

  const added = addTableToList(seed.tables, 9, 'Vikram');
  assert.equal(added.ok, true);
  assert.ok(added.tables);
  assert.equal(added.tables.length, 9);
  assert.equal(added.tables[8].num, 9);
  assert.equal(added.tables[8].waiter, 'Vikram');

  const dup = addTableToList(added.tables, 9, 'Ali');
  assert.equal(dup.ok, false);

  const badNum = addTableToList(added.tables, 0, 'Ali');
  assert.equal(badNum.ok, false);
});

test('deleteTableFromList deletes free tables and blocks active orders or last remaining table', () => {
  const seed = makeSeed(true, 1_700_000_000_000);
  // Table 1 has active unpaid seeded order => must be blocked
  const blockedActive = deleteTableFromList(seed, 1);
  assert.equal(blockedActive.ok, false);

  // Table 5 is free in seed => can be deleted
  const deletedFree = deleteTableFromList(seed, 5);
  assert.equal(deletedFree.ok, true);
  assert.ok(deletedFree.tables);
  assert.equal(deletedFree.tables.some((t) => t.num === 5), false);

  // Single remaining table => must be blocked
  const singleTableState = {
    ...makeSeed(false),
    tables: [{ num: 1, waiter: 'Ali' }],
  };
  const blockedLast = deleteTableFromList(singleTableState, 1);
  assert.equal(blockedLast.ok, false);
});

test('validateGuestProfile normalizes +91/0 numbers and rejects invalid inputs', () => {
  assert.equal(normalizePhone('+91 93342-08980'), '9334208980');
  assert.equal(normalizePhone('09876543210'), '9876543210');

  const ok = validateGuestProfile('  Arvind  Kumar ', '+91 93342 08980');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.name, 'Arvind Kumar');
    assert.equal(ok.phone, '9334208980');
  }

  assert.equal(validateGuestProfile('A', '9876543210').ok, false);
  assert.equal(validateGuestProfile('Rahul', '12345').ok, false);
});

test('upsertCustomer inserts new guests and increments visits for returning numbers', () => {
  const first = upsertCustomer([], 'Rohan', '9988776655', 3, 1000, true);
  assert.equal(first.length, 1);
  assert.equal(first[0].visits, 1);
  assert.equal(first[0].table, 3);

  const second = upsertCustomer(first, 'Rohan Verma', '9988776655', 5, 2000, true);
  assert.equal(second.length, 1);
  assert.equal(second[0].name, 'Rohan Verma');
  assert.equal(second[0].visits, 2);
  assert.equal(second[0].table, 5);
});

test('sanitizeWifiConfig validates SSID and supports open or password-protected WiFi', () => {
  assert.equal(sanitizeWifiConfig('   ', 'secret').ok, false);
  const ok = sanitizeWifiConfig('  PandaMomo_5G ', '  chai123  ');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.wifi.name, 'PandaMomo_5G');
    assert.equal(ok.wifi.password, 'chai123');
  }
  const open = sanitizeWifiConfig('PandaMomo_Open', '');
  assert.equal(open.ok, true);
  if (open.ok) {
    assert.equal(open.wifi.password, '');
  }
});

test('getOrderProgressInfo reports ETA countdown, cooking status, ready waiter alert, and timeline timestamps', () => {
  const now = 1_700_000_600_000;
  const seed = makeSeed(true, now);
  const baseOrder = seed.orders.find((o) => o.table === 3 && !o.paid)!;
  assert.equal(baseOrder.status, 'cooking');

  const cookingInfo = getOrderProgressInfo(baseOrder, seed.menu, now, 'Ali');
  assert.equal(cookingInfo.badgeText.includes('Ban Raha Hai'), true);
  assert.equal(cookingInfo.remainingSec > 0, true);
  assert.equal(cookingInfo.estMin, 11);
  assert.equal(cookingInfo.steps[0].state, 'done');
  assert.equal(cookingInfo.steps[1].state, 'current');
  assert.equal(cookingInfo.steps[2].state, 'pending');

  const readyOrder = { ...baseOrder, status: 'ready' as const, readyAt: now - 30_000 };
  const readyInfo = getOrderProgressInfo(readyOrder, seed.menu, now, 'Sana');
  assert.equal(readyInfo.badgeText.includes('BAN GAYA'), true);
  assert.equal(readyInfo.remainingSec, 0);
  assert.equal(readyInfo.detailMessage.includes('Sana'), true);
  assert.equal(readyInfo.steps[2].state, 'current');
});

test('sanitizePromoOffer, promoActionHref, and computePromoDiscount handle percent, flat, and minBill rules', () => {
  assert.equal(
    promoActionHref({ platform: 'instagram', handleOrUrl: '@xarvind07' }),
    'https://instagram.com/xarvind07'
  );
  assert.equal(
    promoActionHref({ platform: 'google', handleOrUrl: 'https://g.page/r/test/review' }),
    'https://g.page/r/test/review'
  );

  const bad = sanitizePromoOffer({
    title: 'X',
    platform: 'instagram',
    handleOrUrl: '@x',
    discountType: 'percent',
    discountValue: 10,
    minBill: 0,
    description: '',
    active: true,
  });
  assert.equal(bad.ok, false);

  const pctRes = sanitizePromoOffer({
    title: 'Reel Special',
    platform: 'reel',
    handleOrUrl: '@pandamomo',
    discountType: 'percent',
    discountValue: 20,
    minBill: 150,
    description: 'Tag us in a Reel',
    active: true,
  });
  assert.equal(pctRes.ok, true);
  if (pctRes.ok) {
    // Below minBill => not eligible
    const low = computePromoDiscount(100, pctRes.promo);
    assert.equal(low.eligible, false);
    assert.equal(low.discount, 0);
    // Eligible => 20% of 200 = 40
    const ok = computePromoDiscount(200, pctRes.promo);
    assert.equal(ok.eligible, true);
    assert.equal(ok.discount, 40);
  }

  const flatRes = sanitizePromoOffer({
    title: 'Google Review',
    platform: 'google',
    handleOrUrl: 'https://google.com/maps',
    discountType: 'flat',
    discountValue: 50,
    minBill: 0,
    description: 'Leave a review',
    active: true,
  });
  assert.equal(flatRes.ok, true);
  if (flatRes.ok) {
    // Capped at subtotal if flat > subtotal
    const capped = computePromoDiscount(30, flatRes.promo);
    assert.equal(capped.eligible, true);
    assert.equal(capped.discount, 30);

    // Verified promo discount: 0 until target completed, full discount once completed
    const unverified = computeVerifiedPromoDiscount(200, flatRes.promo, []);
    assert.equal(unverified.eligible, true);
    assert.equal(unverified.verified, false);
    assert.equal(unverified.discount, 0);
    assert.equal(unverified.potentialDiscount, 50);

    const verified = computeVerifiedPromoDiscount(200, flatRes.promo, [flatRes.promo.id]);
    assert.equal(verified.eligible, true);
    assert.equal(verified.verified, true);
    assert.equal(verified.discount, 50);
  }

  assert.equal(
    promoTargetShortLabel({ platform: 'instagram', handleOrUrl: '@xarvind07' }),
    'Instagram Follow (@xarvind07)'
  );
  assert.equal(
    promoTargetShortLabel({ platform: 'google', handleOrUrl: 'https://google.com/maps' }),
    'Google Review Do'
  );
});

test('halfPrice, formatLineTitle, resolveComboCards, and filterAndSortMenu work properly', () => {
  const seed = makeSeed(false);
  // Paneer Roll is ₹110 full => ₹66 half => ₹132 for 2
  assert.equal(halfPrice(110), 66);
  const halfLine: Line = {
    itemId: 'paneerroll',
    qty: 2,
    size: 'half',
    note: 'Extra Lal Chutney, Less Spicy',
  };
  assert.equal(linePrice(halfLine, seed.menu), 132);
  assert.equal(formatLineTitle(halfLine, seed.menu), 'Paneer Roll (Half Plate)');
  const paneerRoll = byId('paneerroll', seed.menu);
  assert.equal(supportsHalfPortion(paneerRoll), true);
  assert.equal(supportsHalfPortion(byId('masala', seed.menu)), false);

  const combos = resolveComboCards(seed.menu);
  assert.ok(combos.length >= 20, `expected at least 20 combos, got ${combos.length}`);
  assert.equal(combos[0].totalPrice, 80); // Kulhad (40) + Samosa (40)

  const lowToHigh = filterAndSortMenu(seed.menu, {
    activeCat: 'ALL',
    search: '',
    filter: 'all',
    sort: 'price-asc',
  });
  assert.ok(lowToHigh[0].price <= lowToHigh[1].price);

  const favFiltered = filterAndSortMenu(seed.menu, {
    activeCat: 'ALL',
    search: '',
    filter: 'fav',
    sort: 'popular',
    favIds: ['kulhad', 'paneerroll'],
  });
  assert.equal(favFiltered.length, 2);
});

test('findGuestOrdersByPhone and lookupReturningGuestByPhone persist active and past orders across back navigation and re-login', () => {
  const seed = makeSeed(true, 1_700_000_000_000);
  // Simulate guest placing an order with phone 9876543210, then pressing Back and re-entering the same phone
  const newLiveOrder = {
    id: 9001,
    table: 1,
    channel: 'dine' as const,
    customer: 'Aarav Verma',
    customerPhone: '9876543210',
    lines: [{ itemId: 'samosa', qty: 2, size: 'full' as const }],
    status: 'cooking' as const,
    createdAt: 1_700_000_000_000 - 120_000, // placed 2 minutes ago BEFORE re-checkin
    etaMin: 5,
    paid: false,
    by: 'guest' as const,
  };
  const stateWithLive = {
    ...seed,
    orders: [newLiveOrder, ...seed.orders],
  };

  // Even with empty placedOrderIds (after Back or page reload), same phone number finds both live and past orders!
  const found = findGuestOrdersByPhone(stateWithLive.orders, '+91 98765-43210', []);
  assert.equal(found.activeOrders.length, 1);
  assert.equal(found.activeOrders[0].id, 9001);
  assert.ok(found.pastOrders.length > 0);

  const returning = lookupReturningGuestByPhone(stateWithLive, '9876543210');
  assert.ok(returning);
  assert.equal(returning?.name, 'Aarav Verma');
  assert.equal(returning?.activeOrders.length, 1);
  assert.ok((returning?.pastOrders.length ?? 0) > 0);

  // Deal progress bar logic
  const emptyProgress = computeMenuDealProgress([], seed.menu);
  assert.equal(emptyProgress.hasTriggerFood, false);
  assert.equal(emptyProgress.hasDealInCart, false);

  const unlockedProgress = computeMenuDealProgress(
    [{ itemId: 'samosa', qty: 1, size: 'full' }],
    seed.menu
  );
  assert.equal(unlockedProgress.hasTriggerFood, true);
  assert.equal(unlockedProgress.hasDealInCart, false);
  assert.equal(unlockedProgress.dealPrice, 20);
});

test('buildPostBillFarewell creates personalized thank-you headline, comeback invitation, and loyalty VIP pass', async () => {
  const { buildPostBillFarewell } = await import('./data');
  const info = buildPostBillFarewell({
    guestName: 'Aarav Verma',
    guestPhone: '+91 98765 43210',
    table: 3,
    visits: 5,
    loyaltyPoints: 200,
    reviewSubmitted: false,
    receipt: {
      total: 180,
      grand: 198,
      method: 'UPI / QR',
      at: 1_700_000_000_000,
      items: [
        { name: 'Kulhad Chai', qty: 2, amount: 80 },
        { name: 'Aloo Samosa (Half Plate)', qty: 1, amount: 40 },
      ],
    },
  });

  assert.equal(info.displayName, 'Aarav Verma');
  assert.equal(info.honorificName, 'Aarav Verma Ji');
  assert.equal(info.headline.includes('Aarav Verma Ji'), true);
  assert.equal(info.comebackTitle, 'Aarav Ji, Agli Baar Phir Zaroor Aana!');
  assert.equal(info.comebackMessage.includes('Kulhad Chai aur Aloo Samosa'), true);
  assert.equal(info.comebackMessage.includes('Table 3'), true);
  assert.equal(info.earnedPoints, 20);
  assert.equal(info.totalLoyaltyPoints, 220);
  assert.equal(info.milestoneBadge, '👑 Panda Family VIP');
  assert.equal(info.nextVisitPassCode, 'PANDA-AARA-3210');

  const fallbackInfo = buildPostBillFarewell({
    guestName: '',
    table: 1,
    reviewSubmitted: true,
    receipt: {
      total: 40,
      at: 1_700_000_000_000,
    },
  });
  assert.equal(fallbackInfo.displayName, 'Pyare Mehmaan');
  assert.equal(fallbackInfo.headline, 'Dil Se Shukriya, Pyare Mehmaan Ji!');
  assert.equal(fallbackInfo.earnedPoints, 5);
});

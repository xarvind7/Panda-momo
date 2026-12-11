import {
  BRAND,
  byId,
  formatPromoBadge,
  linePrice,
  orderEst,
  orderTotal,
  shortId,
  tableStatus,
  type CustomerRecord,
  type MenuItem,
  type Order,
  type PromoOffer,
  type State,
  type TableConfig,
  type TableStatus,
} from './data';

export type CustomerTier = 'vip' | 'regular' | 'new' | 'dormant';
export type CustomerSegmentFilter = 'all' | CustomerTier;
export type CustomerSortKey = 'recent' | 'spend' | 'visits' | 'points' | 'name';
export type ChurnRisk = 'low' | 'medium' | 'high';

export const PRESET_CRM_TAGS: string[] = [
  'VIP',
  'Regular',
  'Chai Fan',
  'Spicy Lover',
  'Family',
  'Corporate',
  'Birthday Month',
  'Jain / Veg Only',
  'Night Owl',
];

export interface CustomerInsight {
  customer: CustomerRecord;
  tier: CustomerTier;
  tierLabel: string;
  orders: Order[];
  orderCount: number;
  totalSpent: number;
  avgOrderValue: number;
  favoriteDish: string | null;
  topDishes: Array<{ name: string; qty: number }>;
  lastOrderLines: Array<{ itemId: string; qty: number }>;
  loyaltyPoints: number;
  daysSinceVisit: number;
  churnRisk: ChurnRisk;
  engagementScore: number;
  nextActionLabel: string;
  nextActionKind: OutreachTemplateKind;
  vipProgressPct: number;
  vipNextStep: string;
  daysUntilBirthday: number | null;
  tags: string[];
  notes: string;
  birthday: string;
}

export interface LoyaltyRewardItem {
  id: string;
  title: string;
  pointsCost: number;
  description: string;
  badge: string;
}

export const LOYALTY_REWARDS_CATALOG: LoyaltyRewardItem[] = [
  {
    id: 'reward_chai',
    title: 'Complimentary Kulhad Chai',
    pointsCost: 50,
    description: '1 Free Kadak Kulhad Masala Chai on active visit',
    badge: '50 pts',
  },
  {
    id: 'reward_momo',
    title: 'Free Steamed Momos Plate',
    pointsCost: 100,
    description: '1 Plate Veg Steamed Momos on the house',
    badge: '100 pts',
  },
  {
    id: 'reward_vip_100',
    title: 'VIP ₹100 Bill Discount',
    pointsCost: 150,
    description: 'Flat ₹100 reward discount on table bill',
    badge: '150 pts',
  },
];

export interface CrmSummary {
  totalCustomers: number;
  vipCount: number;
  regularCount: number;
  dormantCount: number;
  newCount: number;
  repeatRatePct: number;
  totalTrackedRevenue: number;
  avgCustomerLtv: number;
  totalLoyaltyPoints: number;
  upcomingBirthdayCount: number;
  highRiskCount: number;
  avgEngagementScore: number;
}

const DAY_MS = 24 * 3600 * 1000;
const VIP_VISITS_TARGET = 5;
const VIP_SPEND_TARGET = 1000;

export function classifyCustomerTier(
  customer: CustomerRecord,
  totalSpent: number,
  now: number
): CustomerTier {
  const daysSince = Math.max(0, Math.floor((now - customer.lastVisitAt) / DAY_MS));
  const tags = customer.tags || [];
  const hasVipTag = tags.some((t) => t.trim().toLowerCase() === 'vip');

  if (daysSince >= 14 && customer.visits >= 2) {
    return 'dormant';
  }
  if (hasVipTag || customer.visits >= VIP_VISITS_TARGET || totalSpent >= VIP_SPEND_TARGET) {
    return 'vip';
  }
  if (customer.visits >= 2 || totalSpent >= 300) {
    return 'regular';
  }
  return 'new';
}

export function tierDisplayLabel(tier: CustomerTier): string {
  switch (tier) {
    case 'vip':
      return 'VIP';
    case 'regular':
      return 'Regular';
    case 'dormant':
      return 'Follow-up';
    case 'new':
      return 'New';
  }
}

export function computeDaysUntilBirthday(birthday: string, now: number): number | null {
  if (!birthday || !/^\d{4}-\d{2}-\d{2}$/.test(birthday.trim())) return null;
  const [, mmStr, ddStr] = birthday.trim().split('-');
  const month = Number(mmStr) - 1;
  const day = Number(ddStr);
  if (!Number.isFinite(month) || !Number.isFinite(day) || month < 0 || month > 11 || day < 1 || day > 31) {
    return null;
  }
  const today = new Date(now);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  let candidate = new Date(today.getFullYear(), month, day).getTime();
  if (candidate < startOfToday) {
    candidate = new Date(today.getFullYear() + 1, month, day).getTime();
  }
  return Math.round((candidate - startOfToday) / DAY_MS);
}

export function computeChurnRisk(daysSinceVisit: number, visits: number): ChurnRisk {
  if (daysSinceVisit >= 14 && visits >= 2) return 'high';
  if (daysSinceVisit >= 21) return 'high';
  if (daysSinceVisit >= 7) return 'medium';
  return 'low';
}

export function computeEngagementScore(
  daysSinceVisit: number,
  visits: number,
  totalSpent: number,
  loyaltyPoints: number
): number {
  const recencyPts =
    daysSinceVisit <= 2
      ? 35
      : daysSinceVisit <= 7
        ? 28
        : daysSinceVisit <= 14
          ? 18
          : daysSinceVisit <= 30
            ? 8
            : 2;
  const freqPts = Math.min(30, visits * 5);
  const spendPts = Math.min(25, Math.round((totalSpent / 1200) * 25));
  const loyaltyPts = Math.min(10, Math.round((loyaltyPoints / 150) * 10));
  return Math.max(5, Math.min(100, recencyPts + freqPts + spendPts + loyaltyPts));
}

export function recommendNextAction(
  tier: CustomerTier,
  daysUntilBirthday: number | null,
  loyaltyPoints: number,
  visits: number
): { label: string; kind: OutreachTemplateKind } {
  if (daysUntilBirthday !== null && daysUntilBirthday <= 7) {
    return { label: 'Send Birthday Treat', kind: 'birthday' };
  }
  if (tier === 'dormant') {
    return { label: 'Win-Back Offer', kind: 'winback' };
  }
  if (tier === 'vip' || loyaltyPoints >= 100) {
    return { label: 'VIP Reward Invite', kind: 'vip_invite' };
  }
  if (visits <= 1) {
    return { label: '2nd Visit Welcome', kind: 'thanks' };
  }
  return { label: 'Share Active Promo', kind: 'promo' };
}

export function buildCustomerInsights(
  customers: CustomerRecord[],
  orders: Order[],
  menu: MenuItem[],
  now = Date.now()
): CustomerInsight[] {
  const ordersByPhone = new Map<string, Order[]>();
  for (const o of orders) {
    if (!o.customerPhone) continue;
    const list = ordersByPhone.get(o.customerPhone) || [];
    list.push(o);
    ordersByPhone.set(o.customerPhone, list);
  }

  return customers.map((customer) => {
    const custOrders = [...(ordersByPhone.get(customer.phone) || [])].sort(
      (a, b) => b.createdAt - a.createdAt
    );

    let totalSpent = 0;
    const dishCounts = new Map<string, number>();

    for (const o of custOrders) {
      totalSpent += orderTotal(o, menu);
      for (const l of o.lines) {
        dishCounts.set(l.itemId, (dishCounts.get(l.itemId) || 0) + l.qty);
      }
    }

    const topDishesWithId = Array.from(dishCounts.entries())
      .map(([itemId, qty]) => ({ itemId, name: byId(itemId, menu).name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 3);

    const topDishes = topDishesWithId.map(({ name, qty }) => ({ name, qty }));
    const favoriteDish = topDishes[0]?.name ?? null;

    const latestOrder = custOrders[0];
    const lastOrderLines: Array<{ itemId: string; qty: number }> = latestOrder
      ? latestOrder.lines.map((l) => ({ itemId: l.itemId, qty: l.qty }))
      : topDishesWithId.slice(0, 1).map((d) => ({ itemId: d.itemId, qty: 1 }));

    const orderCount = custOrders.length;
    const avgOrderValue = orderCount > 0 ? Math.round(totalSpent / orderCount) : 0;
    const computedPoints = Math.floor(totalSpent / 10) + customer.visits * 5;
    const loyaltyPoints =
      typeof customer.loyaltyPoints === 'number' && Number.isFinite(customer.loyaltyPoints)
        ? Math.max(0, Math.round(customer.loyaltyPoints))
        : computedPoints;

    const daysSinceVisit = Math.max(0, Math.floor((now - customer.lastVisitAt) / DAY_MS));
    const tier = classifyCustomerTier(customer, totalSpent, now);
    const churnRisk = computeChurnRisk(daysSinceVisit, customer.visits);
    const birthday = customer.birthday || '';
    const daysUntilBirthday = computeDaysUntilBirthday(birthday, now);
    const engagementScore = computeEngagementScore(
      daysSinceVisit,
      customer.visits,
      totalSpent,
      loyaltyPoints
    );
    const nextAction = recommendNextAction(tier, daysUntilBirthday, loyaltyPoints, customer.visits);

    const visitRatio = Math.min(1, customer.visits / VIP_VISITS_TARGET);
    const spendRatio = Math.min(1, totalSpent / VIP_SPEND_TARGET);
    const vipProgressPct =
      tier === 'vip' ? 100 : Math.min(99, Math.round(Math.max(visitRatio, spendRatio) * 100));

    let vipNextStep = 'VIP Tier Active';
    if (tier !== 'vip') {
      const visitsLeft = Math.max(0, VIP_VISITS_TARGET - customer.visits);
      const spendLeft = Math.max(0, Math.ceil(VIP_SPEND_TARGET - totalSpent));
      if (visitsLeft > 0 && spendLeft > 0) {
        vipNextStep = `${visitsLeft} visits ya ₹${spendLeft} aur for VIP`;
      } else {
        vipNextStep = 'VIP eligible on next visit';
      }
    }

    return {
      customer,
      tier,
      tierLabel: tierDisplayLabel(tier),
      orders: custOrders,
      orderCount,
      totalSpent,
      avgOrderValue,
      favoriteDish,
      topDishes,
      lastOrderLines,
      loyaltyPoints,
      daysSinceVisit,
      churnRisk,
      engagementScore,
      nextActionLabel: nextAction.label,
      nextActionKind: nextAction.kind,
      vipProgressPct,
      vipNextStep,
      daysUntilBirthday,
      tags: Array.isArray(customer.tags) ? customer.tags : [],
      notes: customer.notes || '',
      birthday,
    };
  });
}

export function getUpcomingBirthdays(
  insights: CustomerInsight[],
  withinDays = 30
): CustomerInsight[] {
  return insights
    .filter((i) => i.daysUntilBirthday !== null && i.daysUntilBirthday <= withinDays)
    .sort((a, b) => (a.daysUntilBirthday ?? 999) - (b.daysUntilBirthday ?? 999));
}

export function filterAndSortCustomers(
  insights: CustomerInsight[],
  segment: CustomerSegmentFilter,
  query: string,
  sortBy: CustomerSortKey
): CustomerInsight[] {
  const q = query.trim().toLowerCase();

  const filtered = insights.filter((item) => {
    if (segment !== 'all' && item.tier !== segment) return false;
    if (!q) return true;
    const nameMatch = item.customer.name.toLowerCase().includes(q);
    const phoneMatch = item.customer.phone.includes(q);
    const tagMatch = item.tags.some((t) => t.toLowerCase().includes(q));
    const dishMatch = (item.favoriteDish || '').toLowerCase().includes(q);
    const notesMatch = item.notes.toLowerCase().includes(q);
    return nameMatch || phoneMatch || tagMatch || dishMatch || notesMatch;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'spend':
        return b.totalSpent - a.totalSpent || b.customer.visits - a.customer.visits;
      case 'visits':
        return b.customer.visits - a.customer.visits || b.totalSpent - a.totalSpent;
      case 'points':
        return b.loyaltyPoints - a.loyaltyPoints || b.totalSpent - a.totalSpent;
      case 'name':
        return a.customer.name.localeCompare(b.customer.name);
      case 'recent':
      default:
        return b.customer.lastVisitAt - a.customer.lastVisitAt;
    }
  });
}

export function computeCrmSummary(insights: CustomerInsight[]): CrmSummary {
  const totalCustomers = insights.length;
  let vipCount = 0;
  let regularCount = 0;
  let dormantCount = 0;
  let newCount = 0;
  let repeatCount = 0;
  let totalTrackedRevenue = 0;
  let totalLoyaltyPoints = 0;
  let upcomingBirthdayCount = 0;
  let highRiskCount = 0;
  let totalEngagement = 0;

  for (const item of insights) {
    if (item.tier === 'vip') vipCount += 1;
    else if (item.tier === 'regular') regularCount += 1;
    else if (item.tier === 'dormant') dormantCount += 1;
    else newCount += 1;

    if (item.customer.visits >= 2) repeatCount += 1;
    if (item.daysUntilBirthday !== null && item.daysUntilBirthday <= 30) {
      upcomingBirthdayCount += 1;
    }
    if (item.churnRisk === 'high') highRiskCount += 1;
    totalTrackedRevenue += item.totalSpent;
    totalLoyaltyPoints += item.loyaltyPoints;
    totalEngagement += item.engagementScore;
  }

  return {
    totalCustomers,
    vipCount,
    regularCount,
    dormantCount,
    newCount,
    repeatRatePct: totalCustomers > 0 ? Math.round((repeatCount / totalCustomers) * 100) : 0,
    totalTrackedRevenue,
    avgCustomerLtv: totalCustomers > 0 ? Math.round(totalTrackedRevenue / totalCustomers) : 0,
    totalLoyaltyPoints,
    upcomingBirthdayCount,
    highRiskCount,
    avgEngagementScore: totalCustomers > 0 ? Math.round(totalEngagement / totalCustomers) : 0,
  };
}

export interface ParsedBulkCustomerRow {
  name: string;
  phone: string;
  tags: string[];
  loyaltyPoints: number;
}

export function parseBulkCustomersInput(rawText: string): {
  validRows: ParsedBulkCustomerRow[];
  skippedCount: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const byPhone = new Map<string, ParsedBulkCustomerRow>();
  let skippedCount = 0;

  for (const line of lines) {
    // Skip header lines like "Name, Phone, Tags"
    if (/^name\s*[,|\t]/i.test(line) && !/\d{10}/.test(line)) {
      continue;
    }

    const phoneMatch = line.match(/(?:\+?91[-\s]?)?([6-9]\d{9})\b/) || line.match(/\b(\d{10})\b/);
    if (!phoneMatch) {
      skippedCount += 1;
      continue;
    }

    const phone = phoneMatch[1];
    const parts = line
      .split(/[,|\t;]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    let name = '';
    const tags: string[] = [];
    let loyaltyPoints = 25;

    if (parts.length >= 2) {
      for (const part of parts) {
        const digitsOnly = part.replace(/\D/g, '');
        if (digitsOnly.endsWith(phone) && digitsOnly.length <= 12) {
          continue;
        }
        if (/^\d+$/.test(part)) {
          loyaltyPoints = Math.max(0, Math.min(10000, Number(part)));
          continue;
        }
        if (!name && /[a-zA-Z\u0900-\u097F]/.test(part)) {
          name = part.replace(/^["']|["']$/g, '').trim();
        } else if (part.length >= 2) {
          tags.push(part.replace(/^["']|["']$/g, '').trim());
        }
      }
    } else {
      name = line
        .replace(phoneMatch[0], '')
        .replace(/[-:|,]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    if (!name || name.length < 2) {
      name = `Guest ${phone.slice(-4)}`;
    }

    if (!byPhone.has(phone)) {
      byPhone.set(phone, {
        name: name.slice(0, 48),
        phone,
        tags: tags.length > 0 ? tags.slice(0, 6) : ['Regular'],
        loyaltyPoints,
      });
    }
  }

  return {
    validRows: Array.from(byPhone.values()),
    skippedCount,
  };
}

export type OutreachTemplateKind = 'promo' | 'thanks' | 'winback' | 'birthday' | 'vip_invite';

export const CAMPAIGN_TEMPLATES: Record<
  OutreachTemplateKind,
  { label: string; body: string }
> = {
  promo: {
    label: 'Active Promo Offer',
    body: 'Namaste {name}! {brand} ki taraf se aapke liye special offer: {offer}. Agli visit par bill par turant discount pao!',
  },
  winback: {
    label: 'Comeback Win-Back',
    body: 'Namaste {name}! {brand} mein aapko kaafi time se miss kar rahe hain. Aapka favourite {dish} aur {points} loyalty points aapka intezaar kar rahe hain — is hafte aaiye aur special discount paaiye!',
  },
  vip_invite: {
    label: 'VIP Loyalty Reward',
    body: 'Hello {name} ji! Aap {brand} ke valued VIP guest hain aur aapke paas {points} loyalty points hain. Is weekend aaiye aur priority table + complimentary chai enjoy kijiye!',
  },
  birthday: {
    label: 'Birthday Treat',
    body: 'Happy Birthday {name} ji! {brand} ki poori team ki taraf se dher saari shubhkamnayein. Apne birthday celebration par aaiye aur hamari taraf se special birthday treat + discount paaiye!',
  },
  thanks: {
    label: 'Thank You Note',
    body: 'Thank you {name} ji {brand} visit karne ke liye! Umeed hai aapko {dish} aur hamari service pasand aayi hogi. Phir milte hain jaldi!',
  },
};

export function renderWhatsAppTemplate(
  template: string,
  insight: Pick<CustomerInsight, 'customer' | 'loyaltyPoints' | 'favoriteDish'>,
  activePromo?: PromoOffer | null,
  brandName?: string
): string {
  const activeBrand = (brandName || BRAND).trim() || BRAND;
  const firstName = insight.customer.name.trim().split(/\s+/)[0] || 'Guest';
  const offerText = activePromo
    ? `"${activePromo.title}" (${formatPromoBadge(activePromo)})`
    : 'special dining discount';
  const dishText = insight.favoriteDish || 'garam momos & kadak chai';

  return template
    .replace(/\{name\}/gi, firstName)
    .replace(/\{brand\}/gi, activeBrand)
    .replace(/Panda Momo/gi, activeBrand)
    .replace(/\{points\}/gi, String(insight.loyaltyPoints))
    .replace(/\{dish\}/gi, dishText)
    .replace(/\{offer\}/gi, offerText);
}

export function buildCustomWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppMessageUrl(
  customer: Pick<CustomerRecord, 'name' | 'phone'>,
  kind: OutreachTemplateKind,
  activePromo?: PromoOffer | null,
  brandName?: string
): string {
  const activeBrand = (brandName || BRAND).trim() || BRAND;
  const firstName = customer.name.trim().split(/\s+/)[0] || 'Guest';
  let text = '';

  if (kind === 'promo') {
    if (activePromo) {
      const badge = formatPromoBadge(activePromo);
      text = `Namaste ${firstName}! ${activeBrand} ki taraf se aapke liye special offer: "${activePromo.title}" (${badge}). Agli visit par bill par turant discount pao!`;
    } else {
      text = `Namaste ${firstName}! ${activeBrand} mein aapka swagat hai. Is hafte hamare naye specials try karne zaroor aaiye!`;
    }
  } else if (kind === 'winback') {
    text = `Namaste ${firstName}! ${activeBrand} mein aapko kaafi time se miss kar rahe hain. Is hafte aaiye aur garam momos & kadak chai par special welcome discount paaiye!`;
  } else if (kind === 'birthday') {
    text = `Happy Birthday ${firstName} ji! ${activeBrand} ki taraf se dher saari shubhkamnayein. Aaj ya is hafte visit kijiye aur special birthday treat paaiye!`;
  } else if (kind === 'vip_invite') {
    text = `Namaste ${firstName} ji! Aap ${activeBrand} ke VIP guest hain — is weekend aaiye aur priority service + special VIP offer enjoy kijiye!`;
  } else {
    text = `Thank you ${firstName} ji ${activeBrand} visit karne ke liye! Umeed hai aapko khana pasand aaya hoga. Phir milte hain jaldi!`;
  }

  return `https://wa.me/91${customer.phone}?text=${encodeURIComponent(text)}`;
}

// ==================== ADVANCED ANALYTICS INTELLIGENCE ====================

export interface CategoryRevenueRow {
  category: string;
  unitsSold: number;
  revenue: number;
  sharePct: number;
}

export function computeCategoryRevenue(orders: Order[], menu: MenuItem[]): CategoryRevenueRow[] {
  const byCat = new Map<string, { unitsSold: number; revenue: number }>();
  let totalRev = 0;

  for (const o of orders) {
    for (const line of o.lines) {
      const item = byId(line.itemId, menu);
      const rev = linePrice(line, menu);
      const entry = byCat.get(item.cat) || { unitsSold: 0, revenue: 0 };
      entry.unitsSold += line.qty;
      entry.revenue += rev;
      byCat.set(item.cat, entry);
      totalRev += rev;
    }
  }

  return Array.from(byCat.entries())
    .map(([category, data]) => ({
      category,
      unitsSold: data.unitsSold,
      revenue: data.revenue,
      sharePct: totalRev > 0 ? Math.round((data.revenue / totalRev) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface ChannelSplitSummary {
  dineOrders: number;
  dineRevenue: number;
  whatsappOrders: number;
  whatsappRevenue: number;
  dineSharePct: number;
}

export function computeChannelSplit(orders: Order[], menu: MenuItem[]): ChannelSplitSummary {
  let dineOrders = 0;
  let dineRevenue = 0;
  let whatsappOrders = 0;
  let whatsappRevenue = 0;

  for (const o of orders) {
    const rev = orderTotal(o, menu);
    if (o.channel === 'whatsapp') {
      whatsappOrders += 1;
      whatsappRevenue += rev;
    } else {
      dineOrders += 1;
      dineRevenue += rev;
    }
  }

  const totalRev = dineRevenue + whatsappRevenue;
  return {
    dineOrders,
    dineRevenue,
    whatsappOrders,
    whatsappRevenue,
    dineSharePct: totalRev > 0 ? Math.round((dineRevenue / totalRev) * 100) : 100,
  };
}

export interface TablePerformanceRow {
  tableNum: number;
  waiter: string;
  orderCount: number;
  revenue: number;
  avgTicket: number;
  liveStatus: TableStatus;
}

export function computeTablePerformance(
  tables: TableConfig[],
  orders: Order[],
  menu: MenuItem[],
  state: State
): TablePerformanceRow[] {
  const stats = new Map<number, { orderCount: number; revenue: number }>();

  for (const o of orders) {
    if (o.table === null) continue;
    const entry = stats.get(o.table) || { orderCount: 0, revenue: 0 };
    entry.orderCount += 1;
    entry.revenue += orderTotal(o, menu);
    stats.set(o.table, entry);
  }

  return [...tables]
    .sort((a, b) => a.num - b.num)
    .map((t) => {
      const s = stats.get(t.num) || { orderCount: 0, revenue: 0 };
      return {
        tableNum: t.num,
        waiter: t.waiter,
        orderCount: s.orderCount,
        revenue: s.revenue,
        avgTicket: s.orderCount > 0 ? Math.round(s.revenue / s.orderCount) : 0,
        liveStatus: tableStatus(state, t.num),
      };
    })
    .sort((a, b) => b.revenue - a.revenue || a.tableNum - b.tableNum);
}

export interface WaiterPerformanceRow {
  waiter: string;
  tablesAssigned: number;
  orderCount: number;
  revenue: number;
  tipsEarned: number;
  avgTicket: number;
}

export function computeWaiterPerformance(
  tables: TableConfig[],
  orders: Order[],
  menu: MenuItem[]
): WaiterPerformanceRow[] {
  const tableToWaiter = new Map<number, string>();
  const byWaiter = new Map<
    string,
    { tablesAssigned: number; orderCount: number; revenue: number; tipsEarned: number }
  >();

  for (const t of tables) {
    const w = (t.waiter || 'Staff').trim();
    tableToWaiter.set(t.num, w);
    const entry = byWaiter.get(w) || {
      tablesAssigned: 0,
      orderCount: 0,
      revenue: 0,
      tipsEarned: 0,
    };
    entry.tablesAssigned += 1;
    byWaiter.set(w, entry);
  }

  for (const o of orders) {
    if (o.table === null) continue;
    const w = (o.servedBy || tableToWaiter.get(o.table) || 'Staff').trim();
    const entry = byWaiter.get(w) || {
      tablesAssigned: 0,
      orderCount: 0,
      revenue: 0,
      tipsEarned: 0,
    };
    entry.orderCount += 1;
    entry.revenue += orderTotal(o, menu);
    entry.tipsEarned += o.tip || 0;
    byWaiter.set(w, entry);
  }

  return Array.from(byWaiter.entries())
    .map(([waiter, s]) => ({
      waiter,
      tablesAssigned: s.tablesAssigned,
      orderCount: s.orderCount,
      revenue: s.revenue,
      tipsEarned: s.tipsEarned,
      avgTicket: s.orderCount > 0 ? Math.round(s.revenue / s.orderCount) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.orderCount - a.orderCount);
}

export interface PromoAndRetentionRoi {
  repeatCustomerRevenue: number;
  firstTimeRevenue: number;
  repeatRevenueSharePct: number;
  activePromosCount: number;
  rewardEligibleGuests: number;
}

export function computePromoAndRetentionRoi(
  orders: Order[],
  customers: CustomerRecord[],
  menu: MenuItem[],
  promos: PromoOffer[] = []
): PromoAndRetentionRoi {
  const visitsByPhone = new Map<string, number>();
  let rewardEligibleGuests = 0;
  for (const c of customers) {
    visitsByPhone.set(c.phone, c.visits);
    if ((c.loyaltyPoints ?? 0) >= 50) {
      rewardEligibleGuests += 1;
    }
  }

  let repeatCustomerRevenue = 0;
  let firstTimeRevenue = 0;

  for (const o of orders) {
    const rev = orderTotal(o, menu);
    const visits = o.customerPhone ? visitsByPhone.get(o.customerPhone) || 1 : 1;
    if (visits >= 2) {
      repeatCustomerRevenue += rev;
    } else {
      firstTimeRevenue += rev;
    }
  }

  const totalRev = repeatCustomerRevenue + firstTimeRevenue;
  return {
    repeatCustomerRevenue,
    firstTimeRevenue,
    repeatRevenueSharePct: totalRev > 0 ? Math.round((repeatCustomerRevenue / totalRev) * 100) : 0,
    activePromosCount: promos.filter((p) => p.active).length,
    rewardEligibleGuests,
  };
}

export interface KitchenSlaMetrics {
  trackedCount: number;
  avgPrepMin: number;
  avgEstMin: number;
  onTimePct: number;
}

export function computeKitchenSla(orders: Order[], menu: MenuItem[]): KitchenSlaMetrics {
  let trackedCount = 0;
  let totalActual = 0;
  let totalEst = 0;
  let onTime = 0;

  for (const o of orders) {
    const doneAt = o.readyAt ?? o.servedAt;
    if (!doneAt || doneAt <= o.createdAt) continue;
    const actualMin = Math.max(1, (doneAt - o.createdAt) / 60000);
    const estMin = Math.max(1, o.etaMin ?? orderEst(o, menu));
    trackedCount += 1;
    totalActual += actualMin;
    totalEst += estMin;
    if (actualMin <= estMin + 2) {
      onTime += 1;
    }
  }

  if (trackedCount === 0) {
    return { trackedCount: 0, avgPrepMin: 0, avgEstMin: 0, onTimePct: 100 };
  }

  return {
    trackedCount,
    avgPrepMin: Math.round((totalActual / trackedCount) * 10) / 10,
    avgEstMin: Math.round((totalEst / trackedCount) * 10) / 10,
    onTimePct: Math.round((onTime / trackedCount) * 100),
  };
}

export interface TierBreakdownRow {
  tier: CustomerTier;
  label: string;
  count: number;
  revenue: number;
  sharePct: number;
}

export function computeTierRevenueBreakdown(insights: CustomerInsight[]): TierBreakdownRow[] {
  const order: CustomerTier[] = ['vip', 'regular', 'new', 'dormant'];
  const map = new Map<CustomerTier, { count: number; revenue: number }>(
    order.map((t) => [t, { count: 0, revenue: 0 }])
  );

  let totalRev = 0;
  for (const item of insights) {
    const bucket = map.get(item.tier)!;
    bucket.count += 1;
    bucket.revenue += item.totalSpent;
    totalRev += item.totalSpent;
  }

  return order.map((tier) => {
    const b = map.get(tier)!;
    return {
      tier,
      label: tierDisplayLabel(tier),
      count: b.count,
      revenue: b.revenue,
      sharePct: totalRev > 0 ? Math.round((b.revenue / totalRev) * 100) : 0,
    };
  });
}

export function formatRelativeVisit(ts: number, now: number): string {
  const diffMin = Math.max(0, Math.floor((now - ts) / 60000));
  if (diffMin < 1) return 'Abhi';
  if (diffMin < 60) return `${diffMin}m pehle`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h pehle`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d pehle`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function customersToCsv(insights: CustomerInsight[]): string {
  const headers = [
    'Name',
    'Phone',
    'Segment',
    'Engagement Score',
    'Churn Risk',
    'Visits',
    'Orders',
    'Total Spend (INR)',
    'Loyalty Points',
    'Favorite Dish',
    'Tags',
    'Birthday',
    'Notes',
  ];

  const rows = insights.map((item) => [
    item.customer.name,
    `+91 ${item.customer.phone}`,
    item.tierLabel,
    `${item.engagementScore}/100`,
    item.churnRisk.toUpperCase(),
    item.customer.visits,
    item.orderCount,
    item.totalSpent,
    item.loyaltyPoints,
    item.favoriteDish || '',
    item.tags.join('; '),
    item.birthday,
    item.notes,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
}

export function analyticsSummaryToCsv(
  scopeLabel: string,
  categories: CategoryRevenueRow[],
  tables: TablePerformanceRow[],
  brandName?: string
): string {
  const activeBrand = (brandName || BRAND).trim() || BRAND;
  const lines: Array<Array<string | number>> = [
    [`${activeBrand} Executive Analytics Report`, scopeLabel, new Date().toISOString().slice(0, 10)],
    [],
    ['CATEGORY PERFORMANCE'],
    ['Category', 'Units Sold', 'Revenue (INR)', 'Share (%)'],
    ...categories.map((c) => [c.category, c.unitsSold, c.revenue, `${c.sharePct}%`]),
    [],
    ['TABLE PERFORMANCE'],
    ['Table', 'Waiter', 'Orders', 'Revenue (INR)', 'Avg Ticket (INR)', 'Live Status'],
    ...tables.map((t) => [`Table ${t.tableNum}`, t.waiter, t.orderCount, t.revenue, t.avgTicket, t.liveStatus]),
  ];

  return lines.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

// ==================== ORDER HISTORY HELPERS ====================

export type OrderHistoryStatusFilter = 'all' | 'paid' | 'unpaid' | Order['status'];
export type OrderHistoryChannelFilter = 'all' | 'dine' | 'whatsapp';
export type OrderHistorySortKey = 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';

export interface OrderHistoryRow {
  order: Order;
  shortOrderId: string;
  totalAmount: number;
  subtotalAmount: number;
  tipAmount: number;
  itemCount: number;
  itemsSummary: string;
  customerLabel: string;
  locationLabel: string;
  timestamp: number;
  formattedTime: string;
  relativeTime: string;
  statusLabel: string;
  paymentStatusLabel: string;
}

export interface OrderHistorySummary {
  totalOrders: number;
  totalRevenue: number;
  paidOrdersCount: number;
  paidRevenue: number;
  avgOrderValue: number;
}

export function formatOrderTimestamp(ts: number): string {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function buildOrderHistoryRows(
  orders: Order[],
  menu: MenuItem[],
  now = Date.now()
): OrderHistoryRow[] {
  return [...orders]
    .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt))
    .map((order) => {
      const subtotalAmount = order.lines.reduce((s, l) => s + linePrice(l, menu), 0);
      const tipAmount = order.tip || 0;
      const totalAmount = orderTotal(order, menu) + tipAmount;
      const itemCount = order.lines.reduce((s, l) => s + l.qty, 0);
      const itemsSummary = order.lines
        .map((l) => `${l.qty}× ${byId(l.itemId, menu).name}`)
        .join(', ');
      const customerLabel = order.customer
        ? order.customerPhone
          ? `${order.customer} (${order.customerPhone})`
          : order.customer
        : order.customerPhone || 'Walk-in Guest';
      const locationLabel =
        order.channel === 'whatsapp'
          ? 'WhatsApp Delivery'
          : order.table !== null
            ? `Table ${order.table}`
            : 'Counter';
      const timestamp = order.paidAt ?? order.createdAt;
      const statusLabel = order.status.toUpperCase();
      const paymentStatusLabel = order.paid
        ? `PAID${order.method ? ` · ${order.method}` : ''}`
        : 'UNPAID';

      return {
        order,
        shortOrderId: `#${shortId(order.id)}`,
        totalAmount,
        subtotalAmount,
        tipAmount,
        itemCount,
        itemsSummary,
        customerLabel,
        locationLabel,
        timestamp,
        formattedTime: formatOrderTimestamp(timestamp),
        relativeTime: formatRelativeVisit(timestamp, now),
        statusLabel,
        paymentStatusLabel,
      };
    });
}

export function filterAndSortOrderHistory(
  rows: OrderHistoryRow[],
  opts: {
    statusFilter?: OrderHistoryStatusFilter;
    channelFilter?: OrderHistoryChannelFilter;
    query?: string;
    sortBy?: OrderHistorySortKey;
  } = {}
): OrderHistoryRow[] {
  const {
    statusFilter = 'all',
    channelFilter = 'all',
    query = '',
    sortBy = 'newest',
  } = opts;
  const q = query.trim().toLowerCase();

  const filtered = rows.filter((row) => {
    if (statusFilter === 'paid' && !row.order.paid) return false;
    if (statusFilter === 'unpaid' && row.order.paid) return false;
    if (
      statusFilter !== 'all' &&
      statusFilter !== 'paid' &&
      statusFilter !== 'unpaid' &&
      row.order.status !== statusFilter
    ) {
      return false;
    }

    if (channelFilter !== 'all' && row.order.channel !== channelFilter) {
      return false;
    }

    if (!q) return true;

    return (
      row.shortOrderId.toLowerCase().includes(q) ||
      String(row.order.id).toLowerCase().includes(q) ||
      row.customerLabel.toLowerCase().includes(q) ||
      row.locationLabel.toLowerCase().includes(q) ||
      row.itemsSummary.toLowerCase().includes(q) ||
      row.statusLabel.toLowerCase().includes(q) ||
      row.paymentStatusLabel.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return a.timestamp - b.timestamp;
      case 'amount_desc':
        return b.totalAmount - a.totalAmount || b.timestamp - a.timestamp;
      case 'amount_asc':
        return a.totalAmount - b.totalAmount || b.timestamp - a.timestamp;
      case 'newest':
      default:
        return b.timestamp - a.timestamp;
    }
  });
}

export function computeOrderHistorySummary(rows: OrderHistoryRow[]): OrderHistorySummary {
  let totalRevenue = 0;
  let paidOrdersCount = 0;
  let paidRevenue = 0;

  for (const row of rows) {
    totalRevenue += row.totalAmount;
    if (row.order.paid) {
      paidOrdersCount += 1;
      paidRevenue += row.totalAmount;
    }
  }

  return {
    totalOrders: rows.length,
    totalRevenue,
    paidOrdersCount,
    paidRevenue,
    avgOrderValue: rows.length > 0 ? Math.round(totalRevenue / rows.length) : 0,
  };
}

export function orderHistoryRowsToCsv(rows: OrderHistoryRow[]): string {
  const headers = [
    'Order ID',
    'Timestamp',
    'Relative Time',
    'Table / Channel',
    'Source',
    'Customer',
    'Dishes Ordered',
    'Item Count',
    'Status',
    'Payment Status',
    'Subtotal (INR)',
    'Tip (INR)',
    'Total Amount (INR)',
  ];

  const dataRows = rows.map((row) => [
    row.shortOrderId,
    row.formattedTime,
    row.relativeTime,
    row.locationLabel,
    row.order.by === 'guest' ? 'QR Order' : 'Staff POS',
    row.customerLabel,
    row.itemsSummary,
    row.itemCount,
    row.statusLabel,
    row.paymentStatusLabel,
    row.subtotalAmount,
    row.tipAmount,
    row.totalAmount,
  ]);

  return [headers, ...dataRows]
    .map((r) => r.map(escapeCsvCell).join(','))
    .join('\n');
}



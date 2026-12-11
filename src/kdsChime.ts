import { byId, kitchenCardTiming, shortId, type Line, type MenuItem, type Order } from './data';

export type KdsChimeEventType = 'new-order' | 'late-item';

export interface KdsChimeEvent {
  type: KdsChimeEventType;
  key: string;
  orderId: number;
  table: number | null;
  channel: 'dine' | 'whatsapp';
  customer?: string;
  itemName?: string;
  title: string;
  message: string;
}

export interface KdsChimeTrackerState {
  initialized: boolean;
  seenOrderIds: Set<number>;
  alertedLateKeys: Set<string>;
}

export function createInitialKdsChimeTracker(): KdsChimeTrackerState {
  return {
    initialized: false,
    seenOrderIds: new Set<number>(),
    alertedLateKeys: new Set<string>(),
  };
}

export function makeKdsLineKey(orderId: number, lineIndex: number, itemId: string): string {
  return `${orderId}:${lineIndex}:${itemId}`;
}

export function formatOrderTitle(order: Order): string {
  if (order.channel === 'whatsapp') {
    return `WhatsApp · ${order.customer || 'Delivery'}`;
  }
  return `Table ${order.table ?? '?'}${order.customer ? ` · ${order.customer}` : ''}`;
}

/**
 * Pure predicate that determines whether a specific order line in KDS is late:
 * either explicitly marked late by kitchen staff, or its elapsed time exceeds
 * the dish's prep estimate (or overall order prep estimate).
 */
export function isOrderLineLate(
  order: Order,
  line: Line,
  lineIndex: number,
  now: number,
  menu?: MenuItem[],
  manualLateKeys?: ReadonlySet<string>
): boolean {
  if (order.paid || order.status === 'ready' || order.status === 'served') {
    return false;
  }

  const lineKey = makeKdsLineKey(order.id, lineIndex, line.itemId);
  if (manualLateKeys?.has(lineKey)) {
    return true;
  }

  const item = byId(line.itemId, menu);
  const itemPrepSec = Math.max(60, (item?.prep || 6) * 60);
  const elapsedSec = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  if (elapsedSec > itemPrepSec) {
    return true;
  }

  return kitchenCardTiming(order, now, menu).isLate;
}

/**
 * Pure KDS chime detection engine.
 * - On first hydration (`initialized === false`), records currently active order IDs
 *   and already-late item keys without firing spurious chimes.
 * - On subsequent snapshots, emits:
 *   1) `'new-order'` whenever a brand-new active table/delivery order arrives.
 *   2) `'late-item'` whenever any active order item newly becomes late (auto-overdue
 *      or manually marked late), deduplicated per item key.
 */
export function detectKdsChimeEvents(
  orders: Order[],
  now: number,
  menu: MenuItem[] | undefined,
  prev: KdsChimeTrackerState,
  manualLateKeys?: ReadonlySet<string>
): { events: KdsChimeEvent[]; nextState: KdsChimeTrackerState } {
  const activeOrders = orders.filter((o) => !o.paid && o.status !== 'served');
  const nextSeenOrderIds = new Set<number>();
  const nextAlertedLateKeys = new Set<string>();
  const events: KdsChimeEvent[] = [];

  for (const order of activeOrders) {
    nextSeenOrderIds.add(order.id);
    const title = formatOrderTitle(order);

    // 1. Detect newly placed table / delivery order
    if (prev.initialized && !prev.seenOrderIds.has(order.id) && order.status === 'new') {
      const totalQty = order.lines.reduce((sum, l) => sum + l.qty, 0);
      events.push({
        type: 'new-order',
        key: `order:${order.id}`,
        orderId: order.id,
        table: order.table,
        channel: order.channel,
        customer: order.customer,
        title,
        message: `${title} — New order #${shortId(order.id)} (${totalQty} item${totalQty === 1 ? '' : 's'})`,
      });
    }

    // 2. Detect newly late items within active non-ready orders
    if (order.status !== 'ready') {
      order.lines.forEach((line, idx) => {
        const lineKey = makeKdsLineKey(order.id, idx, line.itemId);
        const late = isOrderLineLate(order, line, idx, now, menu, manualLateKeys);
        if (late) {
          nextAlertedLateKeys.add(lineKey);
          if (prev.initialized && !prev.alertedLateKeys.has(lineKey)) {
            const item = byId(line.itemId, menu);
            events.push({
              type: 'late-item',
              key: `late:${lineKey}`,
              orderId: order.id,
              table: order.table,
              channel: order.channel,
              customer: order.customer,
              itemName: item.name,
              title,
              message: `${title} — ${line.qty}× ${item.name} is late`,
            });
          }
        }
      });
    }
  }

  return {
    events,
    nextState: {
      initialized: true,
      seenOrderIds: nextSeenOrderIds,
      alertedLateKeys: nextAlertedLateKeys,
    },
  };
}

// ============================================================================
// Web Audio API Kitchen Display (KDS) Bell & Late-Alert Synthesizer
// ============================================================================

const CHIME_STORAGE_KEY = 'chime';
let kdsAudioCtx: AudioContext | null = null;
let kdsChimeCount = 0;

export function isKdsChimeEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(CHIME_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function getKdsAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!kdsAudioCtx) {
    try {
      kdsAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (kdsAudioCtx.state === 'suspended') {
    void kdsAudioCtx.resume().catch(() => {});
  }
  return kdsAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  offsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const start = ctx.currentTime + offsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

/**
 * Plays a distinct Web Audio kitchen notification chime:
 * - `'new-order'`: bright restaurant pass-counter service bell chord (ascending chime).
 * - `'late-item'`: urgent double-pulse kitchen timer alert (high-low warning tone).
 */
export function playKdsChime(
  type: KdsChimeEventType,
  opts?: { force?: boolean }
): boolean {
  if (typeof window === 'undefined') return false;
  if (!opts?.force && !isKdsChimeEnabled()) return false;

  kdsChimeCount += 1;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.lastKdsChime = type;
    document.documentElement.dataset.kdsChimeCount = String(kdsChimeCount);
  }

  const ctx = getKdsAudioContext();
  if (!ctx) return true;

  try {
    if (type === 'new-order') {
      // Bright pass-counter service bell: E5 -> A5 -> D6 with crisp harmonic shimmer
      playTone(ctx, 659.25, 0.0, 0.24, 0.22, 'sine');
      playTone(ctx, 1318.5, 0.0, 0.16, 0.07, 'triangle');
      playTone(ctx, 880.0, 0.14, 0.28, 0.24, 'sine');
      playTone(ctx, 1760.0, 0.14, 0.18, 0.08, 'triangle');
      playTone(ctx, 1174.66, 0.28, 0.36, 0.22, 'sine');
    } else {
      // Urgent double-pulse late item alert: B5 -> F#5 (x2)
      playTone(ctx, 987.77, 0.0, 0.16, 0.22, 'triangle');
      playTone(ctx, 739.99, 0.14, 0.18, 0.2, 'triangle');
      playTone(ctx, 987.77, 0.34, 0.16, 0.24, 'triangle');
      playTone(ctx, 739.99, 0.48, 0.24, 0.22, 'triangle');
    }
  } catch {
    // Ignore autoplay/Web Audio restrictions
  }
  return true;
}

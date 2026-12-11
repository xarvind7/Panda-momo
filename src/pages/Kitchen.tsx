import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  Clock,
  Flame,
  Volume2,
  X,
} from 'lucide-react';
import {
  byId,
  fmtMMSS,
  kitchenCardTiming,
  SECTIONS,
  shortId,
  type Section,
  type Status,
} from '../data';
import {
  createInitialKdsChimeTracker,
  detectKdsChimeEvents,
  isOrderLineLate,
  makeKdsLineKey,
  playKdsChime,
  type KdsChimeEvent,
} from '../kdsChime';
import {
  isChimeEnabled,
  setChimeEnabled,
  setOrderStatus,
  useNow,
  useStore,
} from '../store';
import { showSakugaToast } from '../sakuga';
import { DishThumb, SakugaProgress, SPRING } from '../ui';
import Nav from './Nav';

type Filter = 'All' | Section;
type StatusTab = 'all' | Extract<Status, 'new' | 'cooking' | 'ready'> | 'late';

export default function Kitchen() {
  const state = useStore();
  const now = useNow(1000);

  const [station, setStation] = useState<Filter>('All');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [chimeOn, setChimeOn] = useState<boolean>(() => isChimeEnabled());
  const [manualLateKeys, setManualLateKeys] = useState<Set<string>>(() => new Set());
  const [lastAlert, setLastAlert] = useState<KdsChimeEvent | null>(null);

  const trackerRef = useRef(createInitialKdsChimeTracker());

  // Live KDS audio chime monitor: fires distinct chimes for newly placed table orders
  // and whenever any active order item becomes late (overdue or manually marked late).
  useEffect(() => {
    const { events, nextState } = detectKdsChimeEvents(
      state.orders,
      now,
      state.menu,
      trackerRef.current,
      manualLateKeys
    );
    trackerRef.current = nextState;

    if (events.length === 0) return;

    // Prioritize alerting late items and new orders cleanly
    const latestEvent = events[events.length - 1];
    setLastAlert(latestEvent);

    const hasLate = events.some((ev) => ev.type === 'late-item');
    const hasNew = events.some((ev) => ev.type === 'new-order');

    if (chimeOn) {
      if (hasNew) {
        playKdsChime('new-order');
      }
      if (hasLate) {
        if (hasNew) {
          window.setTimeout(() => playKdsChime('late-item'), 520);
        } else {
          playKdsChime('late-item');
        }
      }
    }

    if (latestEvent.type === 'late-item') {
      showSakugaToast(latestEvent.message, 'red', 'LATE!');
    } else {
      showSakugaToast(latestEvent.message, 'gold', 'NEW ORDER');
    }
  }, [state.orders, state.menu, now, manualLateKeys, chimeOn]);

  // Clean up manual late flags for orders that are no longer active
  useEffect(() => {
    const activeIds = new Set(
      state.orders
        .filter((o) => !o.paid && o.status !== 'served' && o.status !== 'ready')
        .map((o) => o.id)
    );
    setManualLateKeys((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      for (const k of prev) {
        const orderId = Number(k.split(':')[0]);
        if (activeIds.has(orderId)) {
          next.add(k);
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [state.orders]);

  const activeOrders = useMemo(() => {
    return state.orders
      .filter((o) => !o.paid && o.status !== 'served')
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [state.orders]);

  const enrichedOrders = useMemo(() => {
    return activeOrders.map((order) => {
      const timing = kitchenCardTiming(order, now, state.menu);
      const lateLineKeys = new Set<string>();
      order.lines.forEach((line, idx) => {
        if (isOrderLineLate(order, line, idx, now, state.menu, manualLateKeys)) {
          lateLineKeys.add(makeKdsLineKey(order.id, idx, line.itemId));
        }
      });
      const hasLateItem = lateLineKeys.size > 0;
      const isCardLate = order.status !== 'ready' && (timing.isLate || hasLateItem);
      return { order, timing, lateLineKeys, isCardLate };
    });
  }, [activeOrders, now, state.menu, manualLateKeys]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: enrichedOrders.length,
      new: 0,
      cooking: 0,
      ready: 0,
      late: 0,
      lateItems: 0,
    };
    for (const entry of enrichedOrders) {
      if (entry.order.status === 'new') counts.new += 1;
      else if (entry.order.status === 'cooking') counts.cooking += 1;
      else if (entry.order.status === 'ready') counts.ready += 1;
      if (entry.isCardLate) counts.late += 1;
      counts.lateItems += entry.lateLineKeys.size;
    }
    return counts;
  }, [enrichedOrders]);

  const visibleCards = useMemo(() => {
    return enrichedOrders
      .filter((entry) => {
        if (statusTab === 'all') return true;
        if (statusTab === 'late') return entry.isCardLate;
        return entry.order.status === statusTab;
      })
      .map((entry) => {
        const indexedLines = entry.order.lines
          .map((line, idx) => ({ line, idx }))
          .filter(
            ({ line }) =>
              station === 'All' || byId(line.itemId, state.menu).section === station
          );
        return { ...entry, indexedLines };
      })
      .filter((entry) => entry.indexedLines.length > 0);
  }, [enrichedOrders, station, statusTab, state.menu]);

  function handleToggleChime() {
    const next = !chimeOn;
    setChimeOn(next);
    setChimeEnabled(next, false);
    if (next) {
      playKdsChime('new-order', { force: true });
    }
    showSakugaToast(
      next ? 'Kitchen chime ON ho gayi!' : 'Kitchen chime mute ho gayi.',
      next ? 'green' : 'gold',
      next ? 'DING!' : 'MUTE'
    );
  }

  function handleTestChime() {
    playKdsChime('new-order', { force: true });
    showSakugaToast(
      'Pass bell tested — naye order aur late items par chime bajegi.',
      'gold',
      'BELL OK'
    );
  }

  function handleToggleLineLate(lineKey: string, autoLate: boolean) {
    if (autoLate && !manualLateKeys.has(lineKey)) {
      // Already overdue by prep timer; replay late alert chime on demand
      if (chimeOn) {
        playKdsChime('late-item');
      }
      return;
    }
    setManualLateKeys((prev) => {
      const next = new Set(prev);
      if (next.has(lineKey)) {
        next.delete(lineKey);
      } else {
        next.add(lineKey);
      }
      return next;
    });
  }

  return (
    <div className="dark-page kds-page">
      <Nav active="kitchen" />
      <main className="dark-wrap">
        {/* Editorial KDS Command Header */}
        <div className="dark-head kds-header">
          <div>
            <p className="kds-eyebrow">Kitchen Operations · Pass Counter</p>
            <h1 className="kds-page-title">Kitchen Display</h1>
            <p className="dark-sub tabular-nums">
              {statusCounts.all} active tickets · {statusCounts.new} new ·{' '}
              {statusCounts.late} late · Audio chime alerts for new table orders &amp; late items
            </p>
          </div>
          <div className="kds-audio-controls">
            <button
              type="button"
              className="kds-test-chime-btn"
              onClick={handleTestChime}
              aria-label="Test kitchen audio chime"
            >
              <Volume2 size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>Test Chime</span>
            </button>
            <button
              type="button"
              className={`staff-alert-toggle ${chimeOn ? 'is-on' : ''}`}
              aria-pressed={chimeOn}
              onClick={handleToggleChime}
            >
              {chimeOn ? (
                <Bell size={15} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <BellOff size={15} strokeWidth={2.2} aria-hidden="true" />
              )}
              <span>{chimeOn ? 'Chime: On' : 'Chime: Off'}</span>
            </button>
          </div>
        </div>

        {/* Single-Elevation Live KDS Metrics Strip */}
        <section className="kds-metrics-strip" aria-label="Kitchen queue summary">
          <div className="kds-metric-cell">
            <span className="kds-metric-label">Active Queue</span>
            <strong className="kds-metric-val tabular-nums">{statusCounts.all}</strong>
          </div>
          <div className="kds-metric-cell">
            <span className="kds-metric-label">New Tickets</span>
            <strong className="kds-metric-val tabular-nums">{statusCounts.new}</strong>
          </div>
          <div className="kds-metric-cell">
            <span className="kds-metric-label">Cooking Now</span>
            <strong className="kds-metric-val tabular-nums">{statusCounts.cooking}</strong>
          </div>
          <div className={`kds-metric-cell ${statusCounts.late > 0 ? 'is-late-alert' : ''}`}>
            <span className="kds-metric-label">Late Alerts</span>
            <strong className="kds-metric-val tabular-nums">{statusCounts.late}</strong>
          </div>
          <div className="kds-metric-cell">
            <span className="kds-metric-label">Ready for Pickup</span>
            <strong className="kds-metric-val tabular-nums">{statusCounts.ready}</strong>
          </div>
        </section>

        {/* Live Audible Chime Notification Strip */}
        <AnimatePresence>
          {lastAlert && (
            <motion.div
              key={lastAlert.key}
              role="status"
              aria-live="polite"
              data-testid="kds-chime-banner"
              className={`kds-chime-banner ${
                lastAlert.type === 'late-item' ? 'is-late' : 'is-new'
              }`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <div className="kds-chime-banner-left">
                {lastAlert.type === 'late-item' ? (
                  <AlertTriangle size={16} strokeWidth={2.3} aria-hidden="true" />
                ) : (
                  <Bell size={16} strokeWidth={2.3} aria-hidden="true" />
                )}
                <span className="kds-chime-banner-type">
                  {lastAlert.type === 'late-item' ? 'Late Item Alert' : 'New Table Order'}
                </span>
                <span className="kds-chime-banner-sep" aria-hidden="true">
                  ·
                </span>
                <span className="kds-chime-banner-msg">{lastAlert.message}</span>
              </div>
              <button
                type="button"
                className="kds-chime-dismiss"
                onClick={() => setLastAlert(null)}
                aria-label="Dismiss chime notification"
              >
                <X size={15} strokeWidth={2.3} aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Station + Order Stage Filters */}
        <div className="kds-toolbar">
          <div className="chip-row" role="group" aria-label="Station filter">
            {(['All', ...SECTIONS] as Filter[]).map((st) => (
              <button
                key={st}
                type="button"
                className={`chip-dark ${station === st ? 'on' : ''}`}
                onClick={() => setStation(st)}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="crm-seg-group" role="tablist" aria-label="Order stage filter">
            {(
              [
                { id: 'all', label: 'All', count: statusCounts.all },
                { id: 'new', label: 'New', count: statusCounts.new },
                { id: 'cooking', label: 'Cooking', count: statusCounts.cooking },
                { id: 'late', label: 'Late', count: statusCounts.late },
                { id: 'ready', label: 'Ready', count: statusCounts.ready },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={statusTab === item.id}
                className={`crm-seg-btn ${statusTab === item.id ? 'on' : ''}`}
                onClick={() => setStatusTab(item.id)}
              >
                <span>{item.label}</span>
                <span className="crm-seg-cnt tabular-nums">{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        {visibleCards.length === 0 ? (
          <div className="d-card kds-empty-card">
            <p className="kds-empty-title">
              {activeOrders.length === 0
                ? 'Koi active order nahi hai'
                : 'Is filter mein abhi koi ticket nahi hai'}
            </p>
            <p className="dark-sub">
              {activeOrders.length === 0
                ? 'Jaise hi guest table se order place karega, audio chime bajegi aur ticket yahan dikhega.'
                : 'Doosre station ya stage par switch karke active orders dekhein.'}
            </p>
            {(station !== 'All' || statusTab !== 'all') && (
              <button
                type="button"
                className="btn-outline kds-clear-filter-btn"
                onClick={() => {
                  setStation('All');
                  setStatusTab('all');
                }}
              >
                Filters clear karo
              </button>
            )}
          </div>
        ) : (
          <motion.div layout className="kds-grid">
            <AnimatePresence mode="popLayout">
              {visibleCards.map(({ order, timing, lateLineKeys, isCardLate, indexedLines }) => {
                const { elapsedSec, pct, isAmber } = timing;
                const isReady = order.status === 'ready';
                const title =
                  order.channel === 'whatsapp'
                    ? `WhatsApp · ${order.customer || 'Delivery'}`
                    : `Table ${order.table}${order.customer ? ` · ${order.customer}` : ''}`;
                const channelLabel = order.channel === 'whatsapp' ? 'Delivery' : 'Dine-in';

                return (
                  <motion.article
                    key={order.id}
                    layout
                    data-testid={`kds-ticket-${order.id}`}
                    initial={{ scale: 0.96, y: 12, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: isReady ? 0.65 : 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    transition={SPRING}
                    className={`kds-card ${isCardLate ? 'late' : ''} ${isReady ? 'ready' : ''}`}
                  >
                    <div className="kds-head">
                      <div>
                        <div className="kds-title">{title}</div>
                        <div className="kds-meta-line">
                          <span className="tabular-nums">#{shortId(order.id)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{channelLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="kds-stage-word">{order.status}</span>
                        </div>
                      </div>
                      <div className="kds-timer-col">
                        <div
                          className={`kds-timer tabular-nums ${
                            isCardLate ? 'late' : isAmber ? 'amber' : ''
                          }`}
                        >
                          {fmtMMSS(elapsedSec)}
                        </div>
                        {isCardLate && <span className="kds-late-label">LATE</span>}
                      </div>
                    </div>

                    <SakugaProgress
                      pct={pct}
                      tone={isCardLate ? 'red' : isReady ? 'green' : 'gold'}
                      label={`Order #${shortId(order.id)} progress`}
                    />

                    <div className="kds-lines">
                      {indexedLines.map(({ line: l, idx }) => {
                        const item = byId(l.itemId, state.menu);
                        const lineKey = makeKdsLineKey(order.id, idx, l.itemId);
                        const lineIsLate = lateLineKeys.has(lineKey);
                        const autoLate = isOrderLineLate(order, l, idx, now, state.menu);
                        const manuallyMarked = manualLateKeys.has(lineKey);

                        return (
                          <div
                            key={`${l.itemId}-${idx}`}
                            className={`kds-line ${lineIsLate ? 'is-line-late' : ''}`}
                          >
                            <div className="kds-line-main">
                              <span className="dish-inline-label">
                                <DishThumb
                                  img={item.img}
                                  emoji={item.emoji}
                                  alt={item.name}
                                  className="kds-dish-thumb"
                                  size={28}
                                  decorative
                                />
                                <span className="kds-line-copy">
                                  <span className="kds-line-name">
                                    <strong className="tabular-nums">{l.qty}×</strong> {item.name}
                                    {l.deal ? ' (Deal)' : ''}
                                  </span>
                                  <span className="kds-line-sub tabular-nums">
                                    {item.section} · ~{item.prep} min
                                  </span>
                                </span>
                              </span>
                            </div>

                            {!isReady ? (
                              <button
                                type="button"
                                className={`kds-item-late-btn ${lineIsLate ? 'is-late' : ''}`}
                                aria-pressed={lineIsLate}
                                aria-label={
                                  lineIsLate
                                    ? `${item.name} marked late`
                                    : `Mark ${item.name} late`
                                }
                                title={
                                  autoLate && !manuallyMarked
                                    ? 'Prep timer exceeded — click to replay late chime'
                                    : manuallyMarked
                                      ? 'Click to clear manual late flag'
                                      : 'Mark this item late and trigger chime'
                                }
                                onClick={() => handleToggleLineLate(lineKey, autoLate)}
                              >
                                <Clock size={12} strokeWidth={2.3} aria-hidden="true" />
                                <span>{lineIsLate ? 'Late' : 'Mark late'}</span>
                              </button>
                            ) : (
                              <span className="kds-line-station-ready">Done</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="kds-card-foot">
                      {order.status === 'new' && (
                        <motion.button
                          type="button"
                          className="btn big"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.97 }}
                          transition={SPRING}
                          onClick={() => {
                            setOrderStatus(order.id, 'cooking');
                            showSakugaToast(`${title} banana shuru!`, 'gold', 'SHURU!');
                          }}
                        >
                          <Flame size={16} strokeWidth={2.3} aria-hidden="true" />
                          <span>Banana shuru</span>
                        </motion.button>
                      )}
                      {order.status === 'cooking' && (
                        <motion.button
                          type="button"
                          className="btn big btn-green"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.97 }}
                          transition={SPRING}
                          onClick={() => {
                            setOrderStatus(order.id, 'ready');
                            showSakugaToast(`${title} ready — waiter ko alert gaya!`, 'green', 'READY!');
                          }}
                        >
                          <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                          <span>Ready</span>
                        </motion.button>
                      )}
                      {order.status === 'ready' && (
                        <div className="kds-ready-note">
                          <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                          <span>Waiter ko alert gaya</span>
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
    </div>
  );
}

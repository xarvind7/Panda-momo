import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock,
  Coffee,
  Flame,
  LayoutGrid,
  Map as MapIcon,
  MessageCircle,
  Minus,
  Plus,
  Radio,
  Search,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  agoMin,
  byId,
  catsOf,
  fmt,
  linePrice,
  orderTotal,
  shortId,
  STAFF_METHODS,
  tableBill,
  tableNumsOf,
  tableOrders,
  tableStatus,
  waiterOf,
  type Line,
  type TableStatus,
} from '../data';
import {
  addTable,
  collectFull,
  deleteTable,
  placeOrder,
  playChime,
  resolveCall,
  setOrderStatus,
  simulateWhatsAppOrder,
  useNow,
  useOrderChime,
  useStore,
  useSyncMeta,
} from '../store';
import {
  appendAlertToasts,
  detectNewHelpCalls,
  dispatchBrowserNotification,
  formatHelpCallNotification,
  getActiveCallsByTable,
  getBrowserNotifEnabledPref,
  getBrowserNotificationPermission,
  getFlashingCallTables,
  isExplicitWaiterCall,
  normalizeHelpKind,
  pruneResolvedToasts,
  requestBrowserNotificationPermission,
  setBrowserNotifEnabledPref,
  type BrowserNotifPermission,
  type StaffAlertToastItem,
} from '../staffAlerts';
import { showSakugaToast } from '../sakuga';
import {
  assignTableZoneAndLayout,
  classifyTableFloorState,
  computeFloorSummary,
  matchesFloorFilter,
  type FloorFilterBucket,
  type FloorZoneId,
} from '../floorMap';
import { ConfirmDialog, DishThumb, SPRING } from '../ui';
import Nav from './Nav';

const STATUS_WORD: Record<TableStatus, string> = {
  free: 'Free',
  ordering: 'Ordering',
  cooking: 'Cooking',
  eating: 'Eating',
  bill: 'Bill',
  help: 'HELP',
};

const STAGE_LABELS = ['Free', 'Ordering', 'Cooking', 'Eating'] as const;

export default function Staff() {
  const state = useStore();
  const syncMeta = useSyncMeta();
  const now = useNow(5000);
  useOrderChime();

  const tableNums = useMemo(() => tableNumsOf(state), [state]);
  const [selectedTable, setSelectedTable] = useState<number>(() => tableNums[0] ?? 1);
  const [draft, setDraft] = useState<Line[]>([]);
  const [floorFilter, setFloorFilter] = useState<FloorFilterBucket>('all');
  const [floorViewMode, setFloorViewMode] = useState<'map' | 'grid'>('map');
  const [zoneFilter, setZoneFilter] = useState<'all' | FloorZoneId>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCat, setMenuCat] = useState<string>('ALL');

  // Quick add/delete table controls
  const [showAddTable, setShowAddTable] = useState(false);
  const [newTableNum, setNewTableNum] = useState<string>(() =>
    String(tableNums.length > 0 ? Math.max(...tableNums) + 1 : 1)
  );
  const [newTableWaiter, setNewTableWaiter] = useState('Ali');
  const [tableErr, setTableErr] = useState('');
  const [deleteConfirmNum, setDeleteConfirmNum] = useState<number | null>(null);

  // Live help-call subtle toast & optional browser notification state
  const [helpToasts, setHelpToasts] = useState<StaffAlertToastItem[]>([]);
  const [notifPerm, setNotifPerm] = useState<BrowserNotifPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [browserAlertsOn, setBrowserAlertsOn] = useState<boolean>(() =>
    getBrowserNotifEnabledPref()
  );
  const seenCallIdsRef = useRef<Set<number> | null>(null);
  const toastTimersRef = useRef<Map<number, number>>(new Map());

  const dismissHelpToast = useCallback((callId: number) => {
    const timer = toastTimersRef.current.get(callId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(callId);
    }
    setHelpToasts((prev) => prev.filter((item) => item.id !== callId));
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const scheduleToastDismiss = useCallback((callId: number, delayMs = 9000) => {
    const existingTimer = toastTimersRef.current.get(callId);
    if (existingTimer !== undefined) window.clearTimeout(existingTimer);
    const timerId = window.setTimeout(() => {
      toastTimersRef.current.delete(callId);
      setHelpToasts((prev) => prev.filter((item) => item.id !== callId));
    }, delayMs);
    toastTimersRef.current.set(callId, timerId);
  }, []);

  const pauseToastDismiss = useCallback((callId: number) => {
    const existingTimer = toastTimersRef.current.get(callId);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      toastTimersRef.current.delete(callId);
    }
  }, []);

  // Watch state.calls for newly triggered help requests / Call Waiter alerts
  useEffect(() => {
    if (seenCallIdsRef.current === null) {
      seenCallIdsRef.current = new Set(state.calls.map((c) => c.id));
      return;
    }

    const { newCalls, nextSeenIds } = detectNewHelpCalls(
      state.calls,
      seenCallIdsRef.current
    );
    seenCallIdsRef.current = nextSeenIds;

    // Immediately clear any floating toasts whose calls were resolved elsewhere
    setHelpToasts((prev) => pruneResolvedToasts(prev, state.calls));

    if (newCalls.length === 0) return;

    const incomingToasts: StaffAlertToastItem[] = newCalls.map((call) => ({
      id: call.id,
      table: call.table,
      kind: normalizeHelpKind(call.kind),
      waiter: waiterOf(state, call.table),
      at: call.at,
    }));

    setHelpToasts((prev) => appendAlertToasts(prev, incomingToasts, 3));
    playChime();

    for (const call of newCalls) {
      scheduleToastDismiss(call.id, 9000);

      if (browserAlertsOn && notifPerm === 'granted') {
        const payload = formatHelpCallNotification(call, waiterOf(state, call.table));
        dispatchBrowserNotification(payload, () => {
          setSelectedTable(call.table);
          setDraft([]);
          dismissHelpToast(call.id);
        });
      }
    }
  }, [state, browserAlertsOn, notifPerm, dismissHelpToast, scheduleToastDismiss]);

  async function handleToggleBrowserAlerts() {
    if (notifPerm === 'unsupported') {
      showSakugaToast('In-app alerts active hain (browser notifications unavailable).', 'gold', 'ALERTS');
      return;
    }
    if (notifPerm === 'denied') {
      showSakugaToast('Browser settings me notifications allow karein. In-app toasts active hain.', 'gold', 'BLOCKED');
      return;
    }
    if (notifPerm === 'default') {
      const nextPerm = await requestBrowserNotificationPermission();
      setNotifPerm(nextPerm);
      if (nextPerm === 'granted') {
        setBrowserAlertsOn(true);
        setBrowserNotifEnabledPref(true);
        showSakugaToast('Browser help alerts chalu ho gaye!', 'green', 'ON');
      } else {
        showSakugaToast('In-app floor alerts active rahenge.', 'gold', 'IN-APP');
      }
      return;
    }

    const next = !browserAlertsOn;
    setBrowserAlertsOn(next);
    setBrowserNotifEnabledPref(next);
    showSakugaToast(
      next ? 'Browser help alerts chalu.' : 'Browser alerts muted (in-app toasts on).',
      next ? 'green' : 'gold',
      next ? 'ON' : 'MUTED'
    );
  }

  const browserAlertActive = notifPerm === 'granted' && browserAlertsOn;

  useEffect(() => {
    if (tableNums.length > 0 && !tableNums.includes(selectedTable)) {
      setSelectedTable(tableNums[0]);
      setDraft([]);
    }
  }, [tableNums, selectedTable]);

  const activeTable = tableNums.includes(selectedTable)
    ? selectedTable
    : (tableNums[0] ?? 1);

  const openCalls = useMemo(
    () => state.calls.filter((c) => !c.done).sort((a, b) => a.at - b.at),
    [state.calls]
  );

  const activeCallsByTable = useMemo(
    () => getActiveCallsByTable(state.calls),
    [state.calls]
  );

  const flashingTables = useMemo(
    () => getFlashingCallTables(state.calls),
    [state.calls]
  );

  const activeTableCalls = activeCallsByTable.get(activeTable) ?? [];

  const readyOrders = useMemo(
    () =>
      state.orders
        .filter((o) => !o.paid && o.status === 'ready')
        .sort((a, b) => (a.readyAt ?? a.createdAt) - (b.readyAt ?? b.createdAt)),
    [state.orders]
  );

  const activeWhatsApp = useMemo(
    () =>
      state.orders
        .filter((o) => o.channel === 'whatsapp' && !o.paid)
        .sort((a, b) => b.createdAt - a.createdAt),
    [state.orders]
  );

  const availMenu = useMemo(
    () => state.menu.filter((m) => m.available).sort((a, b) => a.pos - b.pos),
    [state.menu]
  );
  const menuCats = useMemo(() => catsOf(state.menu, true), [state.menu]);
  const filteredWaiterMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return availMenu.filter((m) => {
      if (menuCat !== 'ALL' && m.cat !== menuCat) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.cat.toLowerCase().includes(q);
    });
  }, [availMenu, menuCat, menuSearch]);

  const tableFloorMapData = useMemo(() => {
    const layouts = assignTableZoneAndLayout(tableNums);
    const pendingPayTables = new Set(
      (state.paymentRequests ?? [])
        .filter((pr) => pr.status === 'pending')
        .map((pr) => pr.table)
    );
    return layouts.map((layout) => {
      const t = layout.num;
      const st = tableStatus(state, t);
      const tOrders = tableOrders(state, t);
      const hasReadyOrder = tOrders.some((o) => o.status === 'ready');
      const tCalls = activeCallsByTable.get(t) ?? [];
      const meta = classifyTableFloorState(st, {
        hasPendingPayment: pendingPayTables.has(t),
        hasReadyOrder,
        openCallKinds: tCalls.map((c) => normalizeHelpKind(c.kind)),
      });
      const itemCount = tOrders.reduce(
        (sum, ord) => sum + ord.lines.reduce((acc, l) => acc + l.qty, 0),
        0
      );
      return {
        num: t,
        layout,
        st,
        meta,
        bill: tableBill(state, t),
        orders: tOrders,
        itemCount,
        calls: tCalls,
        hasReadyOrder,
        hasPendingPayment: pendingPayTables.has(t),
      };
    });
  }, [tableNums, state, activeCallsByTable]);

  const floorSummary = useMemo(
    () => computeFloorSummary(tableFloorMapData.map((d) => d.meta)),
    [tableFloorMapData]
  );

  const visibleTableNodes = useMemo(() => {
    return tableFloorMapData.filter((node) => {
      if (zoneFilter !== 'all' && node.layout.zone !== zoneFilter) return false;
      return matchesFloorFilter(node.meta, floorFilter);
    });
  }, [tableFloorMapData, zoneFilter, floorFilter]);

  const selectedTableNode = useMemo(
    () => tableFloorMapData.find((n) => n.num === activeTable) ?? tableFloorMapData[0] ?? null,
    [tableFloorMapData, activeTable]
  );

  const selOrders = useMemo(
    () => tableOrders(state, activeTable),
    [state, activeTable]
  );
  const selBill = useMemo(
    () => tableBill(state, activeTable),
    [state, activeTable]
  );
  const selStatus = tableStatus(state, activeTable);

  function addDraftItem(itemId: string) {
    setDraft((prev) => {
      const idx = prev.findIndex((l) => l.itemId === itemId);
      if (idx === -1) return [...prev, { itemId, qty: 1, size: 'full' }];
      return prev.map((l, i) => (i === idx ? { ...l, qty: l.qty + 1 } : l));
    });
  }

  function setDraftItemQty(itemId: string, nextQty: number) {
    setDraft((prev) => {
      if (nextQty <= 0) return prev.filter((l) => l.itemId !== itemId);
      const idx = prev.findIndex((l) => l.itemId === itemId);
      if (idx === -1) return [...prev, { itemId, qty: nextQty, size: 'full' }];
      return prev.map((l, i) => (i === idx ? { ...l, qty: nextQty } : l));
    });
  }

  function removeDraftItem(itemId: string) {
    setDraft((prev) => prev.filter((l) => l.itemId !== itemId));
  }

  function handleSendDraft() {
    if (draft.length === 0) return;
    placeOrder(activeTable, draft, 'waiter', 'dine');
    showSakugaToast(`Table ${activeTable} ab 'Ordering' state me hai!`, 'gold', 'ORDERING!');
    setDraft([]);
  }

  function handleQuickStartOrder(tableNum: number) {
    const defaultDish = availMenu.find((m) => m.id === 'momo') ?? availMenu[0];
    const defaultChai = availMenu.find((m) => m.id === 'kulhad') ?? availMenu[1];
    const lines: Line[] = [];
    if (defaultDish) lines.push({ itemId: defaultDish.id, qty: 1, size: 'full' });
    if (defaultChai && defaultChai.id !== defaultDish?.id) {
      lines.push({ itemId: defaultChai.id, qty: 2, size: 'full' });
    }
    if (lines.length === 0) return;
    placeOrder(tableNum, lines, 'waiter', 'dine');
    showSakugaToast(`Table ${tableNum} status: Ordering!`, 'gold', 'ORDERING');
  }

  function handleStartCookingTable(tableNum: number) {
    const tOrders = tableOrders(state, tableNum).filter((o) => o.status === 'new');
    if (tOrders.length === 0) return;
    for (const o of tOrders) {
      setOrderStatus(o.id, 'cooking', waiterOf(state, tableNum));
    }
    showSakugaToast(`Table ${tableNum} status: Cooking!`, 'gold', 'COOKING');
  }

  function handleMarkServedTable(tableNum: number) {
    const tOrders = tableOrders(state, tableNum).filter(
      (o) => o.status === 'cooking' || o.status === 'ready' || o.status === 'new'
    );
    if (tOrders.length === 0) return;
    for (const o of tOrders) {
      setOrderStatus(o.id, 'served', waiterOf(state, tableNum));
    }
    showSakugaToast(`Table ${tableNum} status: Eating!`, 'green', 'EATING');
  }

  function handleSetTableFree(tableNum: number, method = 'Cash') {
    collectFull(tableNum, method);
    showSakugaToast(`Table ${tableNum} settled & Free!`, 'green', 'FREE');
  }

  function handleOpenAddTable() {
    const nextNum = tableNums.length > 0 ? Math.max(...tableNums) + 1 : 1;
    setNewTableNum(String(nextNum));
    setTableErr('');
    setShowAddTable((v) => !v);
  }

  function handleAddTable(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(newTableNum);
    const res = addTable(num, newTableWaiter);
    if (!res.ok) {
      setTableErr(res.error || 'Table add nahi ho paya.');
      return;
    }
    setTableErr('');
    setSelectedTable(num);
    setShowAddTable(false);
    setNewTableNum(String(num + 1));
    showSakugaToast(`Table ${num} add ho gaya!`, 'green', 'ADDED!');
  }

  function handleConfirmDeleteTable() {
    if (deleteConfirmNum === null) return;
    const target = deleteConfirmNum;
    const res = deleteTable(target);
    setDeleteConfirmNum(null);
    if (!res.ok) {
      showSakugaToast(res.error || 'Table delete nahi ho paya.', 'red', 'WAIT!');
      return;
    }
    showSakugaToast(`Table ${target} delete ho gaya!`, 'gold', 'REMOVED!');
  }

  return (
    <div className="dark-page">
      <Nav active="staff" />
      <main className="dark-wrap">
        <div className="dark-head">
          <div>
            <h1 className="icon-heading">
              <UtensilsCrossed size={24} strokeWidth={2.3} color="var(--gold)" aria-hidden="true" />
              <span>Waiter Floor Plan Dashboard</span>
            </h1>
            <p className="dark-sub">
              Real-time {tableNums.length}-table visual floor plan · Free, Ordering, Cooking &amp; Eating live status indicators
            </p>
          </div>
          <div className="staff-top-controls">
            <span
              className={`floor-realtime-pill ${syncMeta.connected ? 'is-live' : ''}`}
              data-testid="floor-realtime-sync-badge"
              title="Real-time SSE and store synchronization active"
            >
              <span className="floor-realtime-dot" aria-hidden="true" />
              <Radio size={13} strokeWidth={2.4} aria-hidden="true" />
              <span>LIVE REAL-TIME</span>
              <span className="floor-realtime-occ tabular-nums">
                {floorSummary.occupied}/{floorSummary.total} Active
              </span>
            </span>

            {notifPerm !== 'unsupported' && (
              <button
                type="button"
                className={`staff-alert-toggle ${browserAlertActive ? 'is-on' : ''} ${
                  notifPerm === 'denied' ? 'is-denied' : ''
                }`}
                onClick={handleToggleBrowserAlerts}
                aria-pressed={browserAlertActive}
                title={
                  notifPerm === 'denied'
                    ? 'Browser notifications blocked in site settings'
                    : browserAlertActive
                    ? 'Desktop browser alerts are on (click to mute)'
                    : 'Enable desktop browser alerts for table help requests'
                }
              >
                {browserAlertActive ? (
                  <Bell size={15} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <BellOff size={15} strokeWidth={2.2} aria-hidden="true" />
                )}
                <span>
                  {notifPerm === 'denied'
                    ? 'Floor alerts: In-app'
                    : browserAlertActive
                    ? 'Browser alerts: On'
                    : 'Browser alerts: Off'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Flashing Call Waiter Notification Beacon (activates whenever any table calls waiter/help) */}
        <AnimatePresence>
          {flashingTables.length > 0 && (
            <motion.section
              className="staff-call-beacon"
              role="alert"
              aria-live="assertive"
              aria-label="Active Call Waiter visual alerts"
              data-testid="staff-call-flash-banner"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={SPRING}
            >
              <div className="staff-call-beacon-head">
                <div className="staff-call-beacon-title-wrap">
                  <span className="staff-call-beacon-icon" aria-hidden="true">
                    <BellRing size={19} strokeWidth={2.4} />
                  </span>
                  <div>
                    <div className="staff-call-beacon-kicker">
                      <span className="staff-call-beacon-dot" aria-hidden="true" />
                      <span>
                        CALL WAITER ALERT ·{' '}
                        {flashingTables.map((ft) => `Table ${ft.table}`).join(', ')}
                      </span>
                    </div>
                    <div className="staff-call-beacon-sub">
                      {flashingTables.length === 1
                        ? `Table ${flashingTables[0].table} par guest waiter bula raha hai!`
                        : `${flashingTables.length} tables par active waiter calls hain!`}
                    </div>
                  </div>
                </div>
                <span className="staff-call-beacon-count tabular-nums">
                  {openCalls.length} Active
                </span>
              </div>

              <div className="staff-call-beacon-list">
                <AnimatePresence initial={false}>
                  {openCalls.map((c) => {
                    const kindLabel = normalizeHelpKind(c.kind);
                    const isWaiter = isExplicitWaiterCall(c.kind);
                    return (
                      <motion.div
                        key={c.id}
                        layout
                        className={`staff-call-beacon-row ${isWaiter ? 'is-waiter' : ''}`}
                        data-testid={`staff-call-row-t${c.table}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 14 }}
                        transition={SPRING}
                      >
                        <div className="staff-call-beacon-info">
                          <span className="staff-call-table-pill tabular-nums">
                            T{c.table}
                          </span>
                          <div>
                            <strong className="dish-inline-label">
                              <span>
                                Table {c.table} · {kindLabel}
                              </span>
                            </strong>
                            <div className="staff-call-beacon-meta tabular-nums">
                              Waiter: {waiterOf(state, c.table)} · {agoMin(c.at, now)}m pehle
                            </div>
                          </div>
                        </div>
                        <div className="staff-call-beacon-actions">
                          <button
                            type="button"
                            className="btn-ghost-dark"
                            onClick={() => {
                              setSelectedTable(c.table);
                              setDraft([]);
                            }}
                          >
                            Table {c.table} dekho
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm staff-call-resolve-btn"
                            onClick={() => resolveCall(c.id)}
                          >
                            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                            <span>Aa raha hu</span>
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Ready Orders panel (only when orders are ready to serve) */}
        <AnimatePresence>
          {readyOrders.length > 0 && (
            <motion.section
              className="alerts-box alerts-box-ready"
              aria-label="Ready orders to serve"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING}
            >
              <AnimatePresence initial={false}>
                {readyOrders.map((o) => (
                  <motion.div
                    key={o.id}
                    layout
                    className="alert-row"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={SPRING}
                  >
                    <div>
                      <strong className="dish-inline-label">
                        <UtensilsCrossed size={15} strokeWidth={2.3} color="#5BE39A" aria-hidden="true" />
                        <span>
                          {o.table !== null
                            ? `Table ${o.table} ready hai (#${shortId(o.id)})`
                            : `WhatsApp · ${o.customer || 'Delivery'} ready hai (#${shortId(o.id)})`}
                        </span>
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-green"
                      onClick={() =>
                        setOrderStatus(
                          o.id,
                          'served',
                          o.table !== null ? waiterOf(state, o.table) : 'Delivery'
                        )
                      }
                    >
                      <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      <span>Served</span>
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Real-Time Color-Coded 4-Status Floor Plan Summary Strip (Free, Ordering, Cooking, Eating) */}
        <section
          className="floor-status-kpi-grid"
          aria-label="Real-time table status indicators"
          data-testid="floor-live-status-dashboard"
        >
          {(
            [
              {
                id: 'free' as const,
                title: 'Free',
                sub: 'Available for walk-in & QR',
                count: floorSummary.free,
                cls: 'is-st-free',
              },
              {
                id: 'ordering' as const,
                title: 'Ordering',
                sub: 'New order placed at table',
                count: floorSummary.ordering,
                cls: 'is-st-ordering',
              },
              {
                id: 'cooking' as const,
                title: 'Cooking',
                sub: 'Prepping in kitchen / pass',
                count: floorSummary.cooking,
                cls: 'is-st-cooking',
              },
              {
                id: 'eating' as const,
                title: 'Eating',
                sub: 'Food served · guests dining',
                count: floorSummary.eating,
                cls: 'is-st-eating',
              },
            ] as const
          ).map((card) => {
            const isActive = floorFilter === card.id;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`floor-stat-${card.id}`}
                aria-pressed={isActive}
                className={`floor-kpi-card ${card.cls} ${isActive ? 'is-active' : ''}`}
                onClick={() =>
                  setFloorFilter((curr) => (curr === card.id ? 'all' : card.id))
                }
              >
                <div className="floor-kpi-top">
                  <span className="floor-kpi-badge">
                    <span className={`floor-kpi-dot ${card.cls}`} aria-hidden="true" />
                    <span>{card.title}</span>
                  </span>
                  <strong className="floor-kpi-count tabular-nums">{card.count}</strong>
                </div>
                <div className="floor-kpi-sub">{card.sub}</div>
              </button>
            );
          })}
        </section>

        <div className="two-col">
          {/* Left: Dynamic table floor plan + WhatsApp/Delivery panel */}
          <div className="staff-left-col">
            <section className="d-card floor-map-section" aria-label="Interactive Floor Plan">
              <div className="floor-map-header">
                <div>
                  <span className="floor-map-kicker">
                    REAL-TIME SPATIAL FLOOR PLAN · COLOR-CODED INDICATORS
                  </span>
                  <h2 className="floor-map-heading">
                    Visual Café Floor Plan ({tableNums.length} Tables)
                  </h2>
                </div>

                <div className="floor-map-header-actions">
                  <div
                    className="floor-view-switcher"
                    role="group"
                    aria-label="Floor view mode"
                  >
                    <button
                      type="button"
                      data-testid="floor-view-map-btn"
                      className={`floor-view-btn ${floorViewMode === 'map' ? 'on' : ''}`}
                      onClick={() => setFloorViewMode('map')}
                    >
                      <MapIcon size={14} strokeWidth={2.3} aria-hidden="true" />
                      <span>Floor Plan</span>
                    </button>
                    <button
                      type="button"
                      data-testid="floor-view-grid-btn"
                      className={`floor-view-btn ${floorViewMode === 'grid' ? 'on' : ''}`}
                      onClick={() => setFloorViewMode('grid')}
                    >
                      <LayoutGrid size={14} strokeWidth={2.3} aria-hidden="true" />
                      <span>Compact Grid</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleOpenAddTable}
                  >
                    {showAddTable ? (
                      <>
                        <X size={14} strokeWidth={2.4} aria-hidden="true" />
                        <span>Close</span>
                      </>
                    ) : (
                      <>
                        <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
                        <span>Table</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showAddTable && (
                <form onSubmit={handleAddTable} className="staff-add-table-form">
                  <div className="form-grid-2">
                    <div>
                      <label htmlFor="staff-tbl-num" className="d-label">
                        Table number
                      </label>
                      <input
                        id="staff-tbl-num"
                        type="number"
                        min={1}
                        max={99}
                        className="d-input"
                        value={newTableNum}
                        onChange={(e) => setNewTableNum(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="staff-tbl-waiter" className="d-label">
                        Waiter naam
                      </label>
                      <input
                        id="staff-tbl-waiter"
                        type="text"
                        className="d-input"
                        value={newTableWaiter}
                        onChange={(e) => setNewTableWaiter(e.target.value)}
                        placeholder="Ali / Sana"
                      />
                    </div>
                  </div>
                  {tableErr && (
                    <div role="alert" className="admin-error">
                      {tableErr}
                    </div>
                  )}
                  <div className="staff-add-table-actions">
                    <button
                      type="button"
                      className="btn-ghost-dark"
                      onClick={() => setShowAddTable(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm">
                      + Add Table
                    </button>
                  </div>
                </form>
              )}

              {/* Granular Color-Coded Status Filter Bar (All, Free, Ordering, Cooking, Eating, Bill, Help) */}
              <div
                className="floor-status-filter-bar"
                role="tablist"
                aria-label="Floor status filter"
              >
                {(
                  [
                    {
                      id: 'all',
                      label: 'All Tables',
                      count: floorSummary.total,
                      dotCls: 'is-all',
                    },
                    {
                      id: 'free',
                      label: 'Free',
                      count: floorSummary.free,
                      dotCls: 'is-free',
                    },
                    {
                      id: 'ordering',
                      label: 'Ordering',
                      count: floorSummary.ordering,
                      dotCls: 'is-ordering',
                    },
                    {
                      id: 'cooking',
                      label: 'Cooking',
                      count: floorSummary.cooking,
                      dotCls: 'is-cooking',
                    },
                    {
                      id: 'eating',
                      label: 'Eating',
                      count: floorSummary.eating,
                      dotCls: 'is-eating',
                    },
                    {
                      id: 'bill',
                      label: 'Bill',
                      count: floorSummary.bill,
                      dotCls: 'is-bill',
                    },
                    {
                      id: 'help',
                      label: 'Help Call',
                      count: floorSummary.help,
                      dotCls: 'is-help',
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    data-testid={`floor-filter-${f.id}`}
                    aria-selected={floorFilter === f.id}
                    className={`floor-status-pill is-${f.id} ${
                      floorFilter === f.id ? 'on' : ''
                    } ${f.id === 'help' && f.count > 0 ? 'has-flash-alert' : ''}`}
                    onClick={() => setFloorFilter(f.id)}
                  >
                    <span
                      className={`floor-status-dot ${f.dotCls}`}
                      aria-hidden="true"
                    />
                    <span>{f.label}</span>
                    <span className="floor-status-cnt tabular-nums">{f.count}</span>
                  </button>
                ))}
              </div>

              {/* Color-Coded Status Indicator Key Legend */}
              <div className="floor-token-legend" aria-label="Status color indicator legend">
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-free" />
                  <span>Free (Teal Dashed)</span>
                </span>
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-ordering" />
                  <span>Ordering (Sky Blue)</span>
                </span>
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-cooking" />
                  <span>Cooking (Saffron Amber)</span>
                </span>
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-eating" />
                  <span>Eating (Emerald Green)</span>
                </span>
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-bill" />
                  <span>Bill (Violet)</span>
                </span>
                <span className="floor-token-item">
                  <i className="floor-token-swatch is-help is-pulse" />
                  <span>Help Call (Coral Flash)</span>
                </span>
              </div>

              {/* Architectural Zone Filter Bar */}
              <div className="floor-zone-tabs" role="group" aria-label="Café zone filter">
                {(
                  [
                    { id: 'all', label: 'All Zones' },
                    { id: 'window', label: 'Window Bay' },
                    { id: 'hall', label: 'Main Dining Hall' },
                    { id: 'patio', label: 'Kulhad Chai Patio' },
                  ] as const
                ).map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    data-testid={`floor-zone-${z.id}`}
                    className={`floor-zone-chip ${zoneFilter === z.id ? 'on' : ''}`}
                    onClick={() => setZoneFilter(z.id)}
                  >
                    {z.label}
                  </button>
                ))}
              </div>

              {visibleTableNodes.length === 0 ? (
                <div className="floor-empty-box">
                  <p className="dark-sub">
                    Is status ya zone filter mein abhi koi table nahi hai.
                  </p>
                  <button
                    type="button"
                    className="chip-dark"
                    onClick={() => {
                      setFloorFilter('all');
                      setZoneFilter('all');
                    }}
                  >
                    Show All Tables
                  </button>
                </div>
              ) : floorViewMode === 'map' ? (
                <div
                  className="floor-map-canvas"
                  data-testid="staff-floor-map-canvas"
                >
                  {/* Top Architectural Landmarks (Entrance, Momo Steamer Pass, Kulhad Chai Bar) */}
                  <div className="floor-landmarks-row" aria-hidden="true">
                    <div className="floor-landmark">
                      <Sparkles size={13} strokeWidth={2.3} />
                      <span>Entrance &amp; QR Check-In</span>
                    </div>
                    <div className="floor-landmark is-kitchen">
                      <Flame size={13} strokeWidth={2.3} />
                      <span>Momo Steamer &amp; Kitchen Pass</span>
                    </div>
                    <div className="floor-landmark is-chai">
                      <Coffee size={13} strokeWidth={2.3} />
                      <span>Kulhad Chai Bar &amp; Cashier</span>
                    </div>
                  </div>

                  {/* Spatial Zones Grid */}
                  <div className="floor-zones-grid">
                    {(
                      [
                        {
                          id: 'window' as const,
                          title: 'Window Bay',
                          sub: 'Street-Facing Glass & Natural Light',
                        },
                        {
                          id: 'hall' as const,
                          title: 'Main Dining Hall',
                          sub: 'Center Momo & Family Booths',
                        },
                        {
                          id: 'patio' as const,
                          title: 'Kulhad Chai Patio',
                          sub: 'Breezy Adda & Steamer Deck',
                        },
                      ] as const
                    )
                      .filter((z) => zoneFilter === 'all' || zoneFilter === z.id)
                      .map((zone) => {
                        const zoneNodes = visibleTableNodes.filter(
                          (n) => n.layout.zone === zone.id
                        );
                        if (zoneNodes.length === 0) return null;
                        return (
                          <div
                            key={zone.id}
                            data-testid={`floor-zone-box-${zone.id}`}
                            className={`floor-zone-box is-${zone.id}`}
                          >
                            <div className="floor-zone-head">
                              <div>
                                <div className="floor-zone-title">{zone.title}</div>
                                <div className="floor-zone-sub">{zone.sub}</div>
                              </div>
                              <span className="floor-zone-count tabular-nums">
                                {zoneNodes.length} {zoneNodes.length === 1 ? 'Table' : 'Tables'}
                              </span>
                            </div>

                            <div className="floor-zone-tables">
                              {zoneNodes.map((node) => {
                                const {
                                  num: t,
                                  st,
                                  meta,
                                  layout,
                                  bill,
                                  orders: tOrders,
                                  itemCount,
                                  calls: tCalls,
                                  hasReadyOrder,
                                } = node;
                                const guestName = tOrders.find((o) => o.customer)?.customer;
                                const oldestAt = tOrders[0]?.createdAt;
                                const isSel = activeTable === t;
                                const isCalling = tCalls.length > 0;
                                const waiterCall = tCalls.find((c) =>
                                  isExplicitWaiterCall(c.kind)
                                );
                                const statusDisplayLabel = waiterCall
                                  ? 'CALL WAITER'
                                  : isCalling
                                  ? normalizeHelpKind(tCalls[0].kind).toUpperCase()
                                  : meta.displayStatus;

                                const topChairs = Math.ceil(layout.seats / 2);
                                const bottomChairs = Math.floor(layout.seats / 2);

                                return (
                                  <motion.button
                                    key={t}
                                    layout
                                    type="button"
                                    data-testid={`staff-table-tile-${t}`}
                                    data-table={t}
                                    data-floor-bucket={meta.bucket}
                                    data-floor-status={st}
                                    data-display-status={meta.displayStatus}
                                    data-status-token={meta.tokenVar}
                                    data-calling={isCalling ? 'true' : 'false'}
                                    className={`floor-table-node is-bucket-${meta.bucket} is-st-${st} is-shape-${layout.shape} ${
                                      isSel ? 'selected' : ''
                                    } ${isCalling ? 'table-tile-flashing' : ''} ${
                                      waiterCall ? 'is-waiter-call' : ''
                                    }`}
                                    whileHover={{ y: -3 }}
                                    whileTap={{ scale: 0.96 }}
                                    transition={SPRING}
                                    onClick={() => {
                                      setSelectedTable(t);
                                      setDraft([]);
                                    }}
                                    aria-pressed={isSel}
                                    aria-label={`Table ${t} (${meta.displayStatus}) — ${meta.statusHeadline}`}
                                  >
                                    {/* Top Chairs */}
                                    <div className="floor-chair-row is-top" aria-hidden="true">
                                      {Array.from({ length: topChairs }).map((_, idx) => (
                                        <span
                                          key={`tc-${idx}`}
                                          className={`floor-chair ${
                                            meta.bucket !== 'free' ? 'is-occupied' : ''
                                          }`}
                                        />
                                      ))}
                                    </div>

                                    {/* Tabletop Surface */}
                                    <div className="floor-tabletop">
                                      <div className="floor-tabletop-top">
                                        <div className="floor-table-id-group">
                                          <span className="floor-table-num tabular-nums">
                                            T{t}
                                          </span>
                                          <span className="floor-table-seats tabular-nums">
                                            <Users size={10} strokeWidth={2.4} aria-hidden="true" />
                                            {layout.seats}
                                          </span>
                                        </div>

                                        {isCalling ? (
                                          <span
                                            className="table-tile-flash-beacon"
                                            aria-hidden="true"
                                            title="Call Waiter active"
                                          >
                                            <BellRing size={13} strokeWidth={2.5} />
                                          </span>
                                        ) : oldestAt ? (
                                          <span className="floor-table-age tabular-nums">
                                            <Clock size={10} strokeWidth={2.3} aria-hidden="true" />
                                            {agoMin(oldestAt, now)}m
                                          </span>
                                        ) : (
                                          <span className="floor-table-spot">
                                            {layout.spotTag}
                                          </span>
                                        )}
                                      </div>

                                      {/* Color-Coded Status Indicator Pill ('Free', 'Ordering', 'Cooking', 'Eating') */}
                                      <div className="floor-table-badge-row">
                                        <span
                                          className={`floor-token-badge st-${st} ${
                                            isCalling ? 'st-tag-flashing' : ''
                                          }`}
                                        >
                                          <span
                                            className={`floor-indicator-dot is-${st}`}
                                            aria-hidden="true"
                                          />
                                          <span>{statusDisplayLabel}</span>
                                        </span>
                                        {hasReadyOrder && !isCalling ? (
                                          <span
                                            className="floor-ready-pill"
                                            title="Order ready at kitchen pass"
                                          >
                                            Ready!
                                          </span>
                                        ) : itemCount > 0 ? (
                                          <span className="floor-item-cnt tabular-nums">
                                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                          </span>
                                        ) : null}
                                      </div>

                                      {/* 4-Stage Real-Time Lifecycle Progress Bar (Free -> Ordering -> Cooking -> Eating) */}
                                      <div
                                        className="floor-stage-track"
                                        aria-label={`Stage: ${meta.displayStatus}`}
                                      >
                                        {STAGE_LABELS.map((lbl, sIdx) => (
                                          <span
                                            key={lbl}
                                            className={`floor-stage-seg ${
                                              sIdx === meta.stageIndex
                                                ? 'is-current'
                                                : sIdx < meta.stageIndex
                                                ? 'is-done'
                                                : ''
                                            }`}
                                            title={lbl}
                                          />
                                        ))}
                                      </div>

                                      {/* Table Footer: Bill / Waiter & Guest Name */}
                                      <div className="floor-tabletop-foot">
                                        <span className="floor-table-bill tabular-nums">
                                          {st !== 'free' && bill > 0
                                            ? fmt(bill)
                                            : `Waiter: ${waiterOf(state, t)}`}
                                        </span>
                                        {guestName ? (
                                          <span className="floor-table-guest">
                                            {guestName}
                                          </span>
                                        ) : (
                                          <span className="floor-table-sub">
                                            {meta.statusHeadline}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Bottom Chairs */}
                                    <div className="floor-chair-row is-bottom" aria-hidden="true">
                                      {Array.from({ length: bottomChairs }).map((_, idx) => (
                                        <span
                                          key={`bc-${idx}`}
                                          className={`floor-chair ${
                                            meta.bucket !== 'free' ? 'is-occupied' : ''
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Selected Table Live Quick-Inspector Dock with One-Tap Status Transitions */}
                  {selectedTableNode && (
                    <div
                      className={`floor-inspector-dock is-st-${selectedTableNode.st}`}
                      data-testid="floor-inspector-dock"
                    >
                      <div className="floor-inspector-info">
                        <span className="floor-inspector-badge">
                          <span
                            className={`floor-indicator-dot is-${selectedTableNode.st}`}
                            aria-hidden="true"
                          />
                          <span>
                            T{selectedTableNode.num} · {selectedTableNode.meta.displayStatus} ·{' '}
                            {selectedTableNode.layout.zoneLabel} ({selectedTableNode.layout.seats}{' '}
                            Seats)
                          </span>
                        </span>
                        <div className="floor-inspector-title">
                          <strong>{selectedTableNode.meta.statusHeadline}</strong>
                          <span>· {selectedTableNode.meta.subLabel}</span>
                        </div>
                      </div>
                      <div className="floor-inspector-actions">
                        {selectedTableNode.calls.length > 0 && (
                          <button
                            type="button"
                            className="btn btn-sm btn-green"
                            onClick={() => {
                              selectedTableNode.calls.forEach((c) => resolveCall(c.id));
                              showSakugaToast(
                                `Table ${selectedTableNode.num} call attended!`,
                                'green',
                                'DONE!'
                              );
                            }}
                          >
                            <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                            <span>Attend Call ({selectedTableNode.calls.length})</span>
                          </button>
                        )}

                        {selectedTableNode.st === 'free' && (
                          <button
                            type="button"
                            data-testid="inspector-quick-order-btn"
                            className="btn btn-sm"
                            onClick={() => handleQuickStartOrder(selectedTableNode.num)}
                          >
                            <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
                            <span>Quick Order (Set Ordering)</span>
                          </button>
                        )}

                        {selectedTableNode.orders.some((o) => o.status === 'new') && (
                          <button
                            type="button"
                            data-testid="inspector-start-cooking-btn"
                            className="btn btn-sm"
                            onClick={() => handleStartCookingTable(selectedTableNode.num)}
                          >
                            <Flame size={13} strokeWidth={2.4} aria-hidden="true" />
                            <span>Start Cooking</span>
                          </button>
                        )}

                        {selectedTableNode.orders.some(
                          (o) => o.status === 'cooking' || o.status === 'ready'
                        ) && (
                          <button
                            type="button"
                            data-testid="inspector-mark-served-btn"
                            className="btn btn-sm btn-green"
                            onClick={() => handleMarkServedTable(selectedTableNode.num)}
                          >
                            <UtensilsCrossed size={13} strokeWidth={2.4} aria-hidden="true" />
                            <span>Mark Served (Set Eating)</span>
                          </button>
                        )}

                        {selectedTableNode.st === 'eating' && (
                          <button
                            type="button"
                            data-testid="inspector-set-free-btn"
                            className="btn btn-sm btn-green"
                            onClick={() => handleSetTableFree(selectedTableNode.num, 'Cash')}
                          >
                            <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                            <span>Collect &amp; Set Free</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <motion.div layout className="table-grid">
                  {visibleTableNodes.map((node) => {
                    const { num: t, st, meta, bill, orders: tOrders, calls: tCalls } = node;
                    const guestName = tOrders.find((o) => o.customer)?.customer;
                    const oldestAt = tOrders[0]?.createdAt;
                    const isSel = activeTable === t;
                    const isCalling = tCalls.length > 0;
                    const waiterCall = tCalls.find((c) => isExplicitWaiterCall(c.kind));
                    const callBadgeText = waiterCall
                      ? 'CALL WAITER'
                      : isCalling
                      ? normalizeHelpKind(tCalls[0].kind).toUpperCase()
                      : STATUS_WORD[st];
                    return (
                      <motion.button
                        key={t}
                        layout
                        type="button"
                        data-testid={`staff-table-tile-${t}`}
                        data-table={t}
                        data-floor-bucket={meta.bucket}
                        data-floor-status={st}
                        data-display-status={meta.displayStatus}
                        data-status-token={meta.tokenVar}
                        data-calling={isCalling ? 'true' : 'false'}
                        className={`table-tile st-border-${st} ${isSel ? 'selected' : ''} ${
                          isCalling ? 'table-tile-flashing' : ''
                        } ${waiterCall ? 'is-waiter-call' : ''}`}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING}
                        onClick={() => {
                          setSelectedTable(t);
                          setDraft([]);
                        }}
                        aria-pressed={isSel}
                        aria-label={
                          isCalling
                            ? `Table ${t} — ${callBadgeText} active`
                            : `Table ${t} — ${STATUS_WORD[st]}`
                        }
                      >
                        <div className="table-tile-top">
                          <div className="table-tile-num tabular-nums">T{t}</div>
                          {isCalling ? (
                            <span
                              className="table-tile-flash-beacon"
                              aria-hidden="true"
                              title="Call Waiter active"
                            >
                              <BellRing size={13} strokeWidth={2.5} />
                            </span>
                          ) : (
                            oldestAt && (
                              <span className="table-tile-age tabular-nums">
                                {agoMin(oldestAt, now)}m
                              </span>
                            )
                          )}
                        </div>
                        <span className={`st-tag st-${st} ${isCalling ? 'st-tag-flashing' : ''}`}>
                          <span className={`floor-indicator-dot is-${st}`} aria-hidden="true" />
                          <span>{callBadgeText}</span>
                        </span>
                        <div className="table-tile-bill tabular-nums">
                          {st !== 'free' && bill > 0 ? fmt(bill) : waiterOf(state, t)}
                        </div>
                        {guestName && (
                          <div className="table-tile-guest">{guestName}</div>
                        )}
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </section>

            <section className="d-card" aria-label="WhatsApp and Delivery orders">
              <div className="staff-wa-header">
                <h2 className="icon-heading staff-wa-heading">
                  <MessageCircle size={18} strokeWidth={2.2} color="#5BE39A" aria-hidden="true" />
                  <span>WhatsApp / Delivery</span>
                </h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    simulateWhatsAppOrder();
                    showSakugaToast('WhatsApp delivery order aaya!', 'gold', 'DING!');
                  }}
                >
                  <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
                  <span>Simulate WhatsApp order</span>
                </button>
              </div>

              {activeWhatsApp.length === 0 ? (
                <p className="dark-sub">Abhi koi active WhatsApp delivery order nahi.</p>
              ) : (
                <div className="staff-wa-list">
                  {activeWhatsApp.map((o) => (
                    <div key={o.id} className="staff-order-card">
                      <div className="staff-order-card-head">
                        <strong>
                          #{shortId(o.id)} · {o.customer || 'Delivery'}
                        </strong>
                        <span className={`st-tag st-${o.status === 'new' ? 'ordering' : o.status}`}>
                          {o.status}
                        </span>
                      </div>
                      <div className="dark-sub staff-wa-lines">
                        {o.lines
                          .map((l) => `${l.qty}× ${byId(l.itemId, state.menu).name}`)
                          .join(', ')}{' '}
                        · {fmt(orderTotal(o, state.menu))}
                      </div>
                      {o.status === 'ready' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-green staff-order-action-btn"
                          onClick={() => setOrderStatus(o.id, 'served', 'Delivery')}
                        >
                          Served ✓
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Selected table detail */}
          <section className="d-card" aria-label={`Table ${activeTable} details`}>
            <div className="staff-detail-header">
              <div>
                <h2 className="staff-detail-title">Table {activeTable}</h2>
                <p className="dark-sub">Waiter: {waiterOf(state, activeTable)}</p>
              </div>
              <div className="staff-detail-header-actions">
                <span className={`st-tag st-${selStatus}`} data-testid="selected-table-status-tag">
                  <span className={`floor-indicator-dot is-${selStatus}`} aria-hidden="true" />
                  <span>{STATUS_WORD[selStatus]}</span>
                </span>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  aria-label={`Delete Table ${activeTable}`}
                  onClick={() => setDeleteConfirmNum(activeTable)}
                >
                  <Trash2 size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {activeTableCalls.length > 0 && (
              <div
                className="staff-detail-call-flash"
                role="alert"
                data-testid={`staff-detail-call-t${activeTable}`}
              >
                <div className="staff-detail-call-head">
                  <BellRing size={16} strokeWidth={2.4} aria-hidden="true" />
                  <span>Table {activeTable} par Active Request</span>
                </div>
                <div className="staff-detail-call-items">
                  {activeTableCalls.map((c) => (
                    <div key={c.id} className="staff-detail-call-row">
                      <span>
                        <strong>{normalizeHelpKind(c.kind)}</strong> · {agoMin(c.at, now)}m pehle
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm staff-call-resolve-btn"
                        onClick={() => resolveCall(c.id)}
                      >
                        <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                        <span>Aa raha hu</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selOrders.length === 0 ? (
              <p className="dark-sub staff-empty-note">
                Table khaali (Free) hai. Neeche se waiter order add kar sakta hai.
              </p>
            ) : (
              <div className="staff-orders-stack">
                {selOrders.map((o) => (
                  <div key={o.id} className="staff-order-card">
                    <div className="staff-order-card-head">
                      <span className="dark-sub">Order #{shortId(o.id)}</span>
                      <span
                        className={`st-tag st-${
                          o.status === 'new'
                            ? 'ordering'
                            : o.status === 'served'
                            ? 'eating'
                            : o.status
                        }`}
                      >
                        {o.status === 'new'
                          ? 'Ordering'
                          : o.status === 'cooking'
                          ? 'Cooking'
                          : o.status === 'ready'
                          ? 'Cooking · Ready'
                          : 'Eating'}
                      </span>
                    </div>
                    {o.lines.map((l, idx) => (
                      <div key={`${l.itemId}-${idx}`} className="staff-order-line">
                        <div>
                          <span>
                            {l.qty}× {byId(l.itemId, state.menu).name}
                            {l.size === 'half' ? ' (Half Plate)' : ''}
                            {l.deal ? ' (Deal)' : ''}
                          </span>
                          {l.note && (
                            <div className="staff-order-note">Note: {l.note}</div>
                          )}
                        </div>
                        <span>{fmt(linePrice(l, state.menu))}</span>
                      </div>
                    ))}
                    <div className="staff-order-actions-row">
                      {o.status === 'new' && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() =>
                            setOrderStatus(o.id, 'cooking', waiterOf(state, activeTable))
                          }
                        >
                          <Flame size={13} strokeWidth={2.4} aria-hidden="true" />
                          <span>Start Cooking</span>
                        </button>
                      )}
                      {(o.status === 'new' ||
                        o.status === 'cooking' ||
                        o.status === 'ready') && (
                        <button
                          type="button"
                          className="btn btn-sm btn-green"
                          onClick={() =>
                            setOrderStatus(o.id, 'served', waiterOf(state, activeTable))
                          }
                        >
                          <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                          <span>Mark Served (Eating)</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="staff-bill-total-row">
                  <span>Total</span>
                  <span className="staff-bill-total-val">{fmt(selBill)}</span>
                </div>

                <div className="chip-row">
                  {STAFF_METHODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleSetTableFree(activeTable, m)}
                    >
                      Collect · {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Add dish quick search & category picker */}
            <div className="staff-add-dish-box">
              <div className="staff-add-dish-header">
                <h3 className="staff-add-dish-title">Add dish</h3>
                <div className="d-search-wrap staff-dish-search">
                  <Search size={14} strokeWidth={2.2} className="d-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="d-input d-input-search staff-dish-search-input"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dish…"
                    aria-label="Waiter dish search"
                  />
                </div>
              </div>

              <div className="chip-row staff-cat-row" role="tablist" aria-label="Dish categories">
                {(['ALL', ...menuCats] as string[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={menuCat === cat}
                    className={`chip-dark ${menuCat === cat ? 'on' : ''}`}
                    onClick={() => setMenuCat(cat)}
                  >
                    {cat === 'ALL' ? 'Sabhi' : cat}
                  </button>
                ))}
              </div>

              <div className="chip-row staff-dish-chips">
                {filteredWaiterMenu.length === 0 ? (
                  <p className="dark-sub">Koi dish nahi mili.</p>
                ) : (
                  filteredWaiterMenu.map((item) => {
                    const draftQty = draft.find((d) => d.itemId === item.id)?.qty ?? 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`chip-dark chip-dark-dish ${draftQty > 0 ? 'on' : ''}`}
                        onClick={() => addDraftItem(item.id)}
                      >
                        <DishThumb
                          img={item.img}
                          emoji={item.emoji}
                          alt={item.name}
                          className="waiter-dish-thumb"
                          size={22}
                          decorative
                        />
                        <span>
                          {item.name} · {fmt(item.price)}
                          {draftQty > 0 ? ` (${draftQty})` : ''}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <AnimatePresence>
                {draft.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={SPRING}
                    className="staff-draft-box"
                  >
                    <div className="staff-draft-head">
                      <span className="staff-draft-title">
                        Draft order (Table {activeTable})
                      </span>
                      <button
                        type="button"
                        className="btn-ghost-dark staff-draft-clear"
                        onClick={() => setDraft([])}
                      >
                        Clear
                      </button>
                    </div>
                    <AnimatePresence initial={false}>
                      {draft.map((l) => {
                        const item = byId(l.itemId, state.menu);
                        return (
                          <motion.div
                            key={l.itemId}
                            layout
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 8 }}
                            transition={SPRING}
                            className="staff-draft-line"
                          >
                            <span className="dish-inline-label">
                              <DishThumb
                                img={item.img}
                                emoji={item.emoji}
                                alt={item.name}
                                className="waiter-dish-thumb"
                                size={24}
                                decorative
                              />
                              <span>
                                {item.name} ({fmt(linePrice(l, state.menu))})
                              </span>
                            </span>
                            <div className="staff-draft-qty-controls">
                              <button
                                type="button"
                                className="crm-pts-btn staff-qty-btn"
                                aria-label={`Kam karo ${item.name}`}
                                onClick={() => setDraftItemQty(l.itemId, l.qty - 1)}
                              >
                                <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                              </button>
                              <span className="tabular-nums staff-draft-qty-val">
                                {l.qty}
                              </span>
                              <button
                                type="button"
                                className="crm-pts-btn add staff-qty-btn"
                                aria-label={`Badhao ${item.name}`}
                                onClick={() => setDraftItemQty(l.itemId, l.qty + 1)}
                              >
                                <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="btn-ghost-dark staff-draft-rm"
                                aria-label={`Remove ${item.name} from draft`}
                                onClick={() => removeDraftItem(l.itemId)}
                              >
                                <X size={13} strokeWidth={2.4} aria-hidden="true" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    <motion.button
                      type="button"
                      className="btn big staff-draft-send"
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING}
                      onClick={handleSendDraft}
                    >
                      <span>
                        Send to kitchen ·{' '}
                        {fmt(draft.reduce((sum, l) => sum + linePrice(l, state.menu), 0))}
                      </span>
                      <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>
      </main>

      <aside
        className="staff-alert-toast-host"
        aria-label="Live table help requests"
        aria-hidden={helpToasts.length === 0}
      >
        <AnimatePresence>
          {helpToasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              className="staff-alert-toast"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={SPRING}
              onMouseEnter={() => pauseToastDismiss(toast.id)}
              onMouseLeave={() => scheduleToastDismiss(toast.id, 4500)}
            >
              <div className="staff-alert-head">
                <div className="staff-alert-icon" aria-hidden="true">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </div>
                <div className="staff-alert-copy">
                  <div className="staff-alert-title">
                    Table {toast.table} · {toast.kind}
                  </div>
                  <div className="staff-alert-meta">
                    Guest needs help · Waiter: {toast.waiter}
                  </div>
                </div>
                <button
                  type="button"
                  className="staff-alert-close"
                  aria-label={`Dismiss Table ${toast.table} alert`}
                  onClick={() => dismissHelpToast(toast.id)}
                >
                  ✕
                </button>
              </div>
              <div className="staff-alert-actions">
                <button
                  type="button"
                  className="staff-alert-btn"
                  onClick={() => {
                    setSelectedTable(toast.table);
                    setDraft([]);
                    dismissHelpToast(toast.id);
                  }}
                >
                  View Table {toast.table}
                </button>
                <button
                  type="button"
                  className="staff-alert-btn staff-alert-btn-primary"
                  onClick={() => {
                    resolveCall(toast.id);
                    dismissHelpToast(toast.id);
                  }}
                >
                  Aa raha hu
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </aside>

      <ConfirmDialog
        open={deleteConfirmNum !== null}
        title={deleteConfirmNum !== null ? `Table ${deleteConfirmNum} delete karo?` : ''}
        message="Ye table floor map, guest picker aur QR list se hat jayegi."
        confirmLabel="Delete karo"
        danger
        dark
        onConfirm={handleConfirmDeleteTable}
        onCancel={() => setDeleteConfirmNum(null)}
      />
    </div>
  );
}

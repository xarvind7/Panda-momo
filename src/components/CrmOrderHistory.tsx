import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Download,
  Flame,
  Phone,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  BRAND,
  byId,
  fmt,
  linePrice,
  orderEst,
  shortId,
  type MenuItem,
  type Order,
  type State,
} from '../data';
import {
  buildOrderHistoryRows,
  computeOrderHistorySummary,
  filterAndSortOrderHistory,
  formatOrderTimestamp,
  orderHistoryRowsToCsv,
  type OrderHistoryChannelFilter,
  type OrderHistoryRow,
  type OrderHistorySortKey,
  type OrderHistoryStatusFilter,
} from '../crm';
import { setOrderStatus } from '../store';
import { DishThumb } from '../ui';
import { showSakugaToast } from '../sakuga';

function downloadDisplayedOrderHistoryCsv(rows: OrderHistoryRow[], brandName?: string) {
  const csv = orderHistoryRowsToCsv(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const activeBrand = (brandName || BRAND).trim() || BRAND;
  const slug =
    activeBrand
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'panda-momo';
  link.href = url;
  link.download = `${slug}-order-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showSakugaToast(`${rows.length} displayed order history rows CSV download ho gayi!`, 'green', 'CSV!');
}

type OrderTimeScope = 'all' | 'today' | 'week';

function statusToneClass(order: Order): string {
  if (order.paid) return 'st-txt-ready';
  if (order.status === 'ready' || order.status === 'served') return 'st-txt-eating';
  if (order.status === 'cooking') return 'st-txt-cooking';
  return 'st-txt-ordering';
}

function getOrderStepIndex(order: Order): number {
  if (order.paid || order.status === 'served') return 3;
  if (order.status === 'ready') return 2;
  if (order.status === 'cooking') return 1;
  return 0;
}

interface CrmSidebarOrderHistoryProps {
  orders: Order[];
  menu: MenuItem[];
  now: number;
  selectedOrderId: number | null;
  onSelectOrder: (order: Order) => void;
  onOpenFullOrderHistory: () => void;
}

export function CrmSidebarOrderHistory({
  orders,
  menu,
  now,
  selectedOrderId,
  onSelectOrder,
  onOpenFullOrderHistory,
}: CrmSidebarOrderHistoryProps) {
  const recentRows = useMemo(
    () => buildOrderHistoryRows(orders, menu, now).slice(0, 5),
    [orders, menu, now]
  );

  return (
    <section
      className="crm-sidebar-history"
      data-testid="crm-sidebar-order-history"
      aria-label="Order History"
    >
      <div className="crm-sidebar-history-head">
        <div className="crm-sidebar-history-title">
          <Clock size={13} strokeWidth={2.3} style={{ color: 'var(--gold)' }} aria-hidden="true" />
          <span>Order History</span>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            data-testid="sidebar-order-history-download-csv-btn"
            className="crm-sidebar-history-expand"
            onClick={() => downloadDisplayedOrderHistoryCsv(recentRows)}
            title="Download displayed Order History table as CSV"
            aria-label="Download CSV of displayed sidebar order history"
          >
            <Download size={11} strokeWidth={2.3} aria-hidden="true" />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            className="crm-sidebar-history-expand"
            onClick={onOpenFullOrderHistory}
            aria-label="Open full Order History table"
          >
            <span>All ({orders.length})</span>
            <ArrowUpRight size={12} strokeWidth={2.3} aria-hidden="true" />
          </button>
        </div>
      </div>

      {recentRows.length === 0 ? (
        <div className="dark-sub" style={{ fontSize: 11.5, padding: '6px 2px' }}>
          No past orders recorded yet.
        </div>
      ) : (
        <div className="crm-sidebar-table-wrap">
          <table className="crm-sidebar-history-table" aria-label="Sidebar Order History table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Time</th>
                <th scope="col">Status</th>
                <th scope="col" className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {recentRows.map((row) => {
                const isSelected = selectedOrderId === row.order.id;
                const locShort =
                  row.order.channel === 'whatsapp'
                    ? 'WA'
                    : row.order.table !== null
                      ? `T${row.order.table}`
                      : 'POS';
                return (
                  <tr
                    key={row.order.id}
                    data-testid={`sidebar-order-row-${shortId(row.order.id)}`}
                    className={`crm-sidebar-history-tr ${isSelected ? 'selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`View details for Order ${row.shortOrderId}, ${row.statusLabel}, ${fmt(row.totalAmount)}`}
                    onClick={() => onSelectOrder(row.order)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectOrder(row.order);
                      }
                    }}
                  >
                    <td>
                      <div className="crm-sh-order-cell">
                        <span className="crm-sh-id">{row.shortOrderId}</span>
                        <span className="crm-sh-loc">{locShort}</span>
                      </div>
                    </td>
                    <td>
                      <span className="crm-sh-time tabular-nums">{row.relativeTime}</span>
                    </td>
                    <td>
                      <span className={`crm-status-text ${statusToneClass(row.order)}`}>
                        {row.order.paid ? 'PAID' : row.statusLabel}
                      </span>
                    </td>
                    <td className="num tabular-nums">
                      <strong className="crm-sh-total">{fmt(row.totalAmount)}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface CrmOrderHistoryTabProps {
  state: State;
  now: number;
  selectedOrderId: number | null;
  onSelectOrder: (order: Order) => void;
  onExportCsv: () => void;
}

export default function CrmOrderHistoryTab({
  state,
  now,
  selectedOrderId,
  onSelectOrder,
  onExportCsv,
}: CrmOrderHistoryTabProps) {
  const [timeScope, setTimeScope] = useState<OrderTimeScope>('all');
  const [statusFilter, setStatusFilter] = useState<OrderHistoryStatusFilter>('all');
  const [channelFilter, setChannelFilter] = useState<OrderHistoryChannelFilter>('all');
  const [sortBy, setSortBy] = useState<OrderHistorySortKey>('newest');
  const [query, setQuery] = useState('');

  const scopedOrders = useMemo(() => {
    if (timeScope === 'all') return state.orders;
    const weekStart = now - 7 * 24 * 3600 * 1000;
    return state.orders.filter((o) => {
      const ts = o.paidAt ?? o.createdAt;
      if (timeScope === 'today') return ts >= state.dayStart;
      return ts >= weekStart;
    });
  }, [state.orders, state.dayStart, timeScope, now]);

  const allRows = useMemo(
    () => buildOrderHistoryRows(scopedOrders, state.menu, now),
    [scopedOrders, state.menu, now]
  );

  const filteredRows = useMemo(
    () =>
      filterAndSortOrderHistory(allRows, {
        statusFilter,
        channelFilter,
        query,
        sortBy,
      }),
    [allRows, statusFilter, channelFilter, query, sortBy]
  );

  const summary = useMemo(() => computeOrderHistorySummary(filteredRows), [filteredRows]);

  const statusTabs: Array<{ id: OrderHistoryStatusFilter; label: string }> = [
    { id: 'all', label: `All (${allRows.length})` },
    { id: 'paid', label: `Paid (${allRows.filter((r) => r.order.paid).length})` },
    { id: 'unpaid', label: `Unpaid (${allRows.filter((r) => !r.order.paid).length})` },
    { id: 'served', label: 'Served' },
    { id: 'ready', label: 'Ready' },
    { id: 'cooking', label: 'Cooking' },
    { id: 'new', label: 'New' },
  ];

  return (
    <div className="crm-stack" data-testid="crm-order-history-view">
      {/* Header & Time Scope Bar */}
      <div className="crm-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="crm-hero-title icon-heading" style={{ fontSize: 24 }}>
            <Clock size={22} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
            <span>Order History &amp; Receipt Ledger</span>
          </h1>
          <p className="dark-sub">
            Complete restaurant order ledger — kisi bhi row par click karke itemized dishes, timestamps aur bill details dekho
          </p>
        </div>
        <div className="crm-quick-actions">
          <div className="crm-seg-group" role="group" aria-label="Order history time range">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: '7 Days' },
                { id: 'all', label: 'All Time' },
              ] as Array<{ id: OrderTimeScope; label: string }>
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                className={`crm-seg-btn ${timeScope === sc.id ? 'on' : ''}`}
                onClick={() => setTimeScope(sc.id)}
              >
                <Calendar size={12} strokeWidth={2.2} aria-hidden="true" />
                <span>{sc.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="order-history-download-csv-btn"
            className="btn-ghost-dark"
            onClick={() => downloadDisplayedOrderHistoryCsv(filteredRows, state.brandName)}
          >
            <Download size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="crm-kpi-grid" aria-label="Order history summary metrics">
        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Matching Orders</span>
            <span className="crm-kpi-tag crm-tone-gold">Ledger</span>
          </div>
          <div className="kpi-val tabular-nums">{summary.totalOrders}</div>
          <div className="kpi-sub tabular-nums">
            {summary.paidOrdersCount} settled · {summary.totalOrders - summary.paidOrdersCount} open
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Total Order Volume</span>
            <span className="crm-kpi-tag crm-tone-green">Gross</span>
          </div>
          <div className="kpi-val tabular-nums" style={{ color: 'var(--st-eating)' }}>
            {fmt(summary.totalRevenue)}
          </div>
          <div className="kpi-sub tabular-nums">
            Settled revenue: {fmt(summary.paidRevenue)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Average Order Value</span>
            <span className="crm-kpi-tag crm-tone-blue">Ticket Avg</span>
          </div>
          <div className="kpi-val tabular-nums" style={{ color: 'var(--st-ordering)' }}>
            {fmt(summary.avgOrderValue)}
          </div>
          <div className="kpi-sub">
            Per order ticket average
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Channel Breakdown</span>
            <span className="crm-kpi-tag crm-tone-gold">Sources</span>
          </div>
          <div className="kpi-val tabular-nums">
            {filteredRows.filter((r) => r.order.channel !== 'whatsapp').length} Dine ·{' '}
            {filteredRows.filter((r) => r.order.channel === 'whatsapp').length} WA
          </div>
          <div className="kpi-sub">
            Table QR &amp; WhatsApp orders
          </div>
        </div>
      </section>

      {/* Order History Directory Card */}
      <section className="d-card crm-directory-card" aria-label="Past orders table">
        <div className="crm-filter-bar">
          <div className="crm-seg-group" role="group" aria-label="Filter orders by status">
            {statusTabs.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`crm-seg-btn ${statusFilter === st.id ? 'on' : ''}`}
                onClick={() => setStatusFilter(st.id)}
              >
                <span>{st.label}</span>
              </button>
            ))}
          </div>

          <div className="crm-controls-right">
            <div className="d-search-wrap">
              <Search size={14} strokeWidth={2.2} className="d-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="d-input crm-search-sm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search #order, guest, table, dish…"
                aria-label="Search order history"
              />
            </div>

            <select
              className="d-select crm-sort-select"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as OrderHistoryChannelFilter)}
              aria-label="Filter by order channel"
            >
              <option value="all">All Channels</option>
              <option value="dine">Dine-In Tables</option>
              <option value="whatsapp">WhatsApp Delivery</option>
            </select>

            <select
              className="d-select crm-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as OrderHistorySortKey)}
              aria-label="Sort order history"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Amount: High to Low</option>
              <option value="amount_asc">Amount: Low to High</option>
            </select>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="crm-empty-box">
            <p className="dark-sub">Is filter ya search mein koi past order nahi mila.</p>
            <button
              type="button"
              className="btn-ghost-dark"
              onClick={() => {
                setTimeScope('all');
                setStatusFilter('all');
                setChannelFilter('all');
                setQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="crm-table-wrap">
            <table
              className="crm-table crm-order-history-table"
              data-testid="crm-order-history-table"
              aria-label="Order History Table"
            >
              <thead>
                <tr>
                  <th scope="col">Order ID</th>
                  <th scope="col">Table / Guest</th>
                  <th scope="col">Dishes Ordered</th>
                  <th scope="col">Timestamp</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">Total Amount</th>
                  <th scope="col" className="num">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const isSelected = selectedOrderId === row.order.id;
                  const previewLines = row.order.lines.slice(0, 3);
                  const extraDishCount = Math.max(0, row.order.lines.length - 3);
                  return (
                    <tr
                      key={row.order.id}
                      data-testid={`order-history-row-${shortId(row.order.id)}`}
                      className={`crm-tr crm-order-history-tr ${isSelected ? 'selected' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Order ${row.shortOrderId}, ${row.locationLabel}, ${row.formattedTime}, status ${row.statusLabel}, total ${fmt(row.totalAmount)}. Click to view order details.`}
                      onClick={() => onSelectOrder(row.order)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectOrder(row.order);
                        }
                      }}
                    >
                      <td>
                        <div className="crm-oh-id-cell">
                          <strong className="crm-oh-id tabular-nums">{row.shortOrderId}</strong>
                          <span className="dark-sub" style={{ fontSize: 11.5 }}>
                            {row.order.by === 'guest' ? 'QR Order' : 'Staff POS'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="crm-guest-meta">
                          <span className="crm-guest-name">{row.locationLabel}</span>
                          <span className="dark-sub crm-guest-sub">{row.customerLabel}</span>
                        </div>
                      </td>
                      <td>
                        <div className="crm-oh-dishes-wrap" title={row.itemsSummary}>
                          <div className="crm-oh-thumb-stack" aria-hidden="true">
                            {previewLines.map((line, idx) => {
                              const item = byId(line.itemId, state.menu);
                              return (
                                <span key={`${line.itemId}-${idx}`} className="crm-oh-thumb-item">
                                  <DishThumb
                                    img={item.img}
                                    emoji={item.emoji}
                                    alt={item.name}
                                    size={28}
                                    className="kds-dish-thumb"
                                    decorative
                                  />
                                </span>
                              );
                            })}
                            {extraDishCount > 0 && (
                              <span className="crm-oh-thumb-more tabular-nums">+{extraDishCount}</span>
                            )}
                          </div>
                          <div className="crm-oh-items-cell">
                            <span className="crm-oh-items-text">{row.itemsSummary}</span>
                            <span className="dark-sub" style={{ fontSize: 11.5 }}>
                              {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'} ·{' '}
                              {row.order.lines.length} {row.order.lines.length === 1 ? 'dish' : 'dishes'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="crm-oh-time-cell tabular-nums">
                          <span className="crm-oh-time-main">{row.formattedTime}</span>
                          <span className="dark-sub" style={{ fontSize: 11.5 }}>
                            {row.relativeTime}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="crm-oh-status-cell">
                          <span className={`crm-oh-status-dot ${statusToneClass(row.order)}`} aria-hidden="true" />
                          <span className={`crm-status-text ${statusToneClass(row.order)}`}>
                            {row.statusLabel}
                          </span>
                          <span className="dark-sub" style={{ fontSize: 11.5 }}>
                            · {row.paymentStatusLabel}
                          </span>
                        </div>
                      </td>
                      <td className="num tabular-nums">
                        <strong className="crm-oh-amount">
                          {fmt(row.totalAmount)}
                        </strong>
                      </td>
                      <td className="num">
                        <span className="crm-oh-view-link">
                          <span>View</span>
                          <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

interface CrmOrderDetailDrawerProps {
  order: Order | null;
  menu: MenuItem[];
  now: number;
  onClose: () => void;
  onOpenCustomerProfile?: (phone: string) => void;
  onRepeatOrder?: (order: Order) => void;
}

const ORDER_STEPS = [
  { key: 'new', label: 'Order Placed' },
  { key: 'cooking', label: 'Kitchen Prep' },
  { key: 'ready', label: 'Ready to Serve' },
  { key: 'served', label: 'Served / Paid' },
];

export function CrmOrderDetailDrawer({
  order,
  menu,
  now,
  onClose,
  onOpenCustomerProfile,
  onRepeatOrder,
}: CrmOrderDetailDrawerProps) {
  const row = useMemo<OrderHistoryRow | null>(() => {
    if (!order) return null;
    return buildOrderHistoryRows([order], menu, now)[0] || null;
  }, [order, menu, now]);

  const estMin = useMemo(() => (order ? orderEst(order, menu) : 0), [order, menu]);
  const stepIndex = useMemo(() => (order ? getOrderStepIndex(order) : 0), [order]);

  function handlePrintOrder() {
    window.print();
  }

  return (
    <AnimatePresence>
      {order && row && (
        <motion.div
          className="crm-drawer-backdrop"
          data-testid="crm-order-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Order ${row.shortOrderId} Details`}
            data-testid="crm-order-detail-modal"
            className="crm-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="crm-drawer-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div className="crm-avatar-lg" aria-hidden="true">
                  <Receipt size={21} strokeWidth={2.2} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>
                      Order {row.shortOrderId}
                    </h2>
                    <span className={`crm-status-text ${statusToneClass(order)}`}>
                      {row.statusLabel} · {row.paymentStatusLabel}
                    </span>
                  </div>
                  <div className="dark-sub" style={{ fontSize: 12.5, marginTop: 2 }}>
                    {row.locationLabel} · {row.formattedTime} ({row.relativeTime})
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn-ghost-dark"
                aria-label="Close order details"
                onClick={onClose}
                style={{ padding: '7px 9px' }}
              >
                <X size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>

            <div className="crm-drawer-body">
              {/* Visual 4-Stage Order Progress Stepper */}
              <div className="crm-order-stepper" aria-label="Order fulfillment progress">
                {ORDER_STEPS.map((st, idx) => {
                  const isDone = idx <= stepIndex;
                  const isCurrent = idx === stepIndex;
                  return (
                    <div
                      key={st.key}
                      className={`crm-order-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="crm-order-step-dot">
                        {idx < stepIndex || order.paid ? (
                          <Check size={11} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <span>{idx + 1}</span>
                        )}
                      </div>
                      <span className="crm-order-step-lbl">{st.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Key KPI Summary */}
              <div className="crm-profile-stats">
                <div className="crm-pstat">
                  <span className="dark-sub" style={{ fontSize: 11.5 }}>Total Amount</span>
                  <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                    {fmt(row.totalAmount)}
                  </strong>
                  <span className="dark-sub" style={{ fontSize: 11 }}>
                    {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="crm-pstat">
                  <span className="dark-sub" style={{ fontSize: 11.5 }}>Order Status</span>
                  <strong className={statusToneClass(order)} style={{ fontSize: 16 }}>
                    {row.statusLabel}
                  </strong>
                  <span className="dark-sub" style={{ fontSize: 11 }}>
                    ETA ~{order.etaMin ?? estMin} min
                  </span>
                </div>
                <div className="crm-pstat">
                  <span className="dark-sub" style={{ fontSize: 11.5 }}>Payment</span>
                  <strong
                    style={{
                      fontSize: 16,
                      color: order.paid ? 'var(--st-eating)' : '#FDE68A',
                    }}
                  >
                    {order.paid ? order.method || 'PAID' : 'UNPAID'}
                  </strong>
                  <span className="dark-sub" style={{ fontSize: 11 }}>
                    {order.paid && order.paidAt
                      ? formatOrderTimestamp(order.paidAt)
                      : 'Settlement pending'}
                  </span>
                </div>
              </div>

              {/* Guest & Table Details */}
              <div className="crm-drawer-section">
                <div className="crm-sub-label">GUEST &amp; CHANNEL INFORMATION</div>
                <div className="crm-history-row" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="crm-inline-between">
                    <span className="dark-sub">Customer</span>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <User size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>{order.customer || 'Walk-in Guest'}</span>
                    </strong>
                  </div>
                  {order.customerPhone && (
                    <div className="crm-inline-between">
                      <span className="dark-sub">Mobile Number</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span className="tabular-nums">+91 {order.customerPhone}</span>
                        {onOpenCustomerProfile && (
                          <button
                            type="button"
                            className="btn-ghost-dark btn-xs"
                            onClick={() => {
                              onOpenCustomerProfile(order.customerPhone!);
                              onClose();
                            }}
                          >
                            <Phone size={11} strokeWidth={2.2} aria-hidden="true" />
                            <span>360° Profile</span>
                          </button>
                        )}
                      </span>
                    </div>
                  )}
                  <div className="crm-inline-between">
                    <span className="dark-sub">Location / Channel</span>
                    <strong>{row.locationLabel}</strong>
                  </div>
                  <div className="crm-inline-between">
                    <span className="dark-sub">Placed Via</span>
                    <span>
                      {order.by === 'guest' ? 'Guest QR Menu' : 'Staff / Admin POS'}
                      {order.servedBy ? ` · Served by ${order.servedBy}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ordered Line Items */}
              <div className="crm-drawer-section">
                <div className="crm-sub-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>
                    ORDERED ITEMS ({order.lines.length} {order.lines.length === 1 ? 'DISH' : 'DISHES'})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--gold)' }}>
                    <UtensilsCrossed size={11} strokeWidth={2.2} aria-hidden="true" />
                    <span>{row.itemCount} total qty</span>
                  </span>
                </div>
                <div className="crm-list-gap" data-testid="crm-order-detail-items">
                  {order.lines.map((line, idx) => {
                    const item = byId(line.itemId, menu);
                    const lPrice = linePrice(line, menu);
                    return (
                      <div
                        key={`${line.itemId}-${idx}`}
                        className="crm-history-row crm-inline-between"
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <DishThumb
                            img={item.img}
                            emoji={item.emoji}
                            alt={item.name}
                            size={38}
                            className="kds-dish-thumb"
                            decorative
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 14, color: '#F8FAFC' }}>
                              {line.qty}× {item.name}
                              {line.deal ? (
                                <span style={{ color: '#5BE39A', fontSize: 11.5, marginLeft: 6 }}>
                                  <Sparkles size={10} style={{ display: 'inline', marginRight: 2 }} />
                                  Deal
                                </span>
                              ) : (
                                ''
                              )}
                            </div>
                            <div className="dark-sub" style={{ fontSize: 12 }}>
                              {item.cat} · {fmt(item.price)} each
                            </div>
                          </div>
                        </div>
                        <strong className="tabular-nums" style={{ color: 'var(--gold)', fontSize: 14.5 }}>
                          {fmt(lPrice)}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bill Breakdown */}
              <div className="crm-drawer-section">
                <div className="crm-sub-label">BILL SUMMARY</div>
                <div className="crm-history-row" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="crm-inline-between">
                    <span className="dark-sub">Items Subtotal</span>
                    <span className="tabular-nums">{fmt(row.subtotalAmount)}</span>
                  </div>
                  {row.tipAmount > 0 && (
                    <div className="crm-inline-between">
                      <span className="dark-sub">Waiter Tip</span>
                      <span className="tabular-nums">{fmt(row.tipAmount)}</span>
                    </div>
                  )}
                  <div
                    className="crm-inline-between"
                    style={{
                      borderTop: '1px solid var(--d-border)',
                      paddingTop: 8,
                      fontSize: 16,
                      fontWeight: 800,
                    }}
                  >
                    <span>Total Amount</span>
                    <span className="tabular-nums" style={{ color: 'var(--gold)' }}>
                      {fmt(row.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Timeline */}
              <div className="crm-drawer-section">
                <div className="crm-sub-label">TIMELINE &amp; TIMESTAMPS</div>
                <div className="crm-history-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="crm-inline-between">
                    <span className="dark-sub">Order Created</span>
                    <span className="tabular-nums">{formatOrderTimestamp(order.createdAt)}</span>
                  </div>
                  {order.readyAt && (
                    <div className="crm-inline-between">
                      <span className="dark-sub">Kitchen Ready</span>
                      <span className="tabular-nums">{formatOrderTimestamp(order.readyAt)}</span>
                    </div>
                  )}
                  {order.servedAt && (
                    <div className="crm-inline-between">
                      <span className="dark-sub">Table Served</span>
                      <span className="tabular-nums">{formatOrderTimestamp(order.servedAt)}</span>
                    </div>
                  )}
                  {order.paidAt && (
                    <div className="crm-inline-between">
                      <span className="dark-sub">Bill Settled</span>
                      <span className="tabular-nums">{formatOrderTimestamp(order.paidAt)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Live Kitchen Status Actions for Unpaid Orders */}
              {!order.paid && (
                <div className="crm-drawer-section">
                  <div className="crm-sub-label">UPDATE LIVE ORDER STATUS</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {order.status === 'new' && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setOrderStatus(order.id, 'cooking');
                          showSakugaToast(`Order ${row.shortOrderId} cooking mein move ho gaya!`, 'gold', 'COOKING');
                        }}
                      >
                        <Flame size={14} strokeWidth={2.2} aria-hidden="true" />
                        <span>Mark Cooking</span>
                      </button>
                    )}
                    {(order.status === 'new' || order.status === 'cooking') && (
                      <button
                        type="button"
                        className="btn btn-sm btn-green"
                        onClick={() => {
                          setOrderStatus(order.id, 'ready');
                          showSakugaToast(`Order ${row.shortOrderId} Ready mark ho gaya!`, 'green', 'READY!');
                        }}
                      >
                        <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                        <span>Mark Ready</span>
                      </button>
                    )}
                    {order.status !== 'served' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-green"
                        onClick={() => {
                          setOrderStatus(order.id, 'served', 'Admin');
                          showSakugaToast(`Order ${row.shortOrderId} Served mark ho gaya!`, 'green', 'SERVED!');
                        }}
                      >
                        <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                        <span>Mark Served</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="crm-drawer-foot" style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {onRepeatOrder && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        onRepeatOrder(order);
                        onClose();
                      }}
                    >
                      <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Repeat Order in POS</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-ghost-dark"
                    onClick={handlePrintOrder}
                  >
                    <Printer size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Print Receipt</span>
                  </button>
                </div>
                <button type="button" className="btn-ghost-dark" onClick={onClose}>
                  Close
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

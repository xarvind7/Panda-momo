import { useMemo, useState } from 'react';
import {
  Armchair,
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  CreditCard,
  Download,
  Gift,
  Layers,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  BRAND,
  computeHourlySales,
  computePaymentMix,
  computeTopDishes,
  fmt,
  orderTotal,
  type State,
  type TableStatus,
} from '../data';
import {
  analyticsSummaryToCsv,
  buildCustomerInsights,
  computeCategoryRevenue,
  computeChannelSplit,
  computeCrmSummary,
  computeKitchenSla,
  computePromoAndRetentionRoi,
  computeTablePerformance,
  computeTierRevenueBreakdown,
  computeWaiterPerformance,
} from '../crm';
import { DishThumb } from '../ui';
import { showSakugaToast } from '../sakuga';

type AnalyticsScope = 'today' | 'week' | 'all';

interface CrmAnalyticsTabProps {
  state: State;
  now: number;
  onOpenCustomersSegment: (segment: 'vip' | 'regular' | 'new' | 'dormant') => void;
  onNavigateOrders: () => void;
}

const STATUS_LABEL: Record<TableStatus, string> = {
  free: 'Free',
  ordering: 'Ordering',
  cooking: 'Cooking',
  eating: 'Dining',
  bill: 'Bill Due',
  help: 'Needs Help',
};

export default function CrmAnalyticsTab({
  state,
  now,
  onOpenCustomersSegment,
  onNavigateOrders,
}: CrmAnalyticsTabProps) {
  const [scope, setScope] = useState<AnalyticsScope>('all');

  const scopedOrders = useMemo(() => {
    const weekStart = now - 7 * 24 * 3600 * 1000;
    return state.orders.filter((o) => {
      const ts = o.paidAt ?? o.createdAt;
      if (scope === 'today') return ts >= state.dayStart;
      if (scope === 'week') return ts >= weekStart;
      return true;
    });
  }, [state.orders, state.dayStart, scope, now]);

  const paidOrders = useMemo(() => scopedOrders.filter((o) => o.paid), [scopedOrders]);

  const totalRevenue = useMemo(
    () => paidOrders.reduce((s, o) => s + orderTotal(o, state.menu), 0),
    [paidOrders, state.menu]
  );

  const openRevenue = useMemo(
    () => scopedOrders.filter((o) => !o.paid).reduce((s, o) => s + orderTotal(o, state.menu), 0),
    [scopedOrders, state.menu]
  );

  const totalTips = useMemo(
    () => paidOrders.reduce((s, o) => s + (o.tip || 0), 0),
    [paidOrders]
  );

  const avgTicket = useMemo(
    () => (paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0),
    [totalRevenue, paidOrders.length]
  );

  const categoryRows = useMemo(
    () => computeCategoryRevenue(scopedOrders, state.menu),
    [scopedOrders, state.menu]
  );

  const channelSplit = useMemo(
    () => computeChannelSplit(scopedOrders, state.menu),
    [scopedOrders, state.menu]
  );

  const tableRows = useMemo(
    () => computeTablePerformance(state.tables, scopedOrders, state.menu, state),
    [state, scopedOrders]
  );

  const kitchenSla = useMemo(
    () => computeKitchenSla(scopedOrders, state.menu),
    [scopedOrders, state.menu]
  );

  const paymentMix = useMemo(
    () => computePaymentMix(paidOrders, state.menu),
    [paidOrders, state.menu]
  );

  const paymentTotal = useMemo(
    () => Math.max(1, paymentMix.reduce((s, p) => s + p.amount, 0)),
    [paymentMix]
  );

  const topDishes = useMemo(
    () => computeTopDishes(scopedOrders, state.menu, 6),
    [scopedOrders, state.menu]
  );

  const insights = useMemo(
    () => buildCustomerInsights(state.customers || [], state.orders, state.menu, now),
    [state.customers, state.orders, state.menu, now]
  );

  const crmSummary = useMemo(() => computeCrmSummary(insights), [insights]);

  const tierBreakdown = useMemo(
    () => computeTierRevenueBreakdown(insights),
    [insights]
  );

  const hourlySales = useMemo(
    () => computeHourlySales(paidOrders, state.dayStart, state.menu),
    [paidOrders, state.dayStart, state.menu]
  );

  const maxHourly = useMemo(
    () => Math.max(1, ...hourlySales.map((h) => h.amount)),
    [hourlySales]
  );

  const waiterRows = useMemo(
    () => computeWaiterPerformance(state.tables, scopedOrders, state.menu),
    [state.tables, scopedOrders, state.menu]
  );

  const retentionRoi = useMemo(
    () =>
      computePromoAndRetentionRoi(
        scopedOrders,
        state.customers || [],
        state.menu,
        state.promos || []
      ),
    [scopedOrders, state.customers, state.menu, state.promos]
  );

  const activeBrand = (state.brandName || BRAND).trim();

  const scopeLabel =
    scope === 'today' ? 'Today' : scope === 'week' ? 'Last 7 Days' : 'All Time';

  function handleExportReport() {
    const csv = analyticsSummaryToCsv(scopeLabel, categoryRows, tableRows, activeBrand);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = activeBrand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'panda-momo';
    link.download = `${slug}-analytics-${scope}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showSakugaToast(`${scopeLabel} Executive Analytics CSV download ho gaya!`, 'green', 'REPORT!');
  }

  return (
    <div className="crm-stack">
      {/* Analytics Scope Bar */}
      <div className="crm-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="crm-hero-title icon-heading" style={{ fontSize: 24 }}>
            <BarChart3 size={22} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
            <span>Business Analytics &amp; Retention Intelligence</span>
          </h1>
          <p className="dark-sub">
            Real-time category revenue, table productivity, kitchen prep SLA aur customer tier breakdown
          </p>
        </div>

        <div className="crm-quick-actions">
          <div className="crm-seg-group" role="tablist" aria-label="Analytics time range">
            {(
              [
                { id: 'today', label: 'Aaj' },
                { id: 'week', label: '7 Days' },
                { id: 'all', label: 'All Time' },
              ] as Array<{ id: AnalyticsScope; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={scope === opt.id}
                className={`crm-seg-btn ${scope === opt.id ? 'on' : ''}`}
                onClick={() => setScope(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button type="button" className="btn-ghost-dark" onClick={handleExportReport}>
            <Download size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 4-Column Financial & SLA KPI Grid */}
      <section className="crm-kpi-grid" aria-label="Analytics key performance indicators">
        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Settled Revenue ({scopeLabel})</span>
            <span className="crm-kpi-tag crm-tone-gold">Paid</span>
          </div>
          <div className="kpi-val tabular-nums">{fmt(totalRevenue)}</div>
          <div className="kpi-sub tabular-nums">
            {paidOrders.length} settled · {fmt(openRevenue)} open bill
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Average Ticket</span>
            <span className="crm-kpi-tag crm-tone-blue">{scopedOrders.length} Orders</span>
          </div>
          <div className="kpi-val tabular-nums">{fmt(avgTicket)}</div>
          <div className="kpi-sub tabular-nums">
            Tips collected: {fmt(totalTips)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Kitchen Prep SLA</span>
            <span
              className={`crm-kpi-tag ${
                kitchenSla.onTimePct >= 80 ? 'crm-tone-green' : 'crm-tone-red'
              }`}
            >
              {kitchenSla.onTimePct}% On-Time
            </span>
          </div>
          <div className="kpi-val tabular-nums">
            {kitchenSla.trackedCount > 0 ? `${kitchenSla.avgPrepMin}m` : '—'}
          </div>
          <div className="kpi-sub tabular-nums">
            {kitchenSla.trackedCount > 0
              ? `Est avg ${kitchenSla.avgEstMin}m · ${kitchenSla.trackedCount} orders`
              : 'Orders serve hone par track hoga'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Guest Retention</span>
            <span className="crm-kpi-tag crm-tone-green">{crmSummary.repeatRatePct}% Repeat</span>
          </div>
          <div className="kpi-val tabular-nums">{fmt(crmSummary.avgCustomerLtv)}</div>
          <div className="kpi-sub tabular-nums">
            Avg LTV · {crmSummary.vipCount} VIP · {crmSummary.highRiskCount} at-risk
          </div>
        </div>
      </section>

      {/* Row 1: Category Revenue Matrix + Customer Tier Value Breakdown */}
      <div className="crm-analytics-grid">
        <section className="d-card" aria-label="Category revenue breakdown">
          <div className="crm-section-head">
            <div>
              <h2 className="icon-heading">
                <Layers size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <span>Category Revenue Matrix</span>
              </h2>
              <p className="dark-sub">Kis menu category se sabse zyada kamai aa rahi hai</p>
            </div>
            <span className="dark-sub tabular-nums">{categoryRows.length} categories</span>
          </div>

          {categoryRows.length === 0 ? (
            <p className="dark-sub">Is period mein koi order nahi mila.</p>
          ) : (
            <div className="crm-rank-list">
              {categoryRows.map((row) => (
                <div key={row.category} className="crm-rank-row">
                  <div className="crm-rank-top">
                    <span className="crm-rank-name">
                      <strong>{row.category}</strong>
                      <span className="dark-sub tabular-nums"> · {row.unitsSold} sold</span>
                    </span>
                    <span className="tabular-nums">
                      <strong style={{ color: 'var(--gold)' }}>{fmt(row.revenue)}</strong>
                      <span className="dark-sub"> ({row.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="crm-rank-bar-bg">
                    <div
                      className="crm-rank-bar-fill"
                      style={{ width: `${Math.max(6, row.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dine-in vs WhatsApp Channel Split */}
          <div className="crm-pay-mix">
            <div className="crm-sub-label">Channel Split (Dine-in vs Delivery)</div>
            <div className="crm-channel-bar" aria-label="Channel revenue ratio">
              <div
                className="crm-channel-dine"
                style={{ width: `${channelSplit.dineSharePct}%` }}
              />
            </div>
            <div className="crm-inline-between dark-sub tabular-nums" style={{ marginTop: 8, fontSize: 12.5 }}>
              <span>
                Dine-in: <strong style={{ color: '#F8FAFC' }}>{fmt(channelSplit.dineRevenue)}</strong> ({channelSplit.dineOrders} orders · {channelSplit.dineSharePct}%)
              </span>
              <span>
                WhatsApp: <strong style={{ color: '#5BE39A' }}>{fmt(channelSplit.whatsappRevenue)}</strong> ({channelSplit.whatsappOrders} orders · {100 - channelSplit.dineSharePct}%)
              </span>
            </div>
          </div>
        </section>

        <section className="d-card" aria-label="Customer tier retention breakdown">
          <div className="crm-section-head">
            <div>
              <h2 className="icon-heading">
                <Users size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <span>Customer Tier Value</span>
              </h2>
              <p className="dark-sub">Click any tier to open segmented CRM list</p>
            </div>
            <strong className="crm-gold-num tabular-nums" style={{ fontSize: 18 }}>
              {crmSummary.totalCustomers} guests
            </strong>
          </div>

          <div className="crm-tier-cards">
            {tierBreakdown.map((row) => (
              <button
                key={row.tier}
                type="button"
                className="crm-tier-stat-row"
                onClick={() => onOpenCustomersSegment(row.tier)}
              >
                <div style={{ minWidth: 0, textAlign: 'left' }}>
                  <div className="crm-inline-meta">
                    <span className={`crm-tier-txt tier-${row.tier}`}>{row.label}</span>
                    <span className="dark-sub tabular-nums">· {row.count} guests</span>
                  </div>
                  <div className="crm-rank-bar-bg" style={{ marginTop: 6 }}>
                    <div
                      className={`crm-rank-bar-fill tier-bar-${row.tier}`}
                      style={{ width: `${Math.max(row.count > 0 ? 8 : 0, row.sharePct)}%` }}
                    />
                  </div>
                </div>
                <div className="crm-tier-val tabular-nums">
                  <strong>{fmt(row.revenue)}</strong>
                  <span className="dark-sub">{row.sharePct}% rev</span>
                </div>
              </button>
            ))}
          </div>

          {paymentMix.length > 0 && (
            <div className="crm-pay-mix">
              <div className="crm-sub-label dish-inline-label">
                <CreditCard size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Payment Mode Distribution</span>
              </div>
              <div className="crm-pay-grid">
                {paymentMix.map((pm) => {
                  const pct = Math.round((pm.amount / paymentTotal) * 100);
                  return (
                    <div key={pm.method} className="crm-pay-cell">
                      <span className="dark-sub">{pm.method}</span>
                      <strong className="tabular-nums">{fmt(pm.amount)}</strong>
                      <span className="crm-pay-pct tabular-nums">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Row 2: Table Productivity Leaderboard + Hourly Peak Trend & Top Dishes */}
      <div className="two-col">
        <section className="d-card" aria-label="Table performance leaderboard">
          <div className="crm-section-head">
            <div>
              <h2 className="icon-heading">
                <Armchair size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <span>Table &amp; Waiter Leaderboard</span>
              </h2>
              <p className="dark-sub">Revenue, orders aur average ticket per table</p>
            </div>
            <button type="button" className="btn-ghost-dark" onClick={onNavigateOrders}>
              <span>Live Orders</span>
              <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Table</th>
                  <th>Waiter</th>
                  <th>Status</th>
                  <th className="num">Orders</th>
                  <th className="num">Avg Bill</th>
                  <th className="num">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.tableNum} className="crm-tr">
                    <td>
                      <strong className="tabular-nums">Table {row.tableNum}</strong>
                    </td>
                    <td className="dark-sub">{row.waiter}</td>
                    <td>
                      <span className={`crm-status-text st-txt-${row.liveStatus === 'free' ? 'eating' : row.liveStatus === 'help' || row.liveStatus === 'bill' ? 'cooking' : row.liveStatus}`}>
                        {STATUS_LABEL[row.liveStatus]}
                      </span>
                    </td>
                    <td className="num tabular-nums">{row.orderCount}</td>
                    <td className="num tabular-nums dark-sub">{fmt(row.avgTicket)}</td>
                    <td className="num tabular-nums">
                      <strong style={{ color: 'var(--gold)' }}>{fmt(row.revenue)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="crm-stack">
          <section className="d-card" aria-label="Hourly revenue cadence">
            <div className="crm-section-head">
              <div>
                <h2 className="icon-heading">
                  <TrendingUp size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                  <span>Peak Hours Cadence</span>
                </h2>
                <p className="dark-sub">Last 10 hours settled bill intensity</p>
              </div>
              <span className="dark-sub dish-inline-label tabular-nums">
                <Clock size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>{fmt(totalRevenue)}</span>
              </span>
            </div>

            <div className="crm-bar-chart" role="img" aria-label="Peak hours revenue chart">
              {hourlySales.map((bucket) => {
                const pct =
                  bucket.amount > 0
                    ? Math.max(8, Math.round((bucket.amount / maxHourly) * 100))
                    : 3;
                const isPeak = bucket.amount === maxHourly && bucket.amount > 0;
                return (
                  <div
                    key={bucket.hourIndex}
                    className="crm-bar-col"
                    title={`${bucket.label}: ${fmt(bucket.amount)}`}
                  >
                    <span className="crm-bar-amt tabular-nums">
                      {bucket.amount > 0 ? `₹${Math.round(bucket.amount)}` : ''}
                    </span>
                    <div className="crm-bar-track">
                      <div
                        className={`crm-bar-fill ${isPeak ? 'peak' : ''}`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="crm-bar-lbl tabular-nums">
                      {bucket.hourIndex === 0 ? '10h' : bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="d-card" aria-label="Top performing dishes">
            <div className="crm-section-head">
              <h2 style={{ fontSize: 18 }}>Top Performing Dishes ({scopeLabel})</h2>
              <span className="dark-sub tabular-nums">{topDishes.length} ranked</span>
            </div>
            {topDishes.length === 0 ? (
              <p className="dark-sub">Orders aate hi bestsellers yahan dikhenge.</p>
            ) : (
              <div className="crm-list-gap">
                {topDishes.map((d, idx) => {
                  const menuPrice = state.menu.find((m) => m.id === d.id)?.price ?? 0;
                  const estRevenue = menuPrice * d.qty;
                  return (
                    <div key={d.id} className="crm-inline-between" style={{ padding: '6px 0', borderBottom: idx < topDishes.length - 1 ? '1px solid var(--d-border)' : 'none' }}>
                      <span className="dish-inline-label" style={{ minWidth: 0 }}>
                        <span className="dark-sub tabular-nums">0{idx + 1}.</span>
                        <DishThumb img={d.img} emoji={d.emoji} alt={d.name} size={24} decorative />
                        <span style={{ fontWeight: 600 }}>{d.name}</span>
                      </span>
                      <span className="tabular-nums" style={{ fontSize: 13 }}>
                        <strong>{d.qty} sold</strong>
                        {estRevenue > 0 && <span className="dark-sub"> · {fmt(estRevenue)}</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Row 3: Waiter & Staff Performance Leaderboard + Repeat vs First-Time Retention ROI */}
      <div className="two-col" data-testid="crm-waiter-and-roi-row">
        <section className="d-card" aria-label="Waiter and staff performance leaderboard">
          <div className="crm-section-head">
            <div>
              <h2 className="icon-heading">
                <Award size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <span>Waiter &amp; Staff Leaderboard</span>
              </h2>
              <p className="dark-sub">Assigned tables, orders served, average bill aur tips earned</p>
            </div>
            <span className="dark-sub tabular-nums">{waiterRows.length} staff</span>
          </div>

          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Waiter</th>
                  <th className="num">Tables</th>
                  <th className="num">Orders</th>
                  <th className="num">Avg Ticket</th>
                  <th className="num">Tips</th>
                  <th className="num">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {waiterRows.map((w, idx) => (
                  <tr key={w.waiter} className="crm-tr">
                    <td>
                      <div className="crm-inline-meta">
                        <span className="dark-sub tabular-nums">#{idx + 1}</span>
                        <strong>{w.waiter}</strong>
                      </div>
                    </td>
                    <td className="num tabular-nums dark-sub">{w.tablesAssigned}</td>
                    <td className="num tabular-nums">{w.orderCount}</td>
                    <td className="num tabular-nums dark-sub">{fmt(w.avgTicket)}</td>
                    <td className="num tabular-nums" style={{ color: '#5BE39A' }}>
                      {fmt(w.tipsEarned)}
                    </td>
                    <td className="num tabular-nums">
                      <strong style={{ color: 'var(--gold)' }}>{fmt(w.revenue)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="d-card" aria-label="Repeat vs first-time revenue and loyalty ROI">
          <div className="crm-section-head">
            <div>
              <h2 className="icon-heading">
                <Gift size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                <span>Retention &amp; Loyalty ROI</span>
              </h2>
              <p className="dark-sub">Repeat customer revenue contribution vs first-time guests</p>
            </div>
            <span className="crm-kpi-tag crm-tone-green tabular-nums">
              {retentionRoi.repeatRevenueSharePct}% Repeat Share
            </span>
          </div>

          <div className="crm-channel-bar" aria-label="Repeat vs first-time revenue ratio">
            <div
              className="crm-channel-dine"
              style={{ width: `${retentionRoi.repeatRevenueSharePct}%` }}
            />
          </div>

          <div className="crm-inline-between dark-sub tabular-nums" style={{ marginTop: 8, fontSize: 12.5 }}>
            <span>
              Repeat Guests (2+ visits):{' '}
              <strong style={{ color: '#FDE68A' }}>{fmt(retentionRoi.repeatCustomerRevenue)}</strong> ({retentionRoi.repeatRevenueSharePct}%)
            </span>
            <span>
              First-Time Guests:{' '}
              <strong style={{ color: '#F8FAFC' }}>{fmt(retentionRoi.firstTimeRevenue)}</strong> ({100 - retentionRoi.repeatRevenueSharePct}%)
            </span>
          </div>

          <div className="crm-profile-stats" style={{ marginTop: 14 }}>
            <div className="crm-pstat">
              <span className="dark-sub">Active Promos</span>
              <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                {retentionRoi.activePromosCount}
              </strong>
              <span className="dark-sub" style={{ fontSize: 11.5 }}>Live on QR bill</span>
            </div>
            <div className="crm-pstat">
              <span className="dark-sub">Reward Eligible</span>
              <strong className="tabular-nums" style={{ color: '#5BE39A' }}>
                {retentionRoi.rewardEligibleGuests} guests
              </strong>
              <span className="dark-sub" style={{ fontSize: 11.5 }}>50+ loyalty pts</span>
            </div>
            <div className="crm-pstat">
              <span className="dark-sub">Avg Engagement</span>
              <strong className="tabular-nums" style={{ color: '#93C5FD' }}>
                {crmSummary.avgEngagementScore}/100
              </strong>
              <span className="dark-sub" style={{ fontSize: 11.5 }}>RFM health score</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

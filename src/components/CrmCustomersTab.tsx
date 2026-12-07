import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cake,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Megaphone,
  MessageCircle,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Search,
  Send,
  Tag,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  BRAND,
  byId,
  fmt,
  orderTotal,
  shortId,
  type State,
} from '../data';
import {
  buildCustomWhatsAppUrl,
  buildCustomerInsights,
  buildWhatsAppMessageUrl,
  CAMPAIGN_TEMPLATES,
  computeCrmSummary,
  customersToCsv,
  filterAndSortCustomers,
  formatRelativeVisit,
  LOYALTY_REWARDS_CATALOG,
  parseBulkCustomersInput,
  PRESET_CRM_TAGS,
  renderWhatsAppTemplate,
  type CustomerInsight,
  type CustomerSegmentFilter,
  type CustomerSortKey,
  type LoyaltyRewardItem,
  type OutreachTemplateKind,
} from '../crm';
import {
  addCustomerManual,
  adjustCustomerPoints,
  deleteCustomerRecord,
  importCustomersBulk,
  recordCustomerVisit,
  updateCustomerProfile,
} from '../store';
import { showSakugaToast } from '../sakuga';

interface CrmCustomersTabProps {
  state: State;
  now: number;
  initialSelectedPhone?: string | null;
  onClearInitialSelected?: () => void;
  initialSegment?: CustomerSegmentFilter | null;
  onClearInitialSegment?: () => void;
  initialOpenAddModal?: boolean;
  onClearInitialAddModal?: () => void;
  onQuickOrderForCustomer?: (phone: string, initialCart?: Record<string, number>) => void;
  onRequestConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) => void;
}

type ExtraQuickFilter = 'none' | 'birthdays' | 'high_value' | 'at_risk' | 'reward_ready';

export default function CrmCustomersTab({
  state,
  now,
  initialSelectedPhone,
  onClearInitialSelected,
  initialSegment,
  onClearInitialSegment,
  initialOpenAddModal,
  onClearInitialAddModal,
  onQuickOrderForCustomer,
  onRequestConfirm,
}: CrmCustomersTabProps) {
  const activeBrand = (state.brandName || BRAND).trim() || BRAND;
  const [segment, setSegment] = useState<CustomerSegmentFilter>(initialSegment || 'all');
  const [quickFilter, setQuickFilter] = useState<ExtraQuickFilter>('none');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<CustomerSortKey>('recent');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(initialSelectedPhone || null);
  const [showAddModal, setShowAddModal] = useState<boolean>(Boolean(initialOpenAddModal));
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [bulkImportText, setBulkImportText] = useState<string>('');
  const [bulkImportErr, setBulkImportErr] = useState<string>('');

  // Multi-select bulk CRM state
  const [selectedPhones, setSelectedPhones] = useState<Set<string>>(new Set());
  const [bulkTagValue, setBulkTagValue] = useState<string>('VIP');

  // WhatsApp Campaign Studio Modal state
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [campaignTemplateKind, setCampaignTemplateKind] = useState<OutreachTemplateKind>('promo');
  const [campaignMessage, setCampaignMessage] = useState<string>(CAMPAIGN_TEMPLATES.promo.body);
  const [campaignSentPhones, setCampaignSentPhones] = useState<Set<string>>(new Set());
  const [campaignScope, setCampaignScope] = useState<'selected' | 'filtered' | 'vip' | 'dormant' | 'birthdays'>('filtered');

  // Add customer form state
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addPoints, setAddPoints] = useState('25');
  const [addBirthday, setAddBirthday] = useState('');
  const [addTags, setAddTags] = useState<string[]>(['Regular']);
  const [addNotes, setAddNotes] = useState('');
  const [addErr, setAddErr] = useState('');

  // Drawer editable fields
  const [editName, setEditName] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editBirthday, setEditBirthday] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [customPointsDelta, setCustomPointsDelta] = useState('');

  useEffect(() => {
    if (initialSelectedPhone) {
      setSelectedPhone(initialSelectedPhone);
      onClearInitialSelected?.();
    }
  }, [initialSelectedPhone, onClearInitialSelected]);

  useEffect(() => {
    if (initialSegment) {
      setSegment(initialSegment);
      setQuickFilter('none');
      onClearInitialSegment?.();
    }
  }, [initialSegment, onClearInitialSegment]);

  useEffect(() => {
    if (initialOpenAddModal) {
      setShowAddModal(true);
      onClearInitialAddModal?.();
    }
  }, [initialOpenAddModal, onClearInitialAddModal]);

  const insights = useMemo(
    () => buildCustomerInsights(state.customers || [], state.orders, state.menu, now),
    [state.customers, state.orders, state.menu, now]
  );

  const summary = useMemo(() => computeCrmSummary(insights), [insights]);

  const baseFiltered = useMemo(
    () => filterAndSortCustomers(insights, segment, search, sortBy),
    [insights, segment, search, sortBy]
  );

  const filtered = useMemo(() => {
    let list = baseFiltered;
    if (selectedTagFilter !== 'ALL') {
      list = list.filter((i) =>
        i.tags.some((t) => t.toLowerCase() === selectedTagFilter.toLowerCase())
      );
    }
    if (quickFilter === 'birthdays') {
      return list.filter(
        (i) => i.daysUntilBirthday !== null && i.daysUntilBirthday <= 30
      );
    }
    if (quickFilter === 'high_value') {
      return list.filter((i) => i.totalSpent >= 500);
    }
    if (quickFilter === 'at_risk') {
      return list.filter((i) => i.churnRisk === 'high');
    }
    if (quickFilter === 'reward_ready') {
      return list.filter((i) => i.loyaltyPoints >= 50);
    }
    return list;
  }, [baseFiltered, quickFilter, selectedTagFilter]);

  const parsedBulkPreview = useMemo(
    () => parseBulkCustomersInput(bulkImportText),
    [bulkImportText]
  );

  const selectedInsight: CustomerInsight | null = useMemo(
    () => (selectedPhone ? insights.find((i) => i.customer.phone === selectedPhone) || null : null),
    [insights, selectedPhone]
  );

  const activePromo = useMemo(
    () => (state.promos || []).find((p) => p.active) || null,
    [state.promos]
  );

  const campaignRecipients = useMemo(() => {
    if (campaignScope === 'selected') {
      return insights.filter((i) => selectedPhones.has(i.customer.phone));
    }
    if (campaignScope === 'vip') {
      return insights.filter((i) => i.tier === 'vip');
    }
    if (campaignScope === 'dormant') {
      return insights.filter((i) => i.tier === 'dormant' || i.churnRisk === 'high');
    }
    if (campaignScope === 'birthdays') {
      return insights.filter((i) => i.daysUntilBirthday !== null && i.daysUntilBirthday <= 30);
    }
    return filtered;
  }, [campaignScope, insights, selectedPhones, filtered]);

  useEffect(() => {
    if (!selectedInsight) return;
    setEditName(selectedInsight.customer.name);
    setEditNotes(selectedInsight.notes);
    setEditBirthday(selectedInsight.birthday);
    setCustomTagInput('');
    setCustomPointsDelta('');
  }, [selectedInsight?.customer.phone]);

  useEffect(() => {
    if (!selectedPhone && !showAddModal && !showCampaignModal && !showImportModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showCampaignModal) setShowCampaignModal(false);
        else if (showImportModal) setShowImportModal(false);
        else if (showAddModal) setShowAddModal(false);
        else if (selectedPhone) setSelectedPhone(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhone, showAddModal, showCampaignModal, showImportModal]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((item) => selectedPhones.has(item.customer.phone));

  function toggleSelectPhone(phone: string) {
    setSelectedPhones((prev) => {
      const next = new Set(prev);
      if (next.has(phone)) next.delete(phone);
      else next.add(phone);
      return next;
    });
  }

  function toggleSelectAllVisible() {
    if (allVisibleSelected) {
      setSelectedPhones(new Set());
    } else {
      setSelectedPhones(new Set(filtered.map((f) => f.customer.phone)));
    }
  }

  function handleBulkAddTag() {
    if (selectedPhones.size === 0 || !bulkTagValue) return;
    let count = 0;
    for (const phone of selectedPhones) {
      const target = insights.find((i) => i.customer.phone === phone);
      if (!target) continue;
      if (!target.tags.includes(bulkTagValue)) {
        updateCustomerProfile(phone, { tags: [...target.tags, bulkTagValue] });
        count += 1;
      }
    }
    showSakugaToast(
      count > 0
        ? `"${bulkTagValue}" tag ${count} customers par apply ho gaya!`
        : `Selected customers par "${bulkTagValue}" tag pehle se hai.`,
      'green',
      'TAGGED!'
    );
  }

  function handleBulkBonusPoints(delta: number) {
    if (selectedPhones.size === 0) return;
    let count = 0;
    for (const phone of selectedPhones) {
      const target = insights.find((i) => i.customer.phone === phone);
      if (!target) continue;
      adjustCustomerPoints(phone, delta, target.loyaltyPoints);
      count += 1;
    }
    showSakugaToast(
      `+${delta} bonus points ${count} customers ko add ho gaye!`,
      'green',
      `+${delta} PTS`
    );
  }

  function handleExportCsv(customList?: CustomerInsight[]) {
    const list = customList || filtered;
    if (list.length === 0) {
      showSakugaToast('Export karne ke liye koi customer nahi hai.', 'gold', 'EMPTY');
      return;
    }
    try {
      const csv = customersToCsv(list);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `panda-momo-crm-customers.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSakugaToast(`${list.length} customers CSV export ho gaya!`, 'green', 'CSV!');
    } catch {
      showSakugaToast('CSV download nahi ho paya.', 'red', 'ERR');
    }
  }

  function openCampaignStudio(defaultScope: 'selected' | 'filtered' | 'vip' | 'dormant' | 'birthdays') {
    setCampaignScope(defaultScope);
    setCampaignSentPhones(new Set());
    if (defaultScope === 'birthdays') {
      setCampaignTemplateKind('birthday');
      setCampaignMessage(CAMPAIGN_TEMPLATES.birthday.body);
    } else if (defaultScope === 'dormant') {
      setCampaignTemplateKind('winback');
      setCampaignMessage(CAMPAIGN_TEMPLATES.winback.body);
    } else if (defaultScope === 'vip') {
      setCampaignTemplateKind('vip_invite');
      setCampaignMessage(CAMPAIGN_TEMPLATES.vip_invite.body);
    } else {
      setCampaignTemplateKind('promo');
      setCampaignMessage(CAMPAIGN_TEMPLATES.promo.body);
    }
    setShowCampaignModal(true);
  }

  function handleAddCustomerSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = addCustomerManual({
      name: addName,
      phone: addPhone,
      tags: addTags,
      notes: addNotes,
      birthday: addBirthday,
      loyaltyPoints: Number(addPoints) || 0,
    });
    if (!res.ok) {
      setAddErr(res.error);
      return;
    }
    setAddErr('');
    setAddName('');
    setAddPhone('');
    setAddPoints('25');
    setAddBirthday('');
    setAddTags(['Regular']);
    setAddNotes('');
    setShowAddModal(false);
    setSelectedPhone(res.customer.phone);
    showSakugaToast(`${res.customer.name} CRM mein add ho gaya!`, 'green', 'SAVED!');
  }

  function toggleTagForSelected(tag: string) {
    if (!selectedInsight) return;
    const exists = selectedInsight.tags.includes(tag);
    const nextTags = exists
      ? selectedInsight.tags.filter((t) => t !== tag)
      : [...selectedInsight.tags, tag];
    updateCustomerProfile(selectedInsight.customer.phone, { tags: nextTags });
  }

  function handleAddCustomTag(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInsight) return;
    const clean = customTagInput.trim();
    if (!clean) return;
    if (!selectedInsight.tags.includes(clean)) {
      updateCustomerProfile(selectedInsight.customer.phone, {
        tags: [...selectedInsight.tags, clean],
      });
    }
    setCustomTagInput('');
  }

  function handleSaveDrawerProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInsight) return;
    const cleanName = editName.trim() || selectedInsight.customer.name;
    updateCustomerProfile(selectedInsight.customer.phone, {
      name: cleanName,
      notes: editNotes,
      birthday: editBirthday,
    });
    showSakugaToast(`${cleanName} ka profile update ho gaya!`, 'green', 'SAVED!');
  }

  function handleApplyCustomPoints(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedInsight) return;
    const delta = Math.round(Number(customPointsDelta));
    if (!Number.isFinite(delta) || delta === 0) return;
    adjustCustomerPoints(selectedInsight.customer.phone, delta, selectedInsight.loyaltyPoints);
    showSakugaToast(
      `${delta > 0 ? '+' : ''}${delta} points update ho gaye!`,
      delta > 0 ? 'green' : 'gold',
      'PTS!'
    );
    setCustomPointsDelta('');
  }

  function handleRedeemReward(reward: LoyaltyRewardItem) {
    if (!selectedInsight) return;
    if (selectedInsight.loyaltyPoints < reward.pointsCost) {
      showSakugaToast(
        `${reward.title} ke liye ${reward.pointsCost} pts chahiye (abhi ${selectedInsight.loyaltyPoints} pts hain).`,
        'gold',
        'LOW PTS'
      );
      return;
    }
    adjustCustomerPoints(
      selectedInsight.customer.phone,
      -reward.pointsCost,
      selectedInsight.loyaltyPoints
    );
    const stamp = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const noteLine = `[${stamp}: Redeemed ${reward.title} (-${reward.pointsCost} pts)]`;
    const mergedNotes = selectedInsight.notes
      ? `${selectedInsight.notes} ${noteLine}`.slice(0, 300)
      : noteLine;
    updateCustomerProfile(selectedInsight.customer.phone, { notes: mergedNotes });
    setEditNotes(mergedNotes);
    showSakugaToast(
      `${selectedInsight.customer.name} ke liye "${reward.title}" redeem ho gaya (-${reward.pointsCost} pts)!`,
      'green',
      'REWARD!'
    );
  }

  function handleBulkImportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (parsedBulkPreview.validRows.length === 0) {
      setBulkImportErr('Kam se kam 1 valid customer line daalo (e.g. Rohan Verma, 9876543210, VIP).');
      return;
    }
    const res = importCustomersBulk(parsedBulkPreview.validRows);
    if (!res.ok) {
      setBulkImportErr(res.error || 'Import nahi ho paya.');
      return;
    }
    setBulkImportErr('');
    setBulkImportText('');
    setShowImportModal(false);
    showSakugaToast(
      `${res.added} naye guests add huye aur ${res.updated} existing profiles update huye!`,
      'green',
      'IMPORTED!'
    );
  }

  const segments: Array<{ id: CustomerSegmentFilter; label: string; count: number }> = [
    { id: 'all', label: 'Sab Guests', count: summary.totalCustomers },
    { id: 'vip', label: 'VIP', count: summary.vipCount },
    { id: 'regular', label: 'Regular', count: summary.regularCount },
    { id: 'new', label: 'New', count: summary.newCount },
    { id: 'dormant', label: 'Follow-up', count: summary.dormantCount },
  ];

  const previewTarget = campaignRecipients[0] || insights[0] || null;

  return (
    <div className="crm-stack">
      {/* Header Toolbar */}
      <div className="crm-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="crm-hero-title icon-heading" style={{ fontSize: 24 }}>
            <Users size={22} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
            <span>Customer CRM &amp; Outreach Studio</span>
          </h1>
          <p className="dark-sub">
            360° guest profiles, VIP progress, bulk tagging, loyalty reward redemption aur personalized WhatsApp campaigns
          </p>
        </div>
        <div className="crm-quick-actions">
          <button
            type="button"
            className="btn-ghost-dark"
            onClick={() => openCampaignStudio(selectedPhones.size > 0 ? 'selected' : 'filtered')}
          >
            <Megaphone size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>WhatsApp Campaign</span>
          </button>
          <button
            type="button"
            className="btn-ghost-dark"
            data-testid="crm-open-import-btn"
            onClick={() => {
              setBulkImportErr('');
              setShowImportModal(true);
            }}
          >
            <Upload size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Import Guests</span>
          </button>
          <button type="button" className="btn-ghost-dark" onClick={() => handleExportCsv()}>
            <Download size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setAddErr('');
              setShowAddModal(true);
            }}
          >
            <UserPlus size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* 4-Column CRM KPI Summary */}
      <section className="crm-kpi-grid" aria-label="Customer CRM KPIs">
        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Total Guests</span>
            <span className="crm-kpi-tag crm-tone-blue">{summary.newCount} New</span>
          </div>
          <div className="kpi-val tabular-nums">{summary.totalCustomers}</div>
          <div className="kpi-sub tabular-nums">
            {summary.upcomingBirthdayCount} upcoming birthdays (30d)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Repeat Rate</span>
            <span className="crm-kpi-tag crm-tone-green">{summary.vipCount} VIP</span>
          </div>
          <div className="kpi-val tabular-nums">{summary.repeatRatePct}%</div>
          <div className="kpi-sub tabular-nums">
            {summary.regularCount} Regular · {summary.highRiskCount} at-risk
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Tracked Spend</span>
            <span className="crm-kpi-tag crm-tone-gold">LTV</span>
          </div>
          <div className="kpi-val tabular-nums">{fmt(summary.totalTrackedRevenue)}</div>
          <div className="kpi-sub tabular-nums">Avg {fmt(summary.avgCustomerLtv)} / guest</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-head-row">
            <span className="kpi-label">Loyalty Pool</span>
            <span className="crm-kpi-tag crm-tone-gold">Rewards</span>
          </div>
          <div className="kpi-val tabular-nums">{summary.totalLoyaltyPoints.toLocaleString('en-IN')}</div>
          <div className="kpi-sub">1 pt per ₹10 bill + 5 pts / visit</div>
        </div>
      </section>

      {/* Multi-Select Bulk Action Bar */}
      <AnimatePresence>
        {selectedPhones.size > 0 && (
          <motion.div
            className="crm-bulk-bar"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            role="region"
            aria-label="Bulk customer actions"
          >
            <div className="crm-inline-meta">
              <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                {selectedPhones.size} selected
              </strong>
              <button
                type="button"
                className="btn-ghost-dark btn-xs"
                onClick={() => setSelectedPhones(new Set())}
              >
                Clear
              </button>
            </div>
            <div className="crm-bulk-actions">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <select
                  className="d-select crm-bulk-select"
                  value={bulkTagValue}
                  onChange={(e) => setBulkTagValue(e.target.value)}
                  aria-label="Select tag for bulk apply"
                >
                  {PRESET_CRM_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-ghost-dark btn-xs" onClick={handleBulkAddTag}>
                  <Tag size={12} strokeWidth={2.2} aria-hidden="true" />
                  <span>Apply Tag</span>
                </button>
              </div>
              <button
                type="button"
                className="btn-ghost-dark btn-xs"
                onClick={() => handleBulkBonusPoints(50)}
              >
                <Plus size={12} strokeWidth={2.4} aria-hidden="true" />
                <span>+50 Pts All</span>
              </button>
              <button
                type="button"
                className="btn-ghost-dark btn-xs"
                onClick={() =>
                  handleExportCsv(insights.filter((i) => selectedPhones.has(i.customer.phone)))
                }
              >
                <Download size={12} strokeWidth={2.2} aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-green btn-xs"
                onClick={() => openCampaignStudio('selected')}
              >
                <Megaphone size={12} strokeWidth={2.3} aria-hidden="true" />
                <span>Campaign ({selectedPhones.size})</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter, Search & Sort Controls */}
      <section className="d-card crm-directory-card" aria-label="Customer directory">
        <div className="crm-filter-bar">
          <div className="crm-seg-group" role="tablist" aria-label="Customer segments">
            {segments.map((seg) => (
              <button
                key={seg.id}
                type="button"
                role="tab"
                aria-selected={segment === seg.id}
                className={`crm-seg-btn ${segment === seg.id ? 'on' : ''}`}
                onClick={() => setSegment(seg.id)}
              >
                <span>{seg.label}</span>
                <span className="crm-seg-cnt tabular-nums">{seg.count}</span>
              </button>
            ))}
          </div>

          <div className="crm-controls-right">
            <div className="d-search-wrap crm-search-sm-wrap">
              <Search size={14} strokeWidth={2.2} className="d-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="d-input crm-search-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Naam, phone, dish ya tag…"
                aria-label="Customers search karo"
              />
            </div>
            <select
              className="d-select crm-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CustomerSortKey)}
              aria-label="Sort customers"
            >
              <option value="recent">Sort: Last Visit</option>
              <option value="spend">Sort: Highest Spend</option>
              <option value="visits">Sort: Most Visits</option>
              <option value="points">Sort: Loyalty Points</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Secondary Smart Filters Row */}
        <div className="crm-quick-filter-row" role="group" aria-label="Smart CRM filters">
          <span className="dark-sub" style={{ fontSize: 12 }}>Smart Lens:</span>
          {(
            [
              { id: 'none', label: 'All Matching' },
              { id: 'high_value', label: 'High Spend (₹500+)' },
              { id: 'reward_ready', label: 'Reward Ready (50+ pts)' },
              { id: 'birthdays', label: `Birthdays (${summary.upcomingBirthdayCount})` },
              { id: 'at_risk', label: `At-Risk (${summary.highRiskCount})` },
            ] as Array<{ id: ExtraQuickFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`crm-lens-btn ${quickFilter === f.id ? 'on' : ''}`}
              onClick={() => setQuickFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 1-Click Tag Filter Row */}
        <div className="crm-quick-filter-row crm-tag-filter-row" role="group" aria-label="Filter by guest tags">
          <span className="dark-sub" style={{ fontSize: 12 }}>Tag Filter:</span>
          <button
            type="button"
            className={`crm-lens-btn ${selectedTagFilter === 'ALL' ? 'on' : ''}`}
            onClick={() => setSelectedTagFilter('ALL')}
          >
            All Tags
          </button>
          {PRESET_CRM_TAGS.slice(0, 8).map((tag) => (
            <button
              key={tag}
              type="button"
              className={`crm-lens-btn ${selectedTagFilter === tag ? 'on' : ''}`}
              onClick={() => setSelectedTagFilter((cur) => (cur === tag ? 'ALL' : tag))}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* High-Density Data Table */}
        {filtered.length === 0 ? (
          <div className="crm-empty-box">
            <p className="dark-sub">
              {search || segment !== 'all' || quickFilter !== 'none' || selectedTagFilter !== 'ALL'
                ? 'Is filter ya search mein koi customer nahi mila.'
                : 'Abhi koi customer record nahi hai. Guest QR scan karega ya aap + Add Customer se add kar sakte ho.'}
            </p>
            {(search || segment !== 'all' || quickFilter !== 'none' || selectedTagFilter !== 'ALL') && (
              <button
                type="button"
                className="btn-ghost-dark"
                onClick={() => {
                  setSearch('');
                  setSegment('all');
                  setQuickFilter('none');
                  setSelectedTagFilter('ALL');
                }}
              >
                Filters reset karo
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop High-Density Table */}
            <div className="crm-table-wrap crm-desktop-only">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th style={{ width: 34 }}>
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all visible customers"
                        className="crm-checkbox"
                      />
                    </th>
                    <th>Guest</th>
                    <th>Segment &amp; Risk</th>
                    <th>Visits</th>
                    <th>Favorite Dish</th>
                    <th className="num">Spend</th>
                    <th className="num">Points</th>
                    <th className="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const isSel = selectedPhone === item.customer.phone;
                    const isChecked = selectedPhones.has(item.customer.phone);
                    return (
                      <tr
                        key={item.customer.phone}
                        className={`crm-tr ${isSel ? 'selected' : ''}`}
                      >
                        <td>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectPhone(item.customer.phone)}
                            aria-label={`Select ${item.customer.name}`}
                            className="crm-checkbox"
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="crm-guest-cell-btn"
                            onClick={() => setSelectedPhone(item.customer.phone)}
                            aria-label={`Open profile for ${item.customer.name}`}
                          >
                            <span className="crm-avatar-sm">
                              {item.customer.name.charAt(0).toUpperCase()}
                            </span>
                            <span className="crm-guest-meta">
                              <strong className="crm-guest-name">{item.customer.name}</strong>
                              <span className="dark-sub tabular-nums crm-guest-sub">
                                +91 {item.customer.phone}
                                {item.customer.table ? ` · T${item.customer.table}` : ''}
                                {item.tags.length > 0 ? ` · ${item.tags.slice(0, 2).join(', ')}` : ''}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td>
                          <div className="crm-inline-meta" style={{ gap: 6 }}>
                            <span className={`crm-tier-txt tier-${item.tier}`}>{item.tierLabel}</span>
                            <span className="dark-sub tabular-nums" style={{ fontSize: 11.5 }}>
                              · Score {item.engagementScore}/100
                            </span>
                            {item.daysUntilBirthday !== null && item.daysUntilBirthday <= 14 && (
                              <span className="dark-sub tabular-nums" style={{ fontSize: 11.5, color: 'var(--gold)' }}>
                                · {item.daysUntilBirthday === 0 ? 'Bday Today' : `Bday ${item.daysUntilBirthday}d`}
                              </span>
                            )}
                          </div>
                          <div className="dark-sub" style={{ fontSize: 11.5 }}>
                            {item.nextActionLabel}
                          </div>
                        </td>
                        <td className="tabular-nums">
                          <div>{item.customer.visits} {item.customer.visits === 1 ? 'visit' : 'visits'}</div>
                          <div className="dark-sub" style={{ fontSize: 12 }}>
                            {formatRelativeVisit(item.customer.lastVisitAt, now)}
                          </div>
                        </td>
                        <td>
                          <div className="crm-dish-cell">{item.favoriteDish || '—'}</div>
                          <div className="dark-sub tabular-nums" style={{ fontSize: 12 }}>
                            {item.orderCount} {item.orderCount === 1 ? 'order' : 'orders'}
                          </div>
                        </td>
                        <td className="num tabular-nums">
                          <strong style={{ color: 'var(--gold)' }}>{fmt(item.totalSpent)}</strong>
                        </td>
                        <td className="num tabular-nums">
                          <strong>{item.loyaltyPoints}</strong>
                          <span className="dark-sub"> pts</span>
                        </td>
                        <td className="num">
                          <div className="crm-row-actions">
                            <button
                              type="button"
                              className="btn-ghost-dark btn-xs"
                              onClick={() => setSelectedPhone(item.customer.phone)}
                            >
                              Profile
                            </button>
                            <a
                              href={buildWhatsAppMessageUrl(
                                item.customer,
                                item.daysUntilBirthday !== null && item.daysUntilBirthday <= 7
                                  ? 'birthday'
                                  : item.tier === 'dormant'
                                    ? 'winback'
                                    : 'promo',
                                activePromo,
                                activeBrand
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-green btn-xs"
                              aria-label={`WhatsApp ${item.customer.name}`}
                            >
                              <MessageCircle size={12} strokeWidth={2.3} aria-hidden="true" />
                              <span>WhatsApp</span>
                              <ExternalLink size={11} strokeWidth={2.2} aria-hidden="true" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Zero-Overflow Guest Cards */}
            <div className="crm-mobile-cards" aria-label="Mobile customer list">
              {filtered.map((item) => (
                <article key={item.customer.phone} className="crm-mobile-card">
                  <div className="crm-inline-between">
                    <button
                      type="button"
                      className="crm-guest-cell-btn"
                      onClick={() => setSelectedPhone(item.customer.phone)}
                      aria-label={`Open mobile profile for ${item.customer.name}`}
                    >
                      <span className="crm-avatar-sm">
                        {item.customer.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="crm-guest-meta">
                        <strong className="crm-guest-name">{item.customer.name}</strong>
                        <span className="dark-sub tabular-nums" style={{ fontSize: 12 }}>
                          +91 {item.customer.phone}
                        </span>
                      </span>
                    </button>
                    <span className={`crm-tier-txt tier-${item.tier}`}>{item.tierLabel}</span>
                  </div>

                  <div className="crm-mobile-meta tabular-nums">
                    <span>{item.customer.visits} visits · Score {item.engagementScore}/100</span>
                    <strong style={{ color: 'var(--gold)' }}>{fmt(item.totalSpent)}</strong>
                    <span>{item.loyaltyPoints} pts</span>
                  </div>

                  <div className="crm-mobile-card-actions">
                    <button
                      type="button"
                      className="btn-ghost-dark btn-xs"
                      onClick={() => setSelectedPhone(item.customer.phone)}
                    >
                      Open Profile
                    </button>
                    <a
                      href={buildWhatsAppMessageUrl(
                        item.customer,
                        item.tier === 'dormant' ? 'winback' : 'promo',
                        activePromo,
                        activeBrand
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-green btn-xs"
                    >
                      <MessageCircle size={12} strokeWidth={2.3} aria-hidden="true" />
                      <span>WhatsApp</span>
                      <ExternalLink size={11} strokeWidth={2.2} aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ============ 360° CUSTOMER PROFILE DRAWER ============ */}
      <AnimatePresence>
        {selectedInsight && (
          <motion.div
            className="crm-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhone(null)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedInsight.customer.name} customer profile`}
              className="crm-drawer"
              initial={{ x: 440 }}
              animate={{ x: 0 }}
              exit={{ x: 440 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div className="crm-drawer-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div className="crm-avatar-lg">
                    {selectedInsight.customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="crm-inline-meta">
                      <h2 style={{ fontSize: 20 }}>{selectedInsight.customer.name}</h2>
                      <span className={`crm-tier-txt tier-${selectedInsight.tier}`}>
                        {selectedInsight.tierLabel}
                      </span>
                    </div>
                    <div className="dark-sub tabular-nums" style={{ marginTop: 2 }}>
                      +91 {selectedInsight.customer.phone}
                      {selectedInsight.customer.table ? ` · Table ${selectedInsight.customer.table}` : ''}
                      {' · '}
                      {selectedInsight.customer.visits} visits
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  aria-label="Profile band karo"
                  onClick={() => setSelectedPhone(null)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              <div className="crm-drawer-body">
                {/* VIP Tier Progress & Churn Status */}
                <div className="crm-vip-progress-box">
                  <div className="crm-inline-between" style={{ fontSize: 12.5 }}>
                    <strong>{selectedInsight.vipNextStep}</strong>
                    <span className="dark-sub tabular-nums">{selectedInsight.vipProgressPct}%</span>
                  </div>
                  <div className="crm-rank-bar-bg" style={{ marginTop: 6 }}>
                    <div
                      className="crm-rank-bar-fill"
                      style={{ width: `${selectedInsight.vipProgressPct}%` }}
                    />
                  </div>
                  <div className="crm-inline-between dark-sub" style={{ fontSize: 11.5, marginTop: 6 }}>
                    <span>
                      Retention Status:{' '}
                      <strong
                        style={{
                          color:
                            selectedInsight.churnRisk === 'high'
                              ? '#FF8A75'
                              : selectedInsight.churnRisk === 'medium'
                                ? 'var(--gold)'
                                : '#5BE39A',
                        }}
                      >
                        {selectedInsight.churnRisk === 'high'
                          ? 'Follow-up Needed'
                          : selectedInsight.churnRisk === 'medium'
                            ? 'Warm'
                            : 'Active & Healthy'}
                      </strong>
                    </span>
                    <span className="tabular-nums">
                      Last visit: {formatRelativeVisit(selectedInsight.customer.lastVisitAt, now)}
                    </span>
                  </div>
                </div>

                {/* 3 Profile Metrics + Flexible Loyalty Points Controls */}
                <div className="crm-profile-stats">
                  <div className="crm-pstat">
                    <span className="dark-sub">Lifetime Spend</span>
                    <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                      {fmt(selectedInsight.totalSpent)}
                    </strong>
                    <span className="dark-sub tabular-nums" style={{ fontSize: 11.5 }}>
                      Avg {fmt(selectedInsight.avgOrderValue)}/order
                    </span>
                  </div>
                  <div className="crm-pstat">
                    <span className="dark-sub">Orders</span>
                    <strong className="tabular-nums">{selectedInsight.orderCount}</strong>
                    <span className="dark-sub" style={{ fontSize: 11.5 }}>
                      Fav: {selectedInsight.favoriteDish || '—'}
                    </span>
                  </div>
                  <div className="crm-pstat">
                    <span className="dark-sub">Loyalty Wallet</span>
                    <strong className="tabular-nums" style={{ color: '#5BE39A' }}>
                      {selectedInsight.loyaltyPoints} pts
                    </strong>
                    <div className="crm-pts-btns">
                      <button
                        type="button"
                        className="crm-pts-btn"
                        aria-label="Redeem 50 points"
                        onClick={() => {
                          adjustCustomerPoints(
                            selectedInsight.customer.phone,
                            -50,
                            selectedInsight.loyaltyPoints
                          );
                          showSakugaToast('50 points redeem ho gaye!', 'gold', '-50 PTS');
                        }}
                      >
                        -50
                      </button>
                      <button
                        type="button"
                        className="crm-pts-btn add"
                        aria-label="Add 50 bonus points"
                        onClick={() => {
                          adjustCustomerPoints(
                            selectedInsight.customer.phone,
                            50,
                            selectedInsight.loyaltyPoints
                          );
                          showSakugaToast('+50 bonus points add ho gaye!', 'green', '+50 PTS');
                        }}
                      >
                        +50
                      </button>
                    </div>
                  </div>
                </div>

                {/* Custom Points Adjustment */}
                <form onSubmit={handleApplyCustomPoints} className="crm-inline-form">
                  <input
                    type="number"
                    className="d-input"
                    value={customPointsDelta}
                    onChange={(e) => setCustomPointsDelta(e.target.value)}
                    placeholder="Custom pts adjust (e.g. 100 ya -30)"
                    aria-label="Custom loyalty points adjustment"
                  />
                  <button type="submit" className="btn-ghost-dark" style={{ whiteSpace: 'nowrap' }}>
                    Update Pts
                  </button>
                </form>

                {/* 1-Tap Loyalty Reward Redemption Catalog */}
                <div className="crm-drawer-section" data-testid="crm-loyalty-rewards-catalog">
                  <div className="crm-inline-between" style={{ marginBottom: 8 }}>
                    <div className="crm-sub-label" style={{ margin: 0 }}>
                      <Gift size={13} strokeWidth={2.2} style={{ display: 'inline', marginRight: 5, verticalAlign: '-2px', color: 'var(--gold)' }} aria-hidden="true" />
                      1-Tap Loyalty Perks Redemption
                    </div>
                    <span className="dark-sub tabular-nums" style={{ fontSize: 11.5 }}>
                      Score: <strong style={{ color: '#FDE68A' }}>{selectedInsight.engagementScore}/100</strong>
                    </span>
                  </div>
                  <div className="crm-reward-grid">
                    {LOYALTY_REWARDS_CATALOG.map((reward) => {
                      const canAfford = selectedInsight.loyaltyPoints >= reward.pointsCost;
                      return (
                        <button
                          key={reward.id}
                          type="button"
                          data-testid={`crm-redeem-${reward.id}`}
                          className={`crm-reward-card ${canAfford ? 'unlocked' : 'locked'}`}
                          onClick={() => handleRedeemReward(reward)}
                        >
                          <div className="crm-inline-between">
                            <strong>{reward.title}</strong>
                            <span className="crm-reward-cost tabular-nums">-{reward.pointsCost} pts</span>
                          </div>
                          <span className="dark-sub" style={{ fontSize: 11.5 }}>
                            {reward.description} · {canAfford ? 'Tap to Redeem' : `Need ${reward.pointsCost - selectedInsight.loyaltyPoints} more pts`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Top Dishes Ordered by This Guest */}
                {selectedInsight.topDishes.length > 0 && (
                  <div className="crm-drawer-section">
                    <div className="crm-sub-label">Guest Favourite Dishes</div>
                    <div className="crm-list-gap" style={{ gap: 6 }}>
                      {selectedInsight.topDishes.map((d) => (
                        <div key={d.name} className="crm-inline-between" style={{ fontSize: 13 }}>
                          <span>{d.name}</span>
                          <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                            {d.qty}× ordered
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1-Tap Personalized WhatsApp, POS Order, Repeat Order, Visit Check-in & Call Actions */}
                <div className="crm-drawer-section">
                  <div className="crm-sub-label">Quick Actions &amp; Outreach</div>
                  <div className="crm-outreach-grid">
                    {onQuickOrderForCustomer && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          const phone = selectedInsight.customer.phone;
                          setSelectedPhone(null);
                          onQuickOrderForCustomer(phone);
                        }}
                      >
                        <Receipt size={14} strokeWidth={2.2} aria-hidden="true" />
                        <span>New POS Order</span>
                      </button>
                    )}
                    {onQuickOrderForCustomer && selectedInsight.lastOrderLines.length > 0 && (
                      <button
                        type="button"
                        data-testid="crm-repeat-last-order-btn"
                        className="btn-ghost-dark"
                        style={{ borderColor: 'rgba(245, 166, 35, 0.45)', color: '#FDE68A' }}
                        onClick={() => {
                          const phone = selectedInsight.customer.phone;
                          const cartMap: Record<string, number> = {};
                          for (const l of selectedInsight.lastOrderLines) {
                            cartMap[l.itemId] = (cartMap[l.itemId] || 0) + l.qty;
                          }
                          setSelectedPhone(null);
                          onQuickOrderForCustomer(phone, cartMap);
                        }}
                      >
                        <RotateCcw size={14} strokeWidth={2.2} aria-hidden="true" />
                        <span>Repeat Last Order</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-ghost-dark"
                      onClick={() => {
                        recordCustomerVisit(selectedInsight.customer.phone);
                        showSakugaToast(
                          `${selectedInsight.customer.name} ka +1 visit & +5 pts log ho gaya!`,
                          'green',
                          'CHECK-IN!'
                        );
                      }}
                    >
                      <UserCheck size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>+1 Visit Check-in</span>
                    </button>
                    <a
                      href={buildWhatsAppMessageUrl(selectedInsight.customer, 'promo', activePromo, activeBrand)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-green"
                    >
                      <MessageCircle size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>WhatsApp Promo</span>
                      <ExternalLink size={12} strokeWidth={2.2} aria-hidden="true" />
                    </a>
                    <a
                      href={buildWhatsAppMessageUrl(selectedInsight.customer, 'birthday', activePromo, activeBrand)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-dark"
                    >
                      <Cake size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>Birthday Wish</span>
                    </a>
                    <a
                      href={buildWhatsAppMessageUrl(selectedInsight.customer, 'winback', activePromo, activeBrand)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-dark"
                    >
                      <span>Comeback Offer</span>
                      <ExternalLink size={12} strokeWidth={2.2} aria-hidden="true" />
                    </a>
                    <a href={`tel:+91${selectedInsight.customer.phone}`} className="btn-ghost-dark">
                      <Phone size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>Call Guest</span>
                    </a>
                    <button
                      type="button"
                      className="btn-ghost-dark"
                      onClick={() => {
                        try {
                          void navigator.clipboard.writeText(selectedInsight.customer.phone);
                        } catch {
                          // Ignore
                        }
                        showSakugaToast(`${selectedInsight.customer.name} ka number copy ho gaya!`, 'gold', 'COPIED!');
                      }}
                    >
                      <Copy size={13} strokeWidth={2.2} aria-hidden="true" />
                      <span>Copy Phone</span>
                    </button>
                  </div>
                </div>

                {/* Tags Editor */}
                <div className="crm-drawer-section">
                  <div className="crm-sub-label">Guest Tags</div>
                  <div className="crm-tag-toggle-row">
                    {Array.from(new Set([...PRESET_CRM_TAGS, ...selectedInsight.tags])).map((tag) => {
                      const active = selectedInsight.tags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          className={`crm-tag-toggle dish-inline-label ${active ? 'on' : ''}`}
                          onClick={() => toggleTagForSelected(tag)}
                        >
                          {active ? (
                            <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                          ) : (
                            <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
                          )}
                          <span>{tag}</span>
                        </button>
                      );
                    })}
                  </div>
                  <form onSubmit={handleAddCustomTag} className="crm-inline-form">
                    <input
                      type="text"
                      className="d-input"
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      placeholder="Custom tag jodo (e.g. Extra Spicy)"
                      aria-label="Custom tag"
                    />
                    <button type="submit" className="btn-ghost-dark">
                      Add Tag
                    </button>
                  </form>
                </div>

                {/* Profile Name, Birthday & Staff Notes */}
                <form onSubmit={handleSaveDrawerProfile} className="crm-drawer-section">
                  <div className="crm-sub-label">Profile Details, Notes &amp; Birthday</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <label htmlFor="crm-edit-name" className="d-label">
                        Guest Name
                      </label>
                      <input
                        id="crm-edit-name"
                        type="text"
                        className="d-input"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="crm-edit-bday" className="d-label">
                        Birthday (optional)
                      </label>
                      <input
                        id="crm-edit-bday"
                        type="date"
                        className="d-input"
                        value={editBirthday}
                        onChange={(e) => setEditBirthday(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="crm-edit-notes" className="d-label">
                        Staff Notes (taste preferences, allergies, table choice)
                      </label>
                      <textarea
                        id="crm-edit-notes"
                        rows={3}
                        className="d-textarea"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="e.g. Extra hari chutney, kam cheeni chai..."
                      />
                    </div>
                    <button type="submit" className="btn btn-sm">
                      <Save size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Save Profile</span>
                    </button>
                  </div>
                </form>

                {/* Complete Order History */}
                <div className="crm-drawer-section">
                  <div className="crm-sub-label">
                    Order History ({selectedInsight.orders.length})
                  </div>
                  {selectedInsight.orders.length === 0 ? (
                    <p className="dark-sub">
                      Is number se abhi koi order link nahi hua hai. Agli baar order karte hi yahan dikhega.
                    </p>
                  ) : (
                    <div className="crm-list-gap">
                      {selectedInsight.orders.slice(0, 12).map((ord) => (
                        <div key={ord.id} className="crm-history-row">
                          <div className="crm-inline-between">
                            <strong className="tabular-nums">
                              #{shortId(ord.id)}
                              {ord.table !== null ? ` · Table ${ord.table}` : ' · Delivery'}
                            </strong>
                            <strong className="tabular-nums" style={{ color: 'var(--gold)' }}>
                              {fmt(orderTotal(ord, state.menu))}
                            </strong>
                          </div>
                          <div className="dark-sub" style={{ marginTop: 3 }}>
                            {ord.lines
                              .map((l) => `${l.qty}× ${byId(l.itemId, state.menu).name}`)
                              .join(', ')}
                          </div>
                          <div className="dark-sub tabular-nums" style={{ fontSize: 11.5, marginTop: 4 }}>
                            {formatRelativeVisit(ord.createdAt, now)}
                            {' · '}
                            {ord.paid ? `Paid (${ord.method || 'Cash'})` : ord.status}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Danger action */}
                <div className="crm-drawer-foot">
                  <button
                    type="button"
                    className="btn-ghost-dark"
                    style={{ color: '#FCA5A5' }}
                    onClick={() => {
                      const targetPhone = selectedInsight.customer.phone;
                      const targetName = selectedInsight.customer.name;
                      onRequestConfirm({
                        title: `"${targetName}" ko CRM se hatayein?`,
                        message:
                          'Customer profile, tags aur notes delete ho jayenge (purane order records safe rahenge).',
                        confirmLabel: 'Delete Customer',
                        onConfirm: () => {
                          deleteCustomerRecord(targetPhone);
                          setSelectedPhone(null);
                          showSakugaToast(`${targetName} CRM se delete ho gaya.`, 'gold', 'DELETED');
                        },
                      });
                    }}
                  >
                    <Trash2 size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Delete Customer Record</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ WHATSAPP CAMPAIGN STUDIO MODAL ============ */}
      <AnimatePresence>
        {showCampaignModal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCampaignModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="WhatsApp Campaign Studio"
              className="crm-modal-card crm-campaign-modal"
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="crm-inline-between" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="icon-heading" style={{ fontSize: 20 }}>
                    <Megaphone size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                    <span>WhatsApp Campaign Studio</span>
                  </h2>
                  <p className="dark-sub">
                    Personalized variable templates + 1-tap send queue ({campaignRecipients.length} recipients)
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  aria-label="Campaign modal band karo"
                  onClick={() => setShowCampaignModal(false)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              <div className="crm-stack" style={{ gap: 12 }}>
                {/* Audience Selector */}
                <div>
                  <span className="d-label">Target Audience</span>
                  <div className="crm-seg-group" role="tablist" aria-label="Campaign audience">
                    {(
                      [
                        ...(selectedPhones.size > 0
                          ? [{ id: 'selected' as const, label: `Selected (${selectedPhones.size})` }]
                          : []),
                        { id: 'filtered' as const, label: `Current View (${filtered.length})` },
                        { id: 'vip' as const, label: `VIP (${summary.vipCount})` },
                        { id: 'dormant' as const, label: `Follow-up (${summary.dormantCount})` },
                        { id: 'birthdays' as const, label: `Birthdays (${summary.upcomingBirthdayCount})` },
                      ]
                    ).map((aud) => (
                      <button
                        key={aud.id}
                        type="button"
                        role="tab"
                        aria-selected={campaignScope === aud.id}
                        className={`crm-seg-btn ${campaignScope === aud.id ? 'on' : ''}`}
                        onClick={() => setCampaignScope(aud.id)}
                      >
                        {aud.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preset Templates */}
                <div>
                  <span className="d-label">Message Template</span>
                  <div className="crm-tag-toggle-row" style={{ marginBottom: 8 }}>
                    {(Object.keys(CAMPAIGN_TEMPLATES) as OutreachTemplateKind[]).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        className={`crm-tag-toggle ${campaignTemplateKind === kind ? 'on' : ''}`}
                        onClick={() => {
                          setCampaignTemplateKind(kind);
                          setCampaignMessage(CAMPAIGN_TEMPLATES[kind].body);
                        }}
                      >
                        {CAMPAIGN_TEMPLATES[kind].label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    className="d-textarea"
                    value={campaignMessage}
                    onChange={(e) => setCampaignMessage(e.target.value)}
                    aria-label="Campaign WhatsApp message text"
                  />
                  <div className="crm-quick-filter-row" style={{ marginTop: 6, paddingTop: 0, borderTop: 'none' }}>
                    <span className="dark-sub" style={{ fontSize: 11.5 }}>Insert token:</span>
                    {['{name}', '{points}', '{dish}', '{offer}'].map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        className="crm-lens-btn"
                        onClick={() => setCampaignMessage((m) => `${m}${m.endsWith(' ') ? '' : ' '}${tok}`)}
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Message Preview */}
                {previewTarget && (
                  <div className="crm-preview-bubble">
                    <div className="crm-sub-label" style={{ marginBottom: 4 }}>
                      Live Preview for {previewTarget.customer.name}
                    </div>
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#E2E8F0' }}>
                      {renderWhatsAppTemplate(campaignMessage, previewTarget, activePromo, activeBrand)}
                    </p>
                  </div>
                )}

                {/* 1-Tap Recipient Send Queue */}
                <div>
                  <div className="crm-inline-between" style={{ marginBottom: 6 }}>
                    <span className="d-label" style={{ margin: 0 }}>
                      Send Queue ({campaignSentPhones.size}/{campaignRecipients.length} sent)
                    </span>
                  </div>
                  {campaignRecipients.length === 0 ? (
                    <p className="dark-sub">Is audience segment mein abhi koi guest nahi hai.</p>
                  ) : (
                    <div className="crm-campaign-queue">
                      {campaignRecipients.map((item) => {
                        const rendered = renderWhatsAppTemplate(campaignMessage, item, activePromo, activeBrand);
                        const sent = campaignSentPhones.has(item.customer.phone);
                        return (
                          <div key={item.customer.phone} className="crm-order-row">
                            <div style={{ minWidth: 0 }}>
                              <div className="crm-inline-meta">
                                <strong>{item.customer.name}</strong>
                                <span className={`crm-tier-txt tier-${item.tier}`}>{item.tierLabel}</span>
                              </div>
                              <div className="dark-sub tabular-nums" style={{ fontSize: 12 }}>
                                +91 {item.customer.phone} · {item.loyaltyPoints} pts
                              </div>
                            </div>
                            <a
                              href={buildCustomWhatsAppUrl(item.customer.phone, rendered)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`btn btn-sm btn-xs ${sent ? 'btn-ghost-dark' : 'btn-green'}`}
                              onClick={() =>
                                setCampaignSentPhones((prev) => new Set(prev).add(item.customer.phone))
                              }
                            >
                              {sent ? (
                                <>
                                  <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                                  <span>Sent</span>
                                </>
                              ) : (
                                <>
                                  <Send size={12} strokeWidth={2.2} aria-hidden="true" />
                                  <span>Send</span>
                                </>
                              )}
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ ADD CUSTOMER MODAL ============ */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Naya customer add karo"
              className="crm-modal-card"
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="crm-inline-between" style={{ marginBottom: 14 }}>
                <h2 className="icon-heading" style={{ fontSize: 21 }}>
                  <UserPlus size={19} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                  <span>Naya Customer Add Karo</span>
                </h2>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  aria-label="Modal band karo"
                  onClick={() => setShowAddModal(false)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleAddCustomerSubmit} className="crm-stack" style={{ gap: 12 }}>
                <div className="form-grid-2">
                  <div>
                    <label htmlFor="add-cust-name" className="d-label">
                      Guest Name *
                    </label>
                    <input
                      id="add-cust-name"
                      type="text"
                      className="d-input"
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      placeholder="e.g. Meera Nair"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label htmlFor="add-cust-phone" className="d-label">
                      Mobile Number (10 digits) *
                    </label>
                    <input
                      id="add-cust-phone"
                      type="tel"
                      inputMode="numeric"
                      className="d-input"
                      value={addPhone}
                      onChange={(e) => setAddPhone(e.target.value)}
                      placeholder="9876543210"
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div>
                    <label htmlFor="add-cust-pts" className="d-label">
                      Welcome Loyalty Points
                    </label>
                    <input
                      id="add-cust-pts"
                      type="number"
                      min={0}
                      className="d-input"
                      value={addPoints}
                      onChange={(e) => setAddPoints(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="add-cust-bday" className="d-label">
                      Birthday (optional)
                    </label>
                    <input
                      id="add-cust-bday"
                      type="date"
                      className="d-input"
                      value={addBirthday}
                      onChange={(e) => setAddBirthday(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <span className="d-label">Tags</span>
                  <div className="crm-tag-toggle-row">
                    {PRESET_CRM_TAGS.slice(0, 6).map((tag) => {
                      const active = addTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          className={`crm-tag-toggle dish-inline-label ${active ? 'on' : ''}`}
                          onClick={() =>
                            setAddTags((prev) =>
                              prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                            )
                          }
                        >
                          {active ? (
                            <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                          ) : (
                            <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
                          )}
                          <span>{tag}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="add-cust-notes" className="d-label">
                    Preferences / Notes
                  </label>
                  <textarea
                    id="add-cust-notes"
                    rows={2}
                    className="d-textarea"
                    value={addNotes}
                    onChange={(e) => setAddNotes(e.target.value)}
                    placeholder="e.g. Spicy momos lover, prefers Table 4"
                  />
                </div>

                {addErr && (
                  <div role="alert" className="admin-error">
                    {addErr}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-ghost-dark"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn">
                    <Save size={15} strokeWidth={2.2} aria-hidden="true" />
                    <span>Save Customer</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ BULK IMPORT GUESTS MODAL ============ */}
      <AnimatePresence>
        {showImportModal && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowImportModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Bulk import guests"
              className="crm-modal-card"
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="crm-inline-between" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="icon-heading" style={{ fontSize: 21 }}>
                    <Upload size={19} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                    <span>Bulk Import Guests (Paste / CSV)</span>
                  </h2>
                  <p className="dark-sub">
                    Har line mein <code>Name, 10-digit Phone, LoyaltyPts (optional), Tag (optional)</code> daalo
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  aria-label="Import modal band karo"
                  onClick={() => setShowImportModal(false)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleBulkImportSubmit} className="crm-stack" style={{ gap: 12 }}>
                <div>
                  <div className="crm-inline-between" style={{ marginBottom: 6 }}>
                    <label htmlFor="crm-bulk-import-textarea" className="d-label" style={{ margin: 0 }}>
                      Guest List (CSV ya WhatsApp Contacts Paste)
                    </label>
                    <button
                      type="button"
                      className="crm-lens-btn"
                      onClick={() => {
                        setBulkImportText(
                          'Aditi Verma, 9876501234, 60, VIP\nRohan Kapoor, 9812345670, 35, Chai Regular\nSimran Kaur, 9898981234, 80, Momo Lover'
                        );
                        setBulkImportErr('');
                      }}
                    >
                      Load Sample Guests
                    </button>
                  </div>
                  <textarea
                    id="crm-bulk-import-textarea"
                    data-testid="crm-bulk-import-textarea"
                    rows={5}
                    className="d-textarea"
                    value={bulkImportText}
                    onChange={(e) => {
                      setBulkImportText(e.target.value);
                      setBulkImportErr('');
                    }}
                    placeholder={'Aditi Verma, 9876501234, 60, VIP\nRohan Kapoor, 9812345670, 35, Chai Regular'}
                  />
                </div>

                {parsedBulkPreview.validRows.length > 0 && (
                  <div className="crm-preview-bubble">
                    <div className="crm-sub-label" style={{ marginBottom: 6 }}>
                      Ready to Import ({parsedBulkPreview.validRows.length} valid guests detected)
                    </div>
                    <div className="crm-list-gap" style={{ gap: 4 }}>
                      {parsedBulkPreview.validRows.slice(0, 5).map((g) => (
                        <div key={g.phone} className="crm-inline-between" style={{ fontSize: 12.5 }}>
                          <span>
                            <strong>{g.name}</strong> · +91 {g.phone}
                            {g.tags && g.tags.length > 0 ? ` · ${g.tags.join(', ')}` : ''}
                          </span>
                          <span className="tabular-nums" style={{ color: '#5BE39A' }}>
                            +{g.loyaltyPoints ?? 25} pts
                          </span>
                        </div>
                      ))}
                      {parsedBulkPreview.validRows.length > 5 && (
                        <span className="dark-sub" style={{ fontSize: 11.5 }}>
                          +{parsedBulkPreview.validRows.length - 5} more guests…
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {bulkImportErr && (
                  <div role="alert" className="admin-error">
                    {bulkImportErr}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-ghost-dark"
                    onClick={() => setShowImportModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-testid="crm-bulk-import-submit"
                    className="btn"
                  >
                    <Upload size={15} strokeWidth={2.2} aria-hidden="true" />
                    <span>
                      Import{' '}
                      {parsedBulkPreview.validRows.length > 0
                        ? `${parsedBulkPreview.validRows.length} Guests`
                        : 'Guests'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

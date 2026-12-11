import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Armchair,
  ArrowRight,
  BarChart3,
  Clock,
  Gift,
  Home,
  Package,
  Plus,
  QrCode,
  Receipt,
  Search,
  Settings,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { fmt, orderTotal, shortId, type State } from '../data';
import { buildCustomerInsights } from '../crm';

export type AdminNavTab =
  | 'overview'
  | 'orders'
  | 'order-history'
  | 'customers'
  | 'analytics'
  | 'promos'
  | 'menu'
  | 'tables'
  | 'stock'
  | 'qr'
  | 'settings';

interface CrmCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  state: State;
  now: number;
  onNavigateTab: (tab: AdminNavTab) => void;
  onOpenCustomer: (phone: string) => void;
  onOpenOrderSearch: (query: string) => void;
  onOpenAddCustomer: () => void;
  onOpenQuickOrder: () => void;
  onOpenAddMenu: () => void;
}

interface PaletteEntry {
  id: string;
  group: 'Quick Actions' | 'Customers' | 'Orders' | 'Menu';
  title: string;
  subtitle: string;
  rightText?: string;
  icon: typeof Search;
  onSelect: () => void;
}

export default function CrmCommandPalette({
  open,
  onClose,
  state,
  now,
  onNavigateTab,
  onOpenCustomer,
  onOpenOrderSearch,
  onOpenAddCustomer,
  onOpenQuickOrder,
  onOpenAddMenu,
}: CrmCommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const insights = useMemo(
    () => (open ? buildCustomerInsights(state.customers || [], state.orders, state.menu, now) : []),
    [open, state.customers, state.orders, state.menu, now]
  );

  const entries = useMemo<PaletteEntry[]>(() => {
    if (!open) return [];
    const q = query.trim().toLowerCase();
    const out: PaletteEntry[] = [];

    const actions: PaletteEntry[] = [
      {
        id: 'act-quick-order',
        group: 'Quick Actions',
        title: 'Naya Quick Order (POS)',
        subtitle: 'Walk-in, Table ya Delivery order seedha CRM se place karo',
        icon: Plus,
        onSelect: () => {
          onOpenQuickOrder();
          onClose();
        },
      },
      {
        id: 'act-add-cust',
        group: 'Quick Actions',
        title: 'Naya Customer Add Karo',
        subtitle: 'Guest profile, tags aur loyalty points register karo',
        icon: UserPlus,
        onSelect: () => {
          onOpenAddCustomer();
          onClose();
        },
      },
      {
        id: 'act-add-dish',
        group: 'Quick Actions',
        title: 'Naya Menu Dish Add Karo',
        subtitle: 'Menu editor kholo aur naya item save karo',
        icon: UtensilsCrossed,
        onSelect: () => {
          onOpenAddMenu();
          onClose();
        },
      },
      {
        id: 'nav-overview',
        group: 'Quick Actions',
        title: 'Go to Overview',
        subtitle: 'Executive KPIs, live queue aur urgent action center',
        icon: Home,
        onSelect: () => {
          onNavigateTab('overview');
          onClose();
        },
      },
      {
        id: 'nav-analytics',
        group: 'Quick Actions',
        title: 'Go to Analytics & Reports',
        subtitle: 'Category revenue, table leaderboard aur retention funnel',
        icon: BarChart3,
        onSelect: () => {
          onNavigateTab('analytics');
          onClose();
        },
      },
      {
        id: 'nav-orders',
        group: 'Quick Actions',
        title: 'Go to Orders & Payment Approvals',
        subtitle: 'Live KDS orders aur guest payment verification queue',
        icon: Receipt,
        onSelect: () => {
          onNavigateTab('orders');
          onClose();
        },
      },
      {
        id: 'nav-order-history',
        group: 'Quick Actions',
        title: 'Go to Order History',
        subtitle: 'Past orders table with total amount, timestamp, status & clickable details',
        icon: Clock,
        onSelect: () => {
          onNavigateTab('order-history');
          onClose();
        },
      },
      {
        id: 'nav-customers',
        group: 'Quick Actions',
        title: 'Go to Customer CRM & Campaigns',
        subtitle: 'Guest directory, bulk tags aur WhatsApp campaign studio',
        icon: Users,
        onSelect: () => {
          onNavigateTab('customers');
          onClose();
        },
      },
      {
        id: 'nav-promos',
        group: 'Quick Actions',
        title: 'Go to Promos & Offers',
        subtitle: 'Instagram / Google review discounts manage karo',
        icon: Gift,
        onSelect: () => {
          onNavigateTab('promos');
          onClose();
        },
      },
      {
        id: 'nav-tables',
        group: 'Quick Actions',
        title: 'Go to Tables & Floor Setup',
        subtitle: 'Tables add/remove aur waiter assignment',
        icon: Armchair,
        onSelect: () => {
          onNavigateTab('tables');
          onClose();
        },
      },
      {
        id: 'nav-stock',
        group: 'Quick Actions',
        title: 'Go to Kitchen Stock',
        subtitle: 'Inventory restock aur low-stock alerts',
        icon: Package,
        onSelect: () => {
          onNavigateTab('stock');
          onClose();
        },
      },
      {
        id: 'nav-qr',
        group: 'Quick Actions',
        title: 'Go to QR Standees',
        subtitle: 'Table QR codes print ya download karo',
        icon: QrCode,
        onSelect: () => {
          onNavigateTab('qr');
          onClose();
        },
      },
      {
        id: 'nav-settings',
        group: 'Quick Actions',
        title: 'Go to Settings',
        subtitle: 'WiFi, audio chimes, Supabase cloud sync aur password',
        icon: Settings,
        onSelect: () => {
          onNavigateTab('settings');
          onClose();
        },
      },
    ];

    for (const a of actions) {
      if (!q || a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)) {
        out.push(a);
      }
    }

    // Customers match
    const matchedCustomers = insights
      .filter((i) => {
        if (!q) return true;
        return (
          i.customer.name.toLowerCase().includes(q) ||
          i.customer.phone.includes(q) ||
          (i.favoriteDish || '').toLowerCase().includes(q) ||
          i.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, q ? 6 : 3);

    for (const item of matchedCustomers) {
      out.push({
        id: `cust-${item.customer.phone}`,
        group: 'Customers',
        title: item.customer.name,
        subtitle: `+91 ${item.customer.phone} · ${item.tierLabel} · ${item.customer.visits} visits`,
        rightText: fmt(item.totalSpent),
        icon: Users,
        onSelect: () => {
          onOpenCustomer(item.customer.phone);
          onClose();
        },
      });
    }

    // Orders match
    const matchedOrders = [...state.orders]
      .sort((a, b) => b.createdAt - a.createdAt)
      .filter((o) => {
        if (!q) return !o.paid;
        const idStr = String(shortId(o.id));
        const tblStr = o.table !== null ? `table ${o.table} t${o.table}` : 'whatsapp delivery';
        const custStr = `${o.customer || ''} ${o.customerPhone || ''}`.toLowerCase();
        return idStr.includes(q) || tblStr.includes(q) || custStr.includes(q);
      })
      .slice(0, q ? 5 : 3);

    for (const o of matchedOrders) {
      const sid = shortId(o.id);
      out.push({
        id: `ord-${o.id}`,
        group: 'Orders',
        title:
          o.channel === 'whatsapp'
            ? `Order #${sid} · WhatsApp (${o.customer || 'Delivery'})`
            : `Order #${sid} · Table ${o.table}${o.customer ? ` (${o.customer})` : ''}`,
        subtitle: `${o.status.toUpperCase()} · ${o.paid ? 'PAID' : 'UNPAID'} · ${o.lines.length} items`,
        rightText: fmt(orderTotal(o, state.menu)),
        icon: Receipt,
        onSelect: () => {
          onOpenOrderSearch(String(sid));
          onClose();
        },
      });
    }

    // Menu match when searching
    if (q) {
      const matchedMenu = state.menu
        .filter((m) => m.name.toLowerCase().includes(q) || m.cat.toLowerCase().includes(q))
        .slice(0, 4);
      for (const m of matchedMenu) {
        out.push({
          id: `menu-${m.id}`,
          group: 'Menu',
          title: m.name,
          subtitle: `${m.cat} · ${m.section}${m.available ? '' : ' · Hidden'}`,
          rightText: fmt(m.price),
          icon: UtensilsCrossed,
          onSelect: () => {
            onNavigateTab('menu');
            onClose();
          },
        });
      }
    }

    return out.slice(0, 14);
  }, [
    open,
    query,
    insights,
    state.orders,
    state.menu,
    onClose,
    onNavigateTab,
    onOpenCustomer,
    onOpenOrderSearch,
    onOpenAddCustomer,
    onOpenQuickOrder,
    onOpenAddMenu,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (entries.length > 0 ? (i + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (entries.length > 0 ? (i - 1 + entries.length) % entries.length : 0));
      } else if (e.key === 'Enter' && entries[activeIdx]) {
        e.preventDefault();
        entries[activeIdx].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, entries, activeIdx, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="crm-cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="CRM Command Palette"
            className="crm-cmd-modal"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="crm-cmd-input-row">
              <Search size={17} strokeWidth={2.2} style={{ color: 'var(--gold)', flexShrink: 0 }} aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                className="crm-cmd-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Customer naam, phone, #order, dish ya action search karo…"
                aria-label="Search CRM commands, customers, orders and menu"
              />
              <button
                type="button"
                className="crm-cmd-close"
                aria-label="Close command palette"
                onClick={onClose}
              >
                <X size={15} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>

            <div className="crm-cmd-list" role="listbox" aria-label="Search results">
              {entries.length === 0 ? (
                <div className="crm-cmd-empty">
                  Is search ke liye koi customer, order ya action nahi mila.
                </div>
              ) : (
                entries.map((entry, idx) => {
                  const Icon = entry.icon;
                  const showGroup = idx === 0 || entries[idx - 1].group !== entry.group;
                  const isSelected = idx === activeIdx;
                  return (
                    <div key={entry.id}>
                      {showGroup && <div className="crm-cmd-group">{entry.group}</div>}
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`crm-cmd-item ${isSelected ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={entry.onSelect}
                      >
                        <span className="crm-cmd-icon" aria-hidden="true">
                          <Icon size={15} strokeWidth={2.2} />
                        </span>
                        <span className="crm-cmd-text">
                          <span className="crm-cmd-title">{entry.title}</span>
                          <span className="crm-cmd-sub">{entry.subtitle}</span>
                        </span>
                        {entry.rightText ? (
                          <span className="crm-cmd-right tabular-nums">{entry.rightText}</span>
                        ) : (
                          <ArrowRight size={13} strokeWidth={2.2} className="crm-cmd-arrow" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="crm-cmd-foot">
              <span>Navigate: ↑ ↓</span>
              <span>·</span>
              <span>Select: Enter</span>
              <span>·</span>
              <span>Close: Esc</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

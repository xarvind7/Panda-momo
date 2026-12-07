import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Receipt, Search, Send, X } from 'lucide-react';
import { fmt, type Line, type State } from '../data';
import { placeOrder, registerGuest } from '../store';
import { DishThumb } from '../ui';
import { showSakugaToast } from '../sakuga';

interface CrmQuickOrderModalProps {
  open: boolean;
  onClose: () => void;
  state: State;
  preselectedPhone?: string | null;
  preselectedTable?: number | null;
  initialCart?: Record<string, number> | null;
}

export default function CrmQuickOrderModal({
  open,
  onClose,
  state,
  preselectedPhone,
  preselectedTable,
  initialCart,
}: CrmQuickOrderModalProps) {
  const sortedTables = useMemo(
    () => [...state.tables].sort((a, b) => a.num - b.num),
    [state.tables]
  );

  const matchedPreselected = useMemo(
    () =>
      preselectedPhone
        ? (state.customers || []).find((c) => c.phone === preselectedPhone) || null
        : null,
    [state.customers, preselectedPhone]
  );

  const [channel, setChannel] = useState<'dine' | 'whatsapp'>('dine');
  const [tableNum, setTableNum] = useState<number>(
    () => preselectedTable || matchedPreselected?.table || sortedTables[0]?.num || 1
  );
  const [customerName, setCustomerName] = useState<string>(matchedPreselected?.name || '');
  const [customerPhone, setCustomerPhone] = useState<string>(matchedPreselected?.phone || '');
  const [menuSearch, setMenuSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>(() =>
    initialCart && Object.keys(initialCart).length > 0 ? { ...initialCart } : {}
  );
  const [err, setErr] = useState('');

  const availableMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return state.menu
      .filter((m) => m.available)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.cat.toLowerCase().includes(q));
  }, [state.menu, menuSearch]);

  const cartLines = useMemo<Line[]>(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => ({ itemId, qty, size: 'full' }));
  }, [cart]);

  const cartTotal = useMemo(() => {
    return cartLines.reduce((sum, l) => {
      const item = state.menu.find((m) => m.id === l.itemId);
      return sum + (item ? item.price * l.qty : 0);
    }, 0);
  }, [cartLines, state.menu]);

  const itemCount = useMemo(
    () => cartLines.reduce((sum, l) => sum + l.qty, 0),
    [cartLines]
  );

  function bumpQty(id: string, delta: number) {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  }

  function handlePickExistingCustomer(phone: string) {
    const c = (state.customers || []).find((x) => x.phone === phone);
    if (!c) return;
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cartLines.length === 0) {
      setErr('Kam se kam 1 dish select karo.');
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    const cleanName = customerName.trim();
    if (cleanPhone && cleanPhone.length === 10 && cleanName) {
      registerGuest(cleanName, cleanPhone, channel === 'dine' ? tableNum : null, true);
    }

    const order = placeOrder(
      channel === 'dine' ? tableNum : null,
      cartLines,
      channel === 'whatsapp' ? 'whatsapp' : 'waiter',
      channel,
      cleanName || undefined,
      cleanPhone.length === 10 ? cleanPhone : undefined
    );

    if (!order) {
      setErr('Order place nahi ho paya.');
      return;
    }

    showSakugaToast(
      channel === 'dine'
        ? `Table ${tableNum} ka POS order (${fmt(cartTotal)}) kitchen bhej diya gaya!`
        : `WhatsApp/Delivery order (${fmt(cartTotal)}) create ho gaya!`,
      'green',
      'ORDER SENT!'
    );
    setCart({});
    setMenuSearch('');
    setErr('');
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick POS Order"
            className="crm-modal-card crm-pos-modal"
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="crm-inline-between" style={{ marginBottom: 12 }}>
              <div>
                <h2 className="icon-heading" style={{ fontSize: 20 }}>
                  <Receipt size={18} strokeWidth={2.2} style={{ color: 'var(--gold)' }} aria-hidden="true" />
                  <span>Quick POS Order</span>
                </h2>
                <p className="dark-sub">Direct CRM se order place karo — Kitchen &amp; Table auto-sync</p>
              </div>
              <button
                type="button"
                className="btn-ghost-dark"
                aria-label="Modal band karo"
                onClick={onClose}
              >
                <X size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="crm-stack" style={{ gap: 12 }}>
              {/* Channel + Table Row */}
              <div className="form-grid-2">
                <div>
                  <span className="d-label">Order Type</span>
                  <div className="crm-seg-group" style={{ width: '100%' }}>
                    <button
                      type="button"
                      className={`crm-seg-btn ${channel === 'dine' ? 'on' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setChannel('dine')}
                    >
                      Dine-in Table
                    </button>
                    <button
                      type="button"
                      className={`crm-seg-btn ${channel === 'whatsapp' ? 'on' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setChannel('whatsapp')}
                    >
                      Delivery / Phone
                    </button>
                  </div>
                </div>

                {channel === 'dine' ? (
                  <div>
                    <label htmlFor="pos-table-sel" className="d-label">
                      Table Select Karo
                    </label>
                    <select
                      id="pos-table-sel"
                      className="d-select"
                      value={tableNum}
                      onChange={(e) => setTableNum(Number(e.target.value))}
                    >
                      {sortedTables.map((t) => (
                        <option key={t.num} value={t.num}>
                          Table {t.num} · Waiter: {t.waiter}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="pos-cust-pick" className="d-label">
                      Existing Guest (optional)
                    </label>
                    <select
                      id="pos-cust-pick"
                      className="d-select"
                      value=""
                      onChange={(e) => handlePickExistingCustomer(e.target.value)}
                    >
                      <option value="">CRM Guest chuno…</option>
                      {(state.customers || []).map((c) => (
                        <option key={c.phone} value={c.phone}>
                          {c.name} (+91 {c.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Guest Info */}
              <div className="form-grid-2">
                <div>
                  <label htmlFor="pos-cust-name" className="d-label">
                    Customer Name (optional)
                  </label>
                  <input
                    id="pos-cust-name"
                    type="text"
                    className="d-input"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                  />
                </div>
                <div>
                  <label htmlFor="pos-cust-phone" className="d-label">
                    Mobile Number (CRM link)
                  </label>
                  <input
                    id="pos-cust-phone"
                    type="tel"
                    inputMode="numeric"
                    className="d-input"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit number"
                  />
                </div>
              </div>

              {/* Menu Item Picker */}
              <div>
                <div className="d-search-wrap" style={{ marginBottom: 8 }}>
                  <Search size={14} strokeWidth={2.2} className="d-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="d-input"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Dish search karke add karo…"
                    aria-label="POS menu search"
                  />
                </div>

                <div className="crm-pos-menu-list">
                  {availableMenu.map((item) => {
                    const qty = cart[item.id] || 0;
                    return (
                      <div key={item.id} className={`crm-pos-row ${qty > 0 ? 'picked' : ''}`}>
                        <div className="dish-inline-label" style={{ minWidth: 0, gap: 9 }}>
                          <DishThumb img={item.img} emoji={item.emoji} alt={item.name} size={32} decorative />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.name}
                            </div>
                            <div className="dark-sub tabular-nums" style={{ fontSize: 12 }}>
                              {item.cat} · <strong style={{ color: 'var(--gold)' }}>{fmt(item.price)}</strong>
                            </div>
                          </div>
                        </div>
                        <div className="crm-pos-stepper">
                          {qty > 0 && (
                            <>
                              <button
                                type="button"
                                className="crm-pts-btn"
                                aria-label={`Remove 1 ${item.name}`}
                                onClick={() => bumpQty(item.id, -1)}
                              >
                                <Minus size={12} strokeWidth={2.5} aria-hidden="true" />
                              </button>
                              <strong className="tabular-nums" style={{ minWidth: 20, textAlign: 'center', fontSize: 13 }}>
                                {qty}
                              </strong>
                            </>
                          )}
                          <button
                            type="button"
                            className="crm-pts-btn add"
                            aria-label={`Add 1 ${item.name}`}
                            onClick={() => bumpQty(item.id, 1)}
                          >
                            <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {err && (
                <div role="alert" className="admin-error">
                  {err}
                </div>
              )}

              <div className="crm-inline-between" style={{ paddingTop: 10, borderTop: '1px solid var(--d-border)', flexWrap: 'wrap', gap: 10 }}>
                <div className="tabular-nums">
                  <span className="dark-sub">{itemCount} {itemCount === 1 ? 'item' : 'items'} · Total </span>
                  <strong style={{ color: 'var(--gold)', fontSize: 18 }}>{fmt(cartTotal)}</strong>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-ghost-dark" onClick={onClose}>
                    Cancel
                  </button>
                  <button type="submit" className="btn" disabled={itemCount === 0}>
                    <Send size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Send to Kitchen</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

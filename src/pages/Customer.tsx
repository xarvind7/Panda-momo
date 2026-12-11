import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Armchair,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Droplets,
  ExternalLink,
  Film,
  Flame,
  Gift,
  Heart,
  Instagram,
  Layers,
  LayoutGrid,
  Leaf,
  List,
  Lock,
  Minus,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  User,
  UserCheck,
  UtensilsCrossed,
  Volume2,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  GUEST_CHECKIN_HINDI_PROMPT,
  scheduleAutoHindiPrompt,
  speakHindi,
} from '../voicePrompts';
import {
  BRAND,
  byId,
  canShowDeal,
  catsOf,
  computeBillSplit,
  computeMenuDealProgress,
  computePromoDiscount,
  computeVerifiedPromoDiscount,
  customTagsForDish,
  DEAL_ITEM,
  DEAL_PRICE,
  dishCaloriesEst,
  dishPairingItem,
  estimateEta,
  filterAndSortMenu,
  findGuestOrdersByPhone,
  fmt,
  fmtMMSS,
  formatLineTitle,
  formatPromoBadge,
  getOrderProgressInfo,
  isBestsellerDish,
  linePrice,
  lookupReturningGuestByPhone,
  normalizePhone,
  orderFillPct,
  orderTotal,
  PAYMENT_METHODS,
  promoActionHref,
  promoTargetShortLabel,
  resolveComboCards,
  shortId,
  tableNumsOf,
  tableStatus,
  waiterOf,
  type Line,
  type MenuFilterMode,
  type MenuItem,
  type MenuSortMode,
  type Order,
  type PromoOffer,
  type PromoPlatform,
  type ResolvedMenuCombo,
  type Status,
} from '../data';
import {
  addReview,
  callWaiter,
  placeOrder,
  playChime,
  registerGuest,
  submitPaymentRequest,
  useNow,
  useStore,
} from '../store';
import {
  ChaiGlass,
  DeveloperContactButton,
  DishThumb,
  Logo,
  SakugaRating,
  SPRING,
  ThemeAndSoundControls,
} from '../ui';
import { showSakugaToast } from '../sakuga';
import { playAnimeSfx } from '../themeAudio';
import ReceiptPrinter from '../ReceiptPrinter';
import TableQrSheet from '../components/TableQrSheet';
import GuestThankYouCard from '../components/GuestThankYouCard';
import DishHoldZoomOverlay, { useDishHoldZoom } from '../components/DishHoldZoomOverlay';

type GuestTab = 'menu' | 'order' | 'bill';

const GUEST_HERO_IMG = '/images/dishes/panda_momo_hero_feast_1795084063789.jpg';
const GUEST_MENU_BANNER_IMG = '/images/dishes/panda_momo_menu_banner_1795084064699.jpg';

const STEP_ORDER: Order['status'][] = ['new', 'cooking', 'ready', 'served'];

function PromoPlatformIcon({ platform, size = 14 }: { platform: PromoPlatform; size?: number }) {
  if (platform === 'instagram') return <Instagram size={size} strokeWidth={2.2} aria-hidden="true" />;
  if (platform === 'reel') return <Film size={size} strokeWidth={2.2} aria-hidden="true" />;
  if (platform === 'google') return <Star size={size} strokeWidth={2.2} aria-hidden="true" />;
  return <Gift size={size} strokeWidth={2.2} aria-hidden="true" />;
}

const PROMO_CTA: Record<PromoPlatform, string> = {
  instagram: 'Instagram kholo',
  reel: 'Reel / Story lagao',
  google: 'Google Review do',
  custom: 'Offer kholo',
};

function fmtClockTime(ts?: number): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

function spiceDots(spice: 0 | 1 | 2 | 3): string {
  if (spice === 0) return '';
  return '🌶️'.repeat(spice);
}

export default function Customer({ initialTable }: { initialTable: number | null }) {
  const state = useStore();
  const now = useNow(1000);

  const tableNums = useMemo(() => tableNumsOf(state), [state.tables]);

  const [table, setTable] = useState<number | null>(() => {
    const nums = tableNumsOf(state);
    if (initialTable && nums.includes(initialTable)) {
      try {
        window.sessionStorage.setItem('tbl', String(initialTable));
      } catch {
        // Ignore sessionStorage errors
      }
      return initialTable;
    }
    try {
      const saved = Number(window.sessionStorage.getItem('tbl'));
      if (nums.includes(saved)) return saved;
    } catch {
      // Ignore
    }
    return null;
  });

  useEffect(() => {
    if (initialTable && tableNums.includes(initialTable)) {
      setTable(initialTable);
      try {
        window.sessionStorage.setItem('tbl', String(initialTable));
      } catch {
        // Ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTable]);

  const [qrModalTable, setQrModalTable] = useState<number | null>(null);
  const { zoomedDish, getHoldBindProps, releaseHold } = useDishHoldZoom();

  useEffect(() => {
    if (table !== null && !tableNums.includes(table)) {
      setTable(null);
      try {
        window.sessionStorage.removeItem('tbl');
      } catch {
        // Ignore
      }
    }
  }, [table, tableNums]);

  const [guestProfile, setGuestProfile] = useState<{ name: string; phone: string } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem('guest_profile');
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string; phone?: string };
        if (parsed && typeof parsed.name === 'string' && typeof parsed.phone === 'string') {
          const norm = normalizePhone(parsed.phone);
          if (parsed.name.trim().length >= 2 && norm.length === 10) {
            return { name: parsed.name.trim(), phone: norm };
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [guestNameInput, setGuestNameInput] = useState('');
  const [guestPhoneInput, setGuestPhoneInput] = useState('');
  const [guestErr, setGuestErr] = useState('');

  const prevInitialTableRef = useRef<number | null>(initialTable);
  useEffect(() => {
    if (prevInitialTableRef.current !== initialTable) {
      prevInitialTableRef.current = initialTable;
      if (initialTable && tableNums.includes(initialTable)) {
        setTable(initialTable);
      }
    }
  }, [initialTable, tableNums]);

  const [prevTable, setPrevTable] = useState<number | null>(null);
  const [showOnlyFreeTables, setShowOnlyFreeTables] = useState<boolean>(false);
  const [tab, setTab] = useState<GuestTab>('menu');
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState<string>('ALL');
  const [tasteFilter, setTasteFilter] = useState<MenuFilterMode>('all');
  const [menuSort, setMenuSort] = useState<MenuSortMode>('popular');
  const [menuViewMode, setMenuViewMode] = useState<'grid' | 'list'>('grid');
  const [favIds, setFavIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return ['kulhad', 'samosa'];
    try {
      const raw = window.localStorage.getItem('panda-fav-dishes-v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // Ignore storage errors
    }
    return ['kulhad', 'samosa'];
  });
  const [cart, setCart] = useState<Line[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.sessionStorage.getItem('panda_guest_cart_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as Line[];
      }
    } catch {
      // Ignore
    }
    return [];
  });
  useEffect(() => {
    try {
      window.sessionStorage.setItem('panda_guest_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  const [cartOpen, setCartOpen] = useState(false);
  const [pastOrdersOpen, setPastOrdersOpen] = useState(false);
  const [showAllCombos, setShowAllCombos] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState<string>('');
  const [customQty, setCustomQty] = useState<number>(1);
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [bannerImgErr, setBannerImgErr] = useState(false);

  // Auto-speak exact Hindi voice prompt as soon as Guest Name & Mobile Number screen opens
  useEffect(() => {
    if (guestProfile) return;
    return scheduleAutoHindiPrompt(GUEST_CHECKIN_HINDI_PROMPT);
  }, [guestProfile]);

  const [placedOrderIds, setPlacedOrderIds] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.sessionStorage.getItem('panda_placed_orders_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'number');
      }
    } catch {
      // Ignore
    }
    return [];
  });
  useEffect(() => {
    try {
      window.sessionStorage.setItem('panda_placed_orders_v1', JSON.stringify(placedOrderIds));
    } catch {
      // Ignore
    }
  }, [placedOrderIds]);

  const [hasPaidInSession, setHasPaidInSession] = useState<boolean>(false);
  const [submittedPaymentReqId, setSubmittedPaymentReqId] = useState<string | null>(null);

  // Anime animation SFX for Guest tab transitions and drawers/modals
  const prevTabRef = useRef<GuestTab>(tab);
  useEffect(() => {
    if (prevTabRef.current !== tab) {
      prevTabRef.current = tab;
      playAnimeSfx('whoosh', { force: true });
    }
  }, [tab]);

  const prevCartOpenRef = useRef<boolean>(cartOpen);
  useEffect(() => {
    if (cartOpen !== prevCartOpenRef.current) {
      prevCartOpenRef.current = cartOpen;
      playAnimeSfx(cartOpen ? 'popOpen' : 'popClose', { force: true });
    }
  }, [cartOpen]);

  const prevHelpOpenRef = useRef<boolean>(helpOpen);
  useEffect(() => {
    if (helpOpen !== prevHelpOpenRef.current) {
      prevHelpOpenRef.current = helpOpen;
      playAnimeSfx(helpOpen ? 'popOpen' : 'popClose', { force: true });
    }
  }, [helpOpen]);

  const prevDetailRef = useRef<MenuItem | null>(detailItem);
  useEffect(() => {
    if (Boolean(detailItem) !== Boolean(prevDetailRef.current)) {
      prevDetailRef.current = detailItem;
      playAnimeSfx(detailItem ? 'popOpen' : 'popClose', { force: true });
    }
  }, [detailItem]);

  // Bill tab local controls
  const [splitParts, setSplitParts] = useState<number>(1);
  const [tipPct, setTipPct] = useState<number>(10);
  const [method, setMethod] = useState<string>('UPI');
  const [selectedPromoId, setSelectedPromoId] = useState<string | null>(null);
  const [completedPromoIds, setCompletedPromoIds] = useState<string[]>([]);
  const [verifyingPromoId, setVerifyingPromoId] = useState<string | null>(null);
  const [receiptEmail, setReceiptEmail] = useState('');
  const [receiptSentTo, setReceiptSentTo] = useState('');
  const [stars, setStars] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSentAt, setReviewSentAt] = useState<number | null>(null);

  const availMenu = useMemo(
    () => state.menu.filter((m) => m.available).sort((a, b) => a.pos - b.pos),
    [state.menu]
  );
  const categories = useMemo(() => catsOf(state.menu, true), [state.menu]);
  const catCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: availMenu.length };
    for (const m of availMenu) {
      map[m.cat] = (map[m.cat] || 0) + 1;
    }
    return map;
  }, [availMenu]);

  useEffect(() => {
    if (activeCat !== 'ALL' && categories.length > 0 && !categories.includes(activeCat)) {
      setActiveCat(categories[0]);
    }
  }, [categories, activeCat]);

  const headerEta = useMemo(() => estimateEta(state, []), [state]);
  const cartEta = useMemo(() => estimateEta(state, cart), [state, cart]);

  const cartQty = useMemo(() => cart.reduce((sum, l) => sum + l.qty, 0), [cart]);
  const cartTotal = useMemo(
    () => cart.reduce((sum, l) => sum + linePrice(l, state.menu), 0),
    [cart, state.menu]
  );

  const showDeal = useMemo(() => canShowDeal(cart, state.menu), [cart, state.menu]);

  const comboCards = useMemo(() => resolveComboCards(state.menu), [state.menu]);

  const filteredMenu = useMemo(
    () =>
      filterAndSortMenu(availMenu, {
        activeCat,
        search,
        filter: tasteFilter,
        sort: menuSort,
        favIds,
      }),
    [availMenu, search, activeCat, tasteFilter, menuSort, favIds]
  );

  function openDishCustomizer(item: MenuItem) {
    setDetailItem(item);
    setCustomTags([]);
    setCustomNote('');
    setCustomQty(Math.max(1, getQty(item.id)));
  }

  function toggleFavoriteDish(itemId: string, itemName: string) {
    setFavIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      try {
        window.localStorage.setItem('panda-fav-dishes-v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      playAnimeSfx(exists ? 'back' : 'add', { force: true });
      showSakugaToast(
        exists ? `${itemName} favorites se hata diya` : `${itemName} favorites mein save ho gaya!`,
        exists ? 'gold' : 'green',
        exists ? 'REMOVED' : 'SAVED ❤️'
      );
      return next;
    });
  }

  function handleAddComboToCart(combo: ResolvedMenuCombo) {
    setCart((prev) => {
      let next = [...prev];
      for (const dish of combo.items) {
        const idx = next.findIndex(
          (l) => l.itemId === dish.id && !l.deal && l.size === 'full' && !l.note
        );
        if (idx === -1) {
          next.push({ itemId: dish.id, qty: 1, size: 'full', note: `Combo: ${combo.title}` });
        } else {
          next = next.map((l, i) => (i === idx ? { ...l, qty: l.qty + 1 } : l));
        }
      }
      return next;
    });
    playAnimeSfx('add', { force: true });
    showSakugaToast(
      `${combo.title} (${combo.items.map((i) => i.name).join(' + ')}) cart mein add ho gaya!`,
      'gold',
      'COMBO!'
    );
  }

  function handleApplyDishCustomization() {
    if (!detailItem) return;
    const combinedNote = [...customTags, customNote.trim()].filter(Boolean).join(', ');
    const qtyToAdd = Math.max(1, customQty);

    setCart((prev) => {
      const idx = prev.findIndex(
        (l) =>
          l.itemId === detailItem.id &&
          !l.deal &&
          l.size === 'full' &&
          (l.note || '') === combinedNote
      );
      if (idx === -1) {
        return [
          ...prev,
          {
            itemId: detailItem.id,
            qty: qtyToAdd,
            size: 'full',
            ...(combinedNote ? { note: combinedNote } : {}),
          },
        ];
      }
      return prev.map((l, i) => (i === idx ? { ...l, qty: qtyToAdd } : l));
    });

    playAnimeSfx('add', { force: true });
    showSakugaToast(
      `${qtyToAdd}× ${detailItem.name} cart mein add ho gaya!`,
      'green',
      'ADDED!'
    );
    setDetailItem(null);
  }

  const dealProgress = useMemo(
    () => computeMenuDealProgress(cart, state.menu),
    [cart, state.menu]
  );

  // Orders for THIS guest's mobile number (persists across Back button, page reload, and re-login with same number!)
  const guestOrderMatches = useMemo(
    () => findGuestOrdersByPhone(state.orders, guestProfile?.phone, placedOrderIds),
    [state.orders, guestProfile?.phone, placedOrderIds]
  );

  const guestLoyaltyLookup = useMemo(
    () => lookupReturningGuestByPhone(state, guestProfile?.phone),
    [state, guestProfile?.phone]
  );

  const myActiveOrders = guestOrderMatches.activeOrders;
  const myOrders = myActiveOrders;
  const myPastOrders = useMemo(
    () => guestOrderMatches.pastOrders.slice(0, 8),
    [guestOrderMatches.pastOrders]
  );

  const myBillTotal = useMemo(
    () => myOrders.reduce((sum, o) => sum + orderTotal(o, state.menu), 0),
    [myOrders, state.menu]
  );
  const openCalls = useMemo(
    () => (table ? state.calls.filter((c) => !c.done && c.table === table) : []),
    [state.calls, table]
  );

  const paidParts = table ? state.part[table] ?? 0 : 0;

  // Match the current guest's latest PaymentRequest (persists across Back navigation and same-phone login)
  const tablePaymentReq = useMemo(() => {
    if (!table) return null;
    const normPhone = normalizePhone(guestProfile?.phone || '');
    const reqs = (state.paymentRequests || [])
      .filter((r) => {
        if (submittedPaymentReqId && r.id === submittedPaymentReqId) return true;
        if (placedOrderIds.length > 0 && r.orderIds.some((id) => placedOrderIds.includes(id))) {
          return true;
        }
        if (normPhone.length === 10 && normalizePhone(r.customerPhone || '') === normPhone) {
          return true;
        }
        return false;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
    return reqs[0] ?? null;
  }, [
    state.paymentRequests,
    table,
    submittedPaymentReqId,
    placedOrderIds,
    guestProfile?.phone,
  ]);

  const pendingPaymentReq = tablePaymentReq?.status === 'pending' ? tablePaymentReq : null;
  const rejectedPaymentReq = tablePaymentReq?.status === 'rejected' ? tablePaymentReq : null;
  const approvedPaymentReq = tablePaymentReq?.status === 'approved' ? tablePaymentReq : null;

  // Receipt stays strictly locked until Admin approves payment!
  const lastPaid =
    !pendingPaymentReq && (hasPaidInSession || Boolean(approvedPaymentReq)) && table
      ? state.lastPaid[table]
      : undefined;
  const [copiedWifi, setCopiedWifi] = useState(false);

  // Live watcher: unlock Receipt with anime fanfare the moment Admin approves!
  const prevPaymentStatusRef = useRef<string | null>(null);
  useEffect(() => {
    const nextStatus = tablePaymentReq ? `${tablePaymentReq.id}:${tablePaymentReq.status}` : null;
    const prev = prevPaymentStatusRef.current;
    prevPaymentStatusRef.current = nextStatus;

    if (!tablePaymentReq) return;
    if (tablePaymentReq.status === 'approved' && prev !== nextStatus) {
      setHasPaidInSession(true);
      setSelectedPromoId(null);
      setCompletedPromoIds([]);
      setVerifyingPromoId(null);
      setReceiptSentTo('');
      setReceiptEmail('');
      setReviewText('');
      setStars(5);
      setReviewSentAt(null);
      playAnimeSfx('fanfare', { force: true });
      showSakugaToast(
        'Admin ne payment approve kar diya! Aapki receipt unlock ho gayi!',
        'green',
        'APPROVED!'
      );
    } else if (
      tablePaymentReq.status === 'rejected' &&
      prev &&
      prev.endsWith(':pending')
    ) {
      playAnimeSfx('alert', { force: true });
      showSakugaToast(
        'Admin ne payment receive confirm nahi kiya. Kripya dubara check karein.',
        'red',
        'CHECK!'
      );
    }
  }, [tablePaymentReq]);

  // Live order status-transition watcher so guest is alerted when kitchen starts cooking or finishes!
  const prevOrderStatusRef = useRef<Record<number, Status>>({});
  useEffect(() => {
    const prev = prevOrderStatusRef.current;
    const nextMap: Record<number, Status> = {};
    for (const o of myActiveOrders) {
      nextMap[o.id] = o.status;
      const oldStatus = prev[o.id];
      if (oldStatus && oldStatus !== o.status) {
        if (o.status === 'cooking') {
          playChime();
          showSakugaToast(
            `🔥 Order #${shortId(o.id)} banna shuru ho gaya hai!`,
            'gold',
            'COOKING!'
          );
        } else if (o.status === 'ready') {
          playChime();
          showSakugaToast(
            `🔔 Order #${shortId(o.id)} BAN GAYA! Waiter abhi la raha hai!`,
            'green',
            'READY!'
          );
        } else if (o.status === 'served') {
          showSakugaToast(
            `🍽️ Order #${shortId(o.id)} serve ho gaya! Enjoy karo!`,
            'green',
            'ENJOY!'
          );
        }
      }
    }
    prevOrderStatusRef.current = nextMap;
  }, [myActiveOrders]);

  function handleCopyWifiPass() {
    const toCopy = state.wifi.password || state.wifi.name;
    try {
      void navigator.clipboard.writeText(toCopy);
    } catch {
      // Ignore clipboard errors
    }
    setCopiedWifi(true);
    showSakugaToast(
      state.wifi.password ? 'WiFi password copy ho gaya!' : 'WiFi naam copy ho gaya!',
      'gold',
      'COPIED!'
    );
    window.setTimeout(() => setCopiedWifi(false), 2000);
  }

  useEffect(() => {
    if (paidParts === 0 && myOrders.length === 0) {
      setSplitParts(1);
    }
  }, [paidParts, myOrders.length]);

  function chooseTable(n: number) {
    setTable(n);
    setPrevTable(null);
    setShowOnlyFreeTables(false);
    try {
      window.sessionStorage.setItem('tbl', String(n));
    } catch {
      // Ignore
    }
    if (guestProfile) {
      registerGuest(guestProfile.name, guestProfile.phone, n, false);
    }
    showSakugaToast(`Table ${n} (${waiterOf(state, n)}) select ho gaya!`, 'green', `T${n}!`);
  }

  function handleGuestCheckin(e: React.FormEvent) {
    e.preventDefault();
    const returning = lookupReturningGuestByPhone(state, guestPhoneInput);
    const effectiveName =
      guestNameInput.trim().length >= 2
        ? guestNameInput
        : returning?.name || guestNameInput;
    const res = registerGuest(effectiveName, guestPhoneInput, table, true);
    if (!res.ok) {
      setGuestErr(res.error);
      return;
    }
    const profile = { name: res.name, phone: res.phone };
    const matched = findGuestOrdersByPhone(state.orders, res.phone, []);
    setPlacedOrderIds(matched.activeOrders.map((o) => o.id));
    setHasPaidInSession(false);
    setSubmittedPaymentReqId(null);
    setGuestProfile(profile);
    setGuestErr('');
    try {
      window.sessionStorage.setItem('guest_profile', JSON.stringify(profile));
      window.localStorage.setItem('panda_last_guest_v1', JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
    if (matched.activeOrders.length > 0) {
      showSakugaToast(
        `Welcome back, ${res.name}! Aapka active order (#${shortId(matched.activeOrders[0].id)}) restore ho gaya!`,
        'green',
        'RESTORED!'
      );
    } else if (matched.pastOrders.length > 0) {
      showSakugaToast(
        `Swagat hai, ${res.name}! Aapke ${matched.pastOrders.length} purane orders mil gaye!`,
        'gold',
        'WELCOME BACK!'
      );
    } else {
      showSakugaToast(`Swagat hai, ${res.name}!`, 'gold', 'WELCOME!');
    }
  }

  function switchGuestProfile() {
    if (guestProfile) {
      setGuestNameInput(guestProfile.name);
      setGuestPhoneInput(guestProfile.phone);
    }
    setGuestProfile(null);
    setTab('menu');
    try {
      window.sessionStorage.removeItem('guest_profile');
    } catch {
      // Ignore
    }
  }

  function handleReorderPastOrder(order: Order) {
    setCart((prev) => {
      let next = [...prev];
      for (const line of order.lines) {
        if (line.deal) continue;
        const item = byId(line.itemId, state.menu);
        if (!item.available) continue;
        const idx = next.findIndex(
          (l) =>
            l.itemId === line.itemId &&
            !l.deal &&
            l.size === line.size &&
            (l.note || '') === (line.note || '')
        );
        if (idx === -1) {
          next.push({
            itemId: line.itemId,
            qty: line.qty,
            size: line.size,
            ...(line.note ? { note: line.note } : {}),
          });
        } else {
          next = next.map((l, i) => (i === idx ? { ...l, qty: l.qty + line.qty } : l));
        }
      }
      return next;
    });
    playAnimeSfx('add', { force: true });
    showSakugaToast(
      `Order #${shortId(order.id)} ke dishes cart mein add ho gaye!`,
      'green',
      'REPEAT!'
    );
    setCartOpen(true);
  }

  function clearTable() {
    setPrevTable(table);
    setTable(null);
    setCartOpen(false);
    setTab('menu');
    setShowOnlyFreeTables(false);
    try {
      window.sessionStorage.removeItem('tbl');
    } catch {
      // Ignore
    }
  }

  function getQty(itemId: string): number {
    return cart
      .filter((l) => l.itemId === itemId && !l.deal)
      .reduce((sum, l) => sum + l.qty, 0);
  }

  function setItemQty(itemId: string, nextQty: number) {
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.itemId === itemId && !l.deal);
      if (nextQty <= 0) {
        if (idx === -1) return prev;
        return prev.filter((_, i) => i !== idx);
      }
      if (idx === -1) {
        return [...prev, { itemId, qty: nextQty, size: 'full' }];
      }
      return prev.map((l, i) => (i === idx ? { ...l, qty: nextQty } : l));
    });
  }

  function addDealChai() {
    setCart((prev) => {
      if (prev.some((l) => l.deal)) return prev;
      return [...prev, { itemId: DEAL_ITEM, qty: 1, size: 'full', deal: true }];
    });
  }

  function removeCartIndex(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  function updateCartIndexQty(index: number, delta: number) {
    setCart((prev) =>
      prev
        .map((line, i) => (i === index ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  }

  function handlePlaceOrder() {
    if (!table || cart.length === 0) return;
    const created = placeOrder(
      table,
      cart,
      'guest',
      'dine',
      guestProfile?.name,
      guestProfile?.phone
    );
    if (created) {
      setPlacedOrderIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    }
    setHasPaidInSession(false);
    showSakugaToast(`Order kitchen mein bhej diya! (~${cartEta} min)`, 'gold', 'BHEJA!');
    setCart([]);
    setCartOpen(false);
    setTab('order');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleTriggerPromoTarget(p: PromoOffer, discountAmt: number) {
    if (paidParts > 0) return;
    setVerifyingPromoId(p.id);
    playAnimeSfx('tap', { force: true });
    window.setTimeout(() => {
      setCompletedPromoIds((prev) => (prev.includes(p.id) ? prev : [...prev, p.id]));
      setSelectedPromoId(p.id);
      setVerifyingPromoId((curr) => (curr === p.id ? null : curr));
      playAnimeSfx('confirm', { force: true });
      showSakugaToast(
        `${p.title} complete! ${formatPromoBadge(p)} (-${fmt(discountAmt)}) bill par apply ho gaya!`,
        'green',
        'APPLIED!'
      );
    }, 650);
  }

  function handlePayShare() {
    if (!table || myBillTotal <= 0) return;
    const activePromo = selectedPromoId
      ? (state.promos || []).find((p) => p.id === selectedPromoId)
      : undefined;
    const promoCalc = computeVerifiedPromoDiscount(myBillTotal, activePromo, completedPromoIds);
    const netSubtotal = Math.max(0, myBillTotal - (promoCalc.verified ? promoCalc.discount : 0));
    const { tip, grand } = computeBillSplit(netSubtotal, tipPct, splitParts);
    const res = submitPaymentRequest({
      table,
      orderIds: myOrders.map((o) => o.id),
      parts: splitParts,
      method,
      tipTotal: tip,
      promoId: promoCalc.verified && activePromo ? activePromo.id : null,
      customerName: guestProfile?.name,
      customerPhone: guestProfile?.phone,
    });
    if (res.ok && res.request) {
      setSubmittedPaymentReqId(res.request.id);
      setHasPaidInSession(false);
      playAnimeSfx('confirm', { force: true });
      showSakugaToast(
        `${fmt(grand)} payment Admin approval ke liye submit ho gaya! Approve hote hi receipt milegi.`,
        'gold',
        'SENT!'
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      playAnimeSfx('alert', { force: true });
      showSakugaToast(res.error || 'Payment submit nahi ho paya.', 'red', 'ERR');
    }
  }

  function handleSendReview(e: React.FormEvent) {
    e.preventDefault();
    if (!table) return;
    addReview(table, stars, reviewText);
    showSakugaToast('Shukriya! Aapka review save ho gaya.', 'green', 'WAH!');
    setReviewSentAt(lastPaid?.at ?? Date.now());
  }

  // ---- Step 1: Guest Name & Mobile Number Check-in (on QR scan before menu opens) ----
  if (!guestProfile) {
    const phoneDigits = guestPhoneInput.replace(/\D/g, '').length;
    const returningPreview =
      phoneDigits >= 10 ? lookupReturningGuestByPhone(state, guestPhoneInput) : null;
    return (
      <div className="guest-welcome">
        <div className="guest-welcome-inner">
          <div className="guest-welcome-topbar">
            <div className="guest-step-bar" aria-label="Onboarding progress">
              <span className="guest-step-item is-active">1. Check-In</span>
              <span aria-hidden="true">→</span>
              <span className="guest-step-item">{table ? `Table ${table}` : '2. Table'}</span>
              <span aria-hidden="true">→</span>
              <span className="guest-step-item">Menu</span>
            </div>
            <ThemeAndSoundControls compact />
          </div>

          <motion.div
            className="guest-checkin-hero"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {!heroImgErr ? (
              <img
                src={GUEST_HERO_IMG}
                alt="Steaming handcrafted momos and kulhad masala chai"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgErr(true)}
              />
            ) : (
              <div className="guest-checkin-hero-fallback">
                <Logo size={56} />
              </div>
            )}
            <div className="guest-checkin-hero-scrim">
              <div className="guest-checkin-brand-row">
                <Logo size={42} />
                <div>
                  <h1 data-testid="guest-checkin-brand-name">{state.brandName || BRAND}</h1>
                  {table ? (
                    <span className="guest-checkin-table-meta">
                      Table {table} · {waiterOf(state, table)}
                    </span>
                  ) : (
                    <span className="guest-checkin-table-meta">
                      Fresh Momos · Kulhad Chai
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.form
            className="guest-checkin-card"
            onSubmit={handleGuestCheckin}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.24, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="guest-checkin-intro">
              {table && (
                <div className="guest-checkin-qr-pill" data-testid="checkin-table-badge">
                  <QrCode size={13} strokeWidth={2.4} aria-hidden="true" />
                  <span>Table {table} QR verified</span>
                </div>
              )}
              <h2>Swagat hai!</h2>
              <p>
                {table
                  ? `Table ${table} ka menu aur apne purane orders dekhne ke liye naam aur mobile number daalo.`
                  : 'Menu aur apne purane orders kholne ke liye apna naam aur mobile number daalo.'}
              </p>
              <button
                type="button"
                className="guest-voice-prompt-btn"
                data-testid="guest-checkin-voice-btn"
                onClick={() => speakHindi(GUEST_CHECKIN_HINDI_PROMPT)}
              >
                <Volume2 size={14} strokeWidth={2.4} aria-hidden="true" />
                <span>Hindi Voice Guide Suno</span>
              </button>
            </div>
            <div className="guest-field">
              <label htmlFor="guest-name-input" className="field-label" style={{ marginTop: 0 }}>
                Aapka Naam
              </label>
              <input
                id="guest-name-input"
                type="text"
                className="text-input"
                value={guestNameInput}
                onChange={(e) => {
                  setGuestNameInput(e.target.value);
                  if (guestErr) setGuestErr('');
                }}
                placeholder="e.g. Rahul Sharma"
                autoComplete="name"
                required
              />
            </div>

            <div className="guest-field">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <label htmlFor="guest-phone-input" className="field-label" style={{ margin: 0 }}>
                  Mobile Number
                </label>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: phoneDigits >= 10 ? 'var(--green)' : 'var(--mute)',
                  }}
                >
                  {phoneDigits >= 10 ? '✓ 10 digits ready' : `${Math.min(phoneDigits, 10)}/10 digits`}
                </span>
              </div>
              <input
                id="guest-phone-input"
                type="tel"
                inputMode="numeric"
                className="text-input"
                value={guestPhoneInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setGuestPhoneInput(val);
                  if (guestErr) setGuestErr('');
                  const matched = lookupReturningGuestByPhone(state, val);
                  if (matched?.name && guestNameInput.trim().length === 0) {
                    setGuestNameInput(matched.name);
                  }
                }}
                placeholder="10 digit mobile number"
                autoComplete="tel"
                required
              />
            </div>

            {returningPreview && (
              <div
                className="returning-guest-preview"
                data-testid="returning-guest-banner"
                role="status"
              >
                <div className="returning-guest-preview-top">
                  <CheckCircle2 size={15} strokeWidth={2.4} aria-hidden="true" />
                  <strong>
                    Welcome back{returningPreview.name ? `, ${returningPreview.name}` : ''}!
                  </strong>
                </div>
                <p className="returning-guest-preview-sub">
                  Is number par{' '}
                  {returningPreview.activeOrders.length > 0 && (
                    <strong>{returningPreview.activeOrders.length} Active Order</strong>
                  )}
                  {returningPreview.activeOrders.length > 0 &&
                    returningPreview.pastOrders.length > 0 &&
                    ' aur '}
                  {returningPreview.pastOrders.length > 0 && (
                    <strong>{returningPreview.pastOrders.length} Purane Orders</strong>
                  )}
                  {returningPreview.activeOrders.length === 0 &&
                    returningPreview.pastOrders.length === 0 &&
                    'aapki saved profile'}{' '}
                  mile — Menu khulte hi sab show honge!
                </p>
              </div>
            )}

            {guestErr && (
              <div role="alert" className="guest-checkin-err">
                {guestErr}
              </div>
            )}

            <button type="submit" className="btn big" style={{ marginTop: 4 }}>
              <span>Menu kholo</span>
              <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </motion.form>

          <footer className="guest-dev-footer" style={{ gap: 14, flexWrap: 'wrap' }} aria-label="Footer navigation">
            <a href="#/" className="chip" style={{ fontSize: 12.5, padding: '7px 13px' }}>
              <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Home</span>
            </a>
            <DeveloperContactButton compact />
          </footer>
        </div>
      </div>
    );
  }

  // ---- Step 2: Table Picker / Change Table Screen (shows which tables are Khali vs Busy!) ----
  if (!table) {
    const tableCards = tableNums.map((n) => {
      const st = tableStatus(state, n);
      return {
        num: n,
        waiter: waiterOf(state, n),
        status: st,
        isFree: st === 'free',
        isPrev: prevTable === n,
      };
    });
    const freeTables = tableCards.filter((t) => t.isFree);
    const busyCount = tableCards.length - freeTables.length;
    const visibleTables = showOnlyFreeTables
      ? freeTables
      : [...freeTables, ...tableCards.filter((t) => !t.isFree)];

    return (
      <div className="guest-welcome">
        <div className="guest-welcome-inner">
          <div className="guest-welcome-topbar">
            <div className="guest-step-bar" aria-label="Onboarding progress">
              <button
                type="button"
                className="guest-step-edit"
                onClick={() => {
                  setGuestNameInput(guestProfile.name);
                  setGuestPhoneInput(guestProfile.phone);
                  setGuestProfile(null);
                }}
              >
                ✓ {guestProfile.name} · Edit
              </button>
              <span aria-hidden="true">→</span>
              <span className="guest-step-item is-active">2. Table</span>
              <span aria-hidden="true">→</span>
              <span className="guest-step-item">Menu</span>
            </div>
            <ThemeAndSoundControls compact />
          </div>
          <motion.div
            initial={{ scale: 0.5, rotate: -14, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={SPRING}
          >
            <Logo size={74} />
          </motion.div>
          <motion.h1
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...SPRING, delay: 0.08 }}
          >
            {prevTable ? 'Doosri Table Chuno' : state.brandName || BRAND}
          </motion.h1>
          <motion.p
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ ...SPRING, delay: 0.14 }}
          >
            {prevTable ? (
              <>
                <strong>{guestProfile.name}</strong>, abhi <strong>{freeTables.length} tables khali</strong> hain — koi bhi khali table chuno!
              </>
            ) : (
              <>
                Swagat hai, <strong>{guestProfile.name}</strong>! Neeche dekho kaunsi table khali hai aur apni table chuno.
              </>
            )}
          </motion.p>

          {/* Live Availability Summary & Filter */}
          <div className="table-avail-bar" role="status">
            <span className="table-avail-pill is-free">
              <CheckCircle2 size={14} strokeWidth={2.3} aria-hidden="true" />
              <span>{freeTables.length} Khali</span>
            </span>
            <span className="table-avail-pill is-busy">
              <Clock size={14} strokeWidth={2.3} aria-hidden="true" />
              <span>{busyCount} Busy</span>
            </span>
          </div>

          <div className="table-filter-row" role="group" aria-label="Filter tables">
            <button
              type="button"
              className={`table-filter-btn ${!showOnlyFreeTables ? 'on' : ''}`}
              onClick={() => setShowOnlyFreeTables(false)}
            >
              Sabhi Tables ({tableCards.length})
            </button>
            <button
              type="button"
              className={`table-filter-btn ${showOnlyFreeTables ? 'on' : ''}`}
              onClick={() => setShowOnlyFreeTables(true)}
            >
              <CheckCircle2 size={14} strokeWidth={2.3} aria-hidden="true" />
              <span>Sirf Khali ({freeTables.length})</span>
            </button>
          </div>

          {visibleTables.length === 0 ? (
            <div className="table-empty-note">
              Abhi koi bhi table khali nahi hai — thodi der mein check karo ya waiter se poochho.
            </div>
          ) : (
            <div className="coaster-grid" role="group" aria-label="Table number chuno">
              {visibleTables.map((t, i) => (
                <motion.div
                  key={t.num}
                  className="coaster-slot"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...SPRING, delay: 0.08 + i * 0.03 }}
                >
                  <motion.button
                    type="button"
                    className={`coaster-btn ${t.isFree ? 'is-free' : 'is-busy'} ${t.isPrev ? 'is-prev' : ''}`}
                    aria-label={`Table ${t.num} ${t.isFree ? 'Khali' : 'Busy'}`}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => chooseTable(t.num)}
                  >
                    <span className={`coaster-status ${t.isFree ? 'is-free' : 'is-busy'}`}>
                      {t.isFree ? (
                        <>
                          <CheckCircle2 size={11} strokeWidth={2.6} aria-hidden="true" /> Khali
                        </>
                      ) : t.isPrev ? (
                        <>
                          <Armchair size={11} strokeWidth={2.5} aria-hidden="true" /> Pichhli
                        </>
                      ) : (
                        <>
                          <Clock size={11} strokeWidth={2.5} aria-hidden="true" /> Busy
                        </>
                      )}
                    </span>
                    <span>{t.num}</span>
                    <span className="coaster-sub">{t.waiter}</span>
                  </motion.button>
                  <button
                    type="button"
                    className="coaster-qr-btn"
                    data-testid={`picker-table-qr-${t.num}`}
                    aria-label={`Table ${t.num} QR code`}
                    onClick={() => setQrModalTable(t.num)}
                  >
                    <QrCode size={11} strokeWidth={2.3} aria-hidden="true" />
                    <span>T{t.num} QR</span>
                  </button>
                </motion.div>
              ))}
            </div>
          )}

          {prevTable && tableNums.includes(prevTable) && (
            <button
              type="button"
              className="table-back-btn"
              onClick={() => {
                setTable(prevTable);
                setPrevTable(null);
              }}
            >
              <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Table {prevTable} par wapas jao</span>
            </button>
          )}

          <footer className="guest-dev-footer" aria-label="Contact Developer">
            <DeveloperContactButton compact />
          </footer>
        </div>

        <TableQrSheet
          tableNum={qrModalTable}
          waiterName={qrModalTable ? waiterOf(state, qrModalTable) : undefined}
          onClose={() => setQrModalTable(null)}
        />
      </div>
    );
  }

  const activePromos = (state.promos || []).filter((p) => p.active);
  const rawSelectedPromo = activePromos.find((p) => p.id === selectedPromoId) || null;
  const promoCalc = computeVerifiedPromoDiscount(myBillTotal, rawSelectedPromo, completedPromoIds);
  const selectedPromo = promoCalc.verified ? rawSelectedPromo : null;
  const appliedDiscount = promoCalc.verified ? promoCalc.discount : 0;
  const discountedSubtotal = Math.max(0, myBillTotal - appliedDiscount);
  const splitCalc = computeBillSplit(discountedSubtotal, tipPct, splitParts);

  return (
    <div className="guest-shell">
      {/* Sticky Frosted Glass Top Navbar */}
      <header className="guest-header" data-testid="guest-top-navbar">
        <div className="guest-head-left">
          <button
            type="button"
            className="guest-brand-home-btn"
            onClick={() => {
              setTab('menu');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label={`${state.brandName || BRAND} Menu top`}
          >
            <Logo size={34} />
          </button>
          <div className="guest-brand-stack">
            <div className="guest-brand" data-testid="guest-header-brand-name">{state.brandName || BRAND}</div>
            <button
              type="button"
              data-testid="guest-table-switch-btn"
              className="guest-table-chip"
              onClick={clearTable}
              aria-label={`Table ${table} badlo`}
            >
              <span>Table {table}</span>
              <ChevronDown size={12} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="guest-head-right">
          <button
            type="button"
            className="guest-nav-icon-btn"
            data-testid="guest-nav-search-btn"
            aria-label="Dish search karo"
            title="Search menu"
            onClick={() => {
              setTab('menu');
              setTimeout(() => {
                const el = document.getElementById('menu-search-input');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  el.focus();
                }
              }, 80);
            }}
          >
            <Search size={16} strokeWidth={2.3} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="guest-nav-icon-btn"
            data-testid="guest-active-table-qr-btn"
            onClick={() => setQrModalTable(table)}
            aria-label={`Table ${table} QR code`}
            title={`Table ${table} QR`}
          >
            <QrCode size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`guest-help-btn ${openCalls.length > 0 ? 'has-pending' : ''}`}
            onClick={() => setHelpOpen(true)}
            aria-label="Waiter ya madad bulao"
          >
            <Bell size={14} strokeWidth={2.4} className="guest-help-bell" aria-hidden="true" />
            <span>{openCalls.length > 0 ? 'On Way' : 'Help'}</span>
          </button>

          <button
            type="button"
            data-testid="switch-guest-phone-btn"
            className="guest-profile-pill"
            onClick={switchGuestProfile}
            aria-label={`${guestProfile.name} — Number badlo`}
            title={`${guestProfile.name} (${guestProfile.phone}) · Number badlo`}
          >
            <span className="guest-profile-avatar" aria-hidden="true">
              {(guestProfile.name.trim()[0] || 'G').toUpperCase()}
            </span>
            <span className="guest-profile-name">
              {guestProfile.name.trim().split(/\s+/)[0]}
            </span>
          </button>
        </div>
      </header>

      <main className="guest-content">
        <div className="guest-mode-strip" aria-label="Service info and quick order actions">
          <div className="guest-service-meta tabular-nums">
            <span className="guest-service-waiter">Waiter {waiterOf(state, table)}</span>
            <span aria-hidden="true" className="guest-meta-sep">·</span>
            <span className="guest-service-eta" aria-label={`Estimated time ${headerEta} minutes`}>
              <Clock size={12} strokeWidth={2.4} aria-hidden="true" />
              <span>~{headerEta}m prep</span>
            </span>
          </div>
          <div className="guest-top-quick-actions">
            <button
              type="button"
              className="guest-past-orders-top-btn"
              data-testid="menu-past-orders-btn"
              onClick={() => setPastOrdersOpen(true)}
            >
              <RotateCcw size={13} strokeWidth={2.4} aria-hidden="true" />
              <span>Past Orders / Purane Orders</span>
              {myActiveOrders.length + myPastOrders.length > 0 && (
                <span className="guest-past-orders-badge tabular-nums">
                  {myActiveOrders.length + myPastOrders.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="guest-cart-top-btn"
              data-testid="menu-top-cart-btn"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={13} strokeWidth={2.4} aria-hidden="true" />
              <span>Cart</span>
              {cartQty > 0 && (
                <span className="guest-cart-top-badge tabular-nums">{cartQty}</span>
              )}
            </button>
            <ThemeAndSoundControls />
          </div>
        </div>
        <AnimatePresence mode="wait">
          {/* ============ MENU TAB ============ */}
          {tab === 'menu' && (
            <motion.div
              key="tab-menu"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {/* Appetizing Hero Showcase with Instant Craving Switcher */}
              {!search.trim() && (
                <div className="guest-menu-hero">
                  {!bannerImgErr ? (
                    <img
                      src={GUEST_MENU_BANNER_IMG}
                      alt="Tandoori and steamed momos plated fresh with red sesame chutney"
                      referrerPolicy="no-referrer"
                      onError={() => setBannerImgErr(true)}
                    />
                  ) : (
                    <div className="guest-menu-hero-fallback" aria-hidden="true" />
                  )}
                  <div className="guest-menu-hero-scrim">
                    <div className="guest-menu-hero-toprow">
                      <span className="guest-menu-hero-kicker">FRESH FROM THE STEAMER</span>
                      <span className="guest-menu-hero-eta-badge tabular-nums">
                        Table {table} · Waiter {waiterOf(state, table)} · ~{headerEta}m prep
                      </span>
                    </div>
                    <div className="guest-menu-hero-title">
                      Hand-pleated Momos, Kulhad Chai &amp; Tapri Snacks
                    </div>
                    <div className="guest-hero-craving-bar" role="group" aria-label="Quick craving discovery">
                      <button
                        type="button"
                        className={`hero-craving-pill ${tasteFilter === 'bestseller' ? 'is-on' : ''}`}
                        onClick={() => {
                          setActiveCat('ALL');
                          setTasteFilter(tasteFilter === 'bestseller' ? 'all' : 'bestseller');
                        }}
                      >
                        🔥 Top Bestsellers
                      </button>
                      <button
                        type="button"
                        className={`hero-craving-pill ${tasteFilter === 'fast' ? 'is-on' : ''}`}
                        onClick={() => {
                          setActiveCat('ALL');
                          setTasteFilter(tasteFilter === 'fast' ? 'all' : 'fast');
                        }}
                      >
                        ⚡ 4-Min Express
                      </button>
                      <button
                        type="button"
                        className={`hero-craving-pill ${tasteFilter === 'spicy' ? 'is-on' : ''}`}
                        onClick={() => {
                          setActiveCat('ALL');
                          setTasteFilter(tasteFilter === 'spicy' ? 'all' : 'spicy');
                        }}
                      >
                        🌶️ Teekha Special
                      </button>
                      <button
                        type="button"
                        className={`hero-craving-pill ${tasteFilter === 'fav' ? 'is-on' : ''}`}
                        onClick={() => {
                          setActiveCat('ALL');
                          setTasteFilter(tasteFilter === 'fav' ? 'all' : 'fav');
                        }}
                      >
                        ❤️ Saved ({favIds.length})
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Returning Guest Same-Phone Orders Strip (Active + Past Orders for this Mobile Number!) */}
              {(myActiveOrders.length > 0 || myPastOrders.length > 0) && (
                <section
                  className="same-phone-orders-card"
                  data-testid="same-phone-orders-strip"
                  aria-label="Your orders on this mobile number"
                >
                  <div className="same-phone-orders-head">
                    <div className="same-phone-orders-title">
                      <CheckCircle2 size={15} strokeWidth={2.4} color="var(--green)" aria-hidden="true" />
                      <span>
                        Aapke Orders ({guestProfile.phone})
                      </span>
                      <span className="same-phone-count-pill tabular-nums">
                        {myActiveOrders.length > 0
                          ? `${myActiveOrders.length} Active`
                          : `${myPastOrders.length} Past`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="same-phone-view-all-btn"
                      onClick={() => setTab('order')}
                    >
                      <span>Mera Order ({myActiveOrders.length + myPastOrders.length})</span>
                      <ArrowRight size={12} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Live Active Order Banner if guest has an unpaid live order */}
                  {myActiveOrders.length > 0 && (() => {
                    const latest = myActiveOrders[0];
                    const liveInfo = getOrderProgressInfo(
                      latest,
                      state.menu,
                      now,
                      waiterOf(state, latest.table ?? table)
                    );
                    return (
                      <motion.button
                        type="button"
                        className={`guest-live-banner is-${latest.status}`}
                        onClick={() => setTab('order')}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING}
                      >
                        <div className="guest-live-banner-left">
                          <span className="guest-live-badge">{liveInfo.badgeText}</span>
                          <span className="guest-live-msg">
                            {latest.status === 'ready'
                              ? `Order #${shortId(latest.id)} ready hai! Waiter la raha hai`
                              : latest.status === 'served'
                              ? `Order #${shortId(latest.id)} serve ho gaya · Enjoy!`
                              : latest.status === 'cooking'
                              ? `Order #${shortId(latest.id)} ban raha hai · ${liveInfo.remainingMin > 0 ? `~${liveInfo.remainingMin} min baaki` : 'bas ready hone wala hai'}`
                              : `Order #${shortId(latest.id)} · Approx ~${liveInfo.estMin} min lagenge`}
                          </span>
                        </div>
                        <span className="guest-live-cta">
                          Track <ArrowRight size={13} strokeWidth={2.4} aria-hidden="true" />
                        </span>
                      </motion.button>
                    );
                  })()}

                  {/* Quick 1-Tap Reorder Strip for Old Orders on the Same Mobile Number */}
                  {myPastOrders.length > 0 && (
                    <div className="same-phone-past-list">
                      {myPastOrders.slice(0, 2).map((po) => (
                        <div key={po.id} className="same-phone-past-row">
                          <div className="same-phone-past-info">
                            <span className="same-phone-past-meta tabular-nums">
                              Order #{shortId(po.id)} · {fmt(orderTotal(po, state.menu))}
                            </span>
                            <span className="same-phone-past-dishes">
                              {po.lines
                                .map((l) => `${l.qty}× ${byId(l.itemId, state.menu).name}`)
                                .join(', ')}
                            </span>
                          </div>
                          <button
                            type="button"
                            data-testid={`menu-reorder-btn-${po.id}`}
                            className="same-phone-reorder-btn"
                            onClick={() => handleReorderPastOrder(po)}
                          >
                            <RotateCcw size={12} strokeWidth={2.5} aria-hidden="true" />
                            <span>Dobara Order</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Interactive ₹20 Special Masala Chai Tapri Deal Progress Bar */}
              <div
                className={`menu-deal-bar ${
                  dealProgress.hasDealInCart
                    ? 'is-claimed'
                    : dealProgress.hasTriggerFood
                    ? 'is-unlocked'
                    : 'is-locked'
                }`}
                data-testid="menu-deal-progress-bar"
              >
                <div className="menu-deal-bar-left">
                  <DishThumb
                    img={dealProgress.dealItem.img}
                    emoji={dealProgress.dealItem.emoji}
                    alt={dealProgress.dealItem.name}
                    className="menu-deal-thumb"
                    size={38}
                    decorative
                  />
                  <div className="menu-deal-copy">
                    <div className="menu-deal-headline">{dealProgress.headline}</div>
                    <div className="menu-deal-subline">{dealProgress.subline}</div>
                  </div>
                </div>
                {dealProgress.hasDealInCart ? (
                  <span className="menu-deal-claimed-pill">
                    <Check size={12} strokeWidth={2.6} aria-hidden="true" />
                    <span>Added</span>
                  </span>
                ) : dealProgress.hasTriggerFood ? (
                  <button
                    type="button"
                    data-testid="claim-deal-chai-btn"
                    className="menu-deal-action-btn is-claim"
                    onClick={() => {
                      addDealChai();
                      playAnimeSfx('add', { force: true });
                      showSakugaToast(
                        `₹${dealProgress.dealPrice} Special ${dealProgress.dealItem.name} cart mein add ho gayi!`,
                        'green',
                        'DEAL!'
                      );
                    }}
                  >
                    + Add ₹{dealProgress.dealPrice} Chai
                  </button>
                ) : (
                  <button
                    type="button"
                    className="menu-deal-action-btn"
                    onClick={() => {
                      setActiveCat('Snacks');
                      setTasteFilter('all');
                    }}
                  >
                    Snacks Dekho →
                  </button>
                )}
              </div>

              {/* Dynamic Admin-controlled Guest WiFi Strip */}
              <div className="guest-wifi-strip" aria-label="Free Guest WiFi">
                <div className="guest-wifi-strip-info">
                  <span className="guest-wifi-strip-icon" aria-hidden="true">
                    <Wifi size={18} strokeWidth={2.3} />
                  </span>
                  <div className="guest-wifi-strip-text">
                    <span className="guest-wifi-strip-ssid">{state.wifi.name}</span>
                    <span className="guest-wifi-strip-pass">
                      {state.wifi.password ? `Pass: ${state.wifi.password}` : 'Open WiFi (No Password)'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="guest-wifi-copy-btn"
                  onClick={handleCopyWifiPass}
                >
                  {copiedWifi ? (
                    <>
                      <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={2.3} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Admin-Customizable Social Promo Offers Strip */}
              {activePromos.length > 0 && (
                <div className="guest-promo-rail" aria-label="Special discount offers">
                  {activePromos.map((p) => {
                    const isVerifiedAndSelected =
                      selectedPromoId === p.id && completedPromoIds.includes(p.id);
                    return (
                      <motion.button
                        key={p.id}
                        type="button"
                        className={`guest-promo-pill ${isVerifiedAndSelected ? 'is-selected' : ''}`}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING}
                        onClick={() => {
                          if (myBillTotal > 0) {
                            setTab('bill');
                            showSakugaToast(
                              `Bill par '${promoTargetShortLabel(p)}' click karke ${formatPromoBadge(p)} apply karo!`,
                              'gold',
                              'OFFER!'
                            );
                          } else {
                            showSakugaToast(
                              `${p.title} (${formatPromoBadge(p)}) — Order ke baad Bill par '${promoTargetShortLabel(p)}' karke apply hoga!`,
                              'gold',
                              'OFFER!'
                            );
                          }
                        }}
                      >
                        <span className="guest-promo-pill-badge">
                          <PromoPlatformIcon platform={p.platform} size={13} />
                          <span>{formatPromoBadge(p)}</span>
                        </span>
                        <span className="guest-promo-pill-title">{p.title}</span>
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* Chef's Hot Combos & Adda Duos Spotlight Rail */}
              {!search.trim() && comboCards.length > 0 && (
                <section
                  className="menu-combos-section"
                  aria-label="Chef's Hot Combos and Adda Duos"
                  data-testid="menu-combos-rail"
                >
                  <div className="menu-combos-head">
                    <div>
                      <span className="menu-combos-kicker">
                        CHEF&apos;S CURATED PAIRINGS · {comboCards.length} COMBOS
                      </span>
                      <h3 className="menu-combos-title">Today&apos;s Hot Combos &amp; Adda Duos</h3>
                    </div>
                    <button
                      type="button"
                      className="menu-combos-toggle-btn"
                      data-testid="menu-combos-expand-btn"
                      onClick={() => setShowAllCombos((v) => !v)}
                    >
                      {showAllCombos ? 'Compact Rail' : `View All ${comboCards.length} Combos`}
                    </button>
                  </div>
                  <div className={`menu-combos-rail ${showAllCombos ? 'is-expanded-grid' : ''}`}>
                    {comboCards.map((combo) => (
                      <motion.div
                        key={combo.id}
                        data-testid={`menu-combo-card-${combo.id}`}
                        className="menu-combo-card"
                        whileHover={{ y: -2 }}
                        transition={SPRING}
                      >
                        <div className="menu-combo-top">
                          <span className="menu-combo-badge">{combo.badge}</span>
                          <span className="menu-combo-prep tabular-nums">
                            <Clock size={11} strokeWidth={2.4} aria-hidden="true" /> ~{combo.prepMin}m
                          </span>
                        </div>
                        <div className="menu-combo-Visual">
                          <div className="menu-combo-avatars">
                            {combo.items.map((ci) => (
                              <DishThumb
                                key={ci.id}
                                img={ci.img}
                                emoji={ci.emoji}
                                alt={ci.name}
                                className="menu-combo-thumb"
                                size={42}
                              />
                            ))}
                          </div>
                          <div className="menu-combo-copy">
                            <div className="menu-combo-name">{combo.title}</div>
                            <div className="menu-combo-desc">{combo.subtitle}</div>
                          </div>
                        </div>
                        <div className="menu-combo-foot">
                          <div className="menu-combo-price tabular-nums">
                            <strong>{fmt(combo.totalPrice)}</strong>
                            <span>2 Items</span>
                          </div>
                          <motion.button
                            type="button"
                            data-testid={`add-combo-btn-${combo.id}`}
                            className="btn btn-sm menu-combo-add-btn"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => handleAddComboToCart(combo)}
                          >
                            <Plus size={13} strokeWidth={2.6} aria-hidden="true" />
                            <span>Add Combo</span>
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              <div className="search-wrap">
                <Search size={16} strokeWidth={2.2} className="search-leading-icon" aria-hidden="true" />
                <input
                  id="menu-search-input"
                  type="search"
                  className="search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Chai, momos, samosa, maggi search karo…"
                  aria-label="Dish search karo"
                />
                {search && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Search clear karo"
                    onClick={() => setSearch('')}
                  >
                    <X size={14} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                )}
              </div>

              {!search.trim() && categories.length > 0 && (
                <div className="cat-bar" role="tablist" aria-label="Menu categories">
                  {['ALL', ...categories].map((cat) => {
                    const isAct = cat === activeCat;
                    const label = cat === 'ALL' ? 'Sabhi' : cat;
                    const count = catCounts[cat] ?? 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={isAct}
                        className={`cat-pill ${isAct ? 'active' : ''}`}
                        onClick={() => setActiveCat(cat)}
                      >
                        {isAct && (
                          <motion.span
                            layoutId="catbg"
                            className="cat-pill-bg"
                            transition={SPRING}
                          />
                        )}
                        <span className="cat-pill-label tabular-nums">
                          <span>{label}</span>
                          <span className="cat-pill-count">{count}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Upgraded Filter, Sort & Grid/List View Mode Toolbar */}
              <div className="menu-controls-stack">
                <div className="taste-filter-bar" role="group" aria-label="Quick taste and prep filter">
                  {(
                    [
                      { id: 'all', label: 'All', Icon: Sparkles },
                      { id: 'bestseller', label: 'Bestsellers', Icon: Star },
                      { id: 'fast', label: 'Fast (≤4m)', Icon: Zap },
                      { id: 'mild', label: 'Mild', Icon: Leaf },
                      { id: 'spicy', label: 'Teekha', Icon: Flame },
                      {
                        id: 'fav',
                        label: `Saved (${favIds.length})`,
                        Icon: Heart,
                      },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <motion.button
                      key={id}
                      type="button"
                      data-testid={`menu-filter-${id}`}
                      aria-pressed={tasteFilter === id}
                      className={`taste-chip ${tasteFilter === id ? 'on' : ''}`}
                      whileTap={{ scale: 0.94 }}
                      transition={SPRING}
                      onClick={() => setTasteFilter(id)}
                    >
                      <Icon size={13} strokeWidth={2.3} aria-hidden="true" />
                      <span>{label}</span>
                    </motion.button>
                  ))}
                </div>

                <div className="menu-sort-view-bar">
                  <div className="menu-sort-pills" role="group" aria-label="Sort menu items">
                    {(
                      [
                        { id: 'popular', label: '★ Popular' },
                        { id: 'price-asc', label: '₹ Low → High' },
                        { id: 'price-desc', label: '₹ High → Low' },
                        { id: 'prep-asc', label: '⚡ Fastest' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`menu-sort-${s.id}`}
                        className={`menu-sort-chip ${menuSort === s.id ? 'on' : ''}`}
                        onClick={() => setMenuSort(s.id)}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <div className="menu-view-toggle" role="group" aria-label="Menu layout view">
                    <button
                      type="button"
                      data-testid="menu-view-grid"
                      aria-label="Grid view"
                      className={`menu-view-btn ${menuViewMode === 'grid' ? 'on' : ''}`}
                      onClick={() => setMenuViewMode('grid')}
                    >
                      <LayoutGrid size={14} strokeWidth={2.3} />
                    </button>
                    <button
                      type="button"
                      data-testid="menu-view-list"
                      aria-label="List view"
                      className={`menu-view-btn ${menuViewMode === 'list' ? 'on' : ''}`}
                      onClick={() => setMenuViewMode('list')}
                    >
                      <List size={14} strokeWidth={2.3} />
                    </button>
                  </div>
                </div>
              </div>

              <motion.div
                layout
                data-testid="guest-menu-list"
                className={`menu-list ${menuViewMode === 'grid' ? 'is-grid-mode' : 'is-list-mode'}`}
              >
                <AnimatePresence mode="popLayout">
                  {filteredMenu.length === 0 ? (
                    <motion.div
                      key="empty-search"
                      className="g-card empty-card"
                      style={{ gridColumn: '1 / -1' }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      <span className="empty-icon-circle" aria-hidden="true">
                        <Search size={24} strokeWidth={2.2} />
                      </span>
                      <p>Is filter mein koi dish nahi mili. Filter clear karke dekho!</p>
                      {(search || tasteFilter !== 'all' || activeCat !== 'ALL') && (
                        <button
                          type="button"
                          className="chip"
                          onClick={() => {
                            setSearch('');
                            setTasteFilter('all');
                            setActiveCat('ALL');
                          }}
                        >
                          Sabhi dishes dikhao
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    filteredMenu.map((item, index) => {
                      const qty = getQty(item.id);
                      const spice = spiceDots(item.spice);
                      const isBest = isBestsellerDish(item);
                      const isFav = favIds.includes(item.id);
                      const kcal = dishCaloriesEst(item);
                      return (
                        <motion.article
                          key={item.id}
                          layout
                          data-testid={`menu-dish-card-${item.id}`}
                          className={`menu-card ${isBest ? 'is-bestseller' : ''} ${
                            qty > 0 ? 'in-cart' : ''
                          }`}
                          {...getHoldBindProps(item)}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{
                            duration: 0.22,
                            delay: Math.min(index, 5) * 0.04,
                          }}
                        >
                          {/* Full-Bleed Appetizing Food Photo with Overlay Badges */}
                          <div className="menu-card-media">
                            <button
                              type="button"
                              className="menu-card-media-trigger"
                              onClick={() => openDishCustomizer(item)}
                              aria-label={`${item.name} customize aur details dekho`}
                            >
                              <DishThumb
                                img={item.img}
                                emoji={item.emoji}
                                alt={item.name}
                                itemId={item.id}
                                cat={item.cat}
                                className="menu-thumb"
                              />
                              <span className="menu-card-media-scrim" aria-hidden="true" />
                              <span className="menu-card-prep-overlay tabular-nums">
                                <Clock size={11} strokeWidth={2.5} aria-hidden="true" />
                                <span>~{item.prep}m · {kcal} kcal</span>
                              </span>
                            </button>

                            <div className="menu-card-badges">
                              <div className="menu-card-left-badges">
                                <span className="menu-veg-dot" title="Pure Veg" aria-hidden="true">
                                  <span />
                                </span>
                                {isBest && (
                                  <span className="menu-bestseller-pill">
                                    <Star size={10} strokeWidth={2.6} aria-hidden="true" />
                                    <span>Bestseller</span>
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                data-testid={`fav-btn-${item.id}`}
                                aria-label={
                                  isFav
                                    ? `Remove ${item.name} from favorites`
                                    : `Save ${item.name} to favorites`
                                }
                                aria-pressed={isFav}
                                className={`menu-fav-btn ${isFav ? 'is-fav' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFavoriteDish(item.id, item.name);
                                }}
                              >
                                <Heart
                                  size={13}
                                  strokeWidth={2.4}
                                  fill={isFav ? 'currentColor' : 'none'}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>

                          <div className="menu-card-body">
                            <button
                              type="button"
                              className="menu-card-main"
                              onClick={() => openDishCustomizer(item)}
                            >
                              <div className="menu-info">
                                <div className="menu-title-row">
                                  <span className="menu-name">{item.name}</span>
                                  {spice && <span className="menu-spice-tag">{spice}</span>}
                                </div>
                                <div className="menu-desc">{item.desc}</div>
                                <div className="menu-meta-unboxed">
                                  <span>{item.cat}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.section}</span>
                                </div>
                              </div>
                            </button>

                            <div className="menu-action">
                              <div className="menu-price-block">
                                <span className="menu-price tabular-nums">{fmt(item.price)}</span>
                                <button
                                  type="button"
                                  data-testid={`customize-btn-${item.id}`}
                                  className="menu-customize-link"
                                  onClick={() => openDishCustomizer(item)}
                                >
                                  <SlidersHorizontal size={11} strokeWidth={2.4} aria-hidden="true" />
                                  <span>Customize</span>
                                </button>
                              </div>

                              <AnimatePresence mode="popLayout" initial={false}>
                                {qty === 0 ? (
                                  <motion.button
                                    key="add-btn"
                                    type="button"
                                    className="add-outline-btn"
                                    aria-label={`Add ${item.name}`}
                                    initial={{ scale: 0.85, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.85, opacity: 0 }}
                                    transition={SPRING}
                                    whileTap={{ scale: 0.93 }}
                                    onClick={() => setItemQty(item.id, 1)}
                                  >
                                    + ADD
                                  </motion.button>
                                ) : (
                                  <motion.div
                                    key="qty-stepper"
                                    className="stepper"
                                    aria-label={`${item.name} quantity`}
                                    initial={{ scale: 0.85, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.85, opacity: 0 }}
                                    transition={SPRING}
                                  >
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      aria-label={`Remove one ${item.name}`}
                                      onClick={() => setItemQty(item.id, qty - 1)}
                                    >
                                      −
                                    </button>
                                    <motion.span
                                      key={qty}
                                      className="stepper-qty"
                                      initial={{ scale: 1.4 }}
                                      animate={{ scale: 1 }}
                                      transition={SPRING}
                                    >
                                      {qty}
                                    </motion.span>
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      aria-label={`Add one more ${item.name}`}
                                      onClick={() => setItemQty(item.id, qty + 1)}
                                    >
                                      +
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                        </motion.article>
                      );
                    })
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.div>
          )}

          {/* ============ MERA ORDER TAB ============ */}
          {tab === 'order' && (
            <motion.div
              key="tab-order"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {/* Pending Cart items right inside Mera order so selected dishes always show */}
              <AnimatePresence>
                {cart.length > 0 && (
                  <motion.section
                    key="pending-cart-card"
                    className="g-card pending-cart-card"
                    aria-label="Pending cart items"
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.96 }}
                    transition={SPRING}
                  >
                    <div className="tracker-head">
                      <span className="order-stage-pill" style={{ background: '#fef08a' }}>
                        <ShoppingBag size={13} strokeWidth={2.4} aria-hidden="true" />
                        <span>Cart Mein ({cartQty} items)</span>
                      </span>
                      <span className="tag-pill tag-warm">{fmt(cartTotal)}</span>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--mute)', marginTop: 4 }}>
                      Ye items abhi kitchen mein bheje nahi gaye hain · Est. prep ~{cartEta} min
                    </p>
                    <div className="order-line-list" style={{ marginTop: 10 }}>
                      {cart.map((l, idx) => {
                        const item = byId(l.itemId, state.menu);
                        return (
                          <div key={`${l.itemId}-${idx}`} className="order-line-row">
                            <span className="dish-inline-label">
                              <DishThumb
                                img={item.img}
                                emoji={item.emoji}
                                alt={item.name}
                                className="order-thumb"
                                size={30}
                                decorative
                              />
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span>
                                  {l.qty}× {formatLineTitle(l, state.menu)}
                                </span>
                                {l.note && (
                                  <span style={{ fontSize: 11, color: 'var(--brown)', fontWeight: 600 }}>
                                    {l.note}
                                  </span>
                                )}
                              </div>
                            </span>
                            <strong>{fmt(linePrice(l, state.menu))}</strong>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <motion.button
                        type="button"
                        className="btn big"
                        style={{ flex: 1 }}
                        whileTap={{ scale: 0.97 }}
                        transition={SPRING}
                        onClick={handlePlaceOrder}
                      >
                        <Send size={16} strokeWidth={2.3} aria-hidden="true" />
                        <span>Order bhejo · {fmt(cartTotal)}</span>
                      </motion.button>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {myActiveOrders.length === 0 && cart.length === 0 ? (
                <div className="g-card empty-card">
                  <span className="empty-icon-circle" aria-hidden="true">
                    <UtensilsCrossed size={24} strokeWidth={2.2} />
                  </span>
                  <p>Abhi koi active order nahi hai. Menu se apni pasand ki dish chuno!</p>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setTab('menu')}
                  >
                    Menu dekho
                  </button>
                </div>
              ) : (
                myActiveOrders.map((order) => {
                  const orderTable = order.table ?? table;
                  const waiterName = waiterOf(state, orderTable);
                  const info = getOrderProgressInfo(order, state.menu, now, waiterName);
                  const fill = orderFillPct(order, now, state.menu);
                  const stepIdx = STEP_ORDER.indexOf(order.status);
                  const isDone = order.status === 'ready' || order.status === 'served';

                  return (
                    <motion.section
                      key={order.id}
                      className={`g-card tracker-card is-${order.status}`}
                      initial={{ opacity: 0, scale: 0.95, y: 14 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={SPRING}
                    >
                      <div className="tracker-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className={`order-stage-pill is-${order.status}`}>
                            {info.badgeText}
                          </span>
                          <span className="tracker-id">Order #{shortId(order.id)}</span>
                        </div>
                        <span className="tag-pill tag-warm">
                          {fmt(orderTotal(order, state.menu))}
                        </span>
                      </div>

                      <h2 className="tracker-headline">{info.headline}</h2>

                      {/* Live status announcement callout */}
                      <div className={`order-status-callout is-${order.status}`} role="status">
                        {info.detailMessage}
                      </div>

                      <div className="tracker-glass-wrap">
                        <ChaiGlass fill={fill} done={isDone} />

                        {(order.status === 'new' || order.status === 'cooking') && (
                          <div className="order-eta-box">
                            <div className="tracker-countdown">{fmtMMSS(info.remainingSec)}</div>
                            <div className="tracker-countdown-label">
                              {info.remainingSec > 0
                                ? `~${info.remainingMin} min baaki (Total est. ${info.estMin} min)`
                                : 'Bas kuch hi pal mein ready hone wala hai!'}
                            </div>
                            <div className="order-eta-subrow">
                              <span className="dish-inline-label">
                                <Clock size={12} strokeWidth={2.2} aria-hidden="true" />
                                Order diya: <strong>{fmtClockTime(order.createdAt)}</strong>
                              </span>
                              <span className="dish-inline-label">
                                <Target size={12} strokeWidth={2.2} aria-hidden="true" />
                                Ready by: <strong>~{fmtClockTime(info.readyEtaAt)}</strong>
                              </span>
                            </div>
                            {order.status === 'cooking' && order.cookingAt && (
                              <div className="order-cooking-live">
                                <span className="live-dot" aria-hidden="true" />
                                Kitchen mein ban raha hai · {fmtMMSS(info.cookingElapsedSec)} se
                              </div>
                            )}
                          </div>
                        )}

                        {order.status === 'ready' && (
                          <div className="order-ready-alert">
                            <strong className="dish-inline-label">
                              <Sparkles size={15} strokeWidth={2.3} aria-hidden="true" />
                              <span>Aapka order ban kar taiyaar hai!</span>
                            </strong>
                            <span>
                              Waiter <strong>{waiterName}</strong> abhi Table {orderTable} par serve karne aa rahe hain
                              {order.readyAt ? ` · Ready at ${fmtClockTime(order.readyAt)}` : ''}
                            </span>
                          </div>
                        )}

                        {order.status === 'served' && (
                          <div className="order-served-alert">
                            <strong className="dish-inline-label">
                              <CheckCircle2 size={15} strokeWidth={2.3} aria-hidden="true" />
                              <span>Serve ho gaya!</span>
                            </strong>
                            <span>
                              {order.servedAt ? `Served at ${fmtClockTime(order.servedAt)}` : 'Enjoy your meal!'}
                              {info.totalDurationSec !== null
                                ? ` · Total time: ${Math.max(1, Math.round(info.totalDurationSec / 60))} min`
                                : ''}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Animated 4-segment progress bar */}
                      <div className="step-bar" aria-label={`Order status ${order.status}`}>
                        {STEP_ORDER.map((st, idx) => {
                          const isCurrent = idx === stepIdx;
                          const isPast = idx < stepIdx;
                          return (
                            <motion.div
                              key={st}
                              className={`step-seg ${isCurrent ? 'current' : isPast ? 'done' : ''}`}
                              animate={{ scaleY: isCurrent ? 1.6 : 1 }}
                              transition={SPRING}
                            />
                          );
                        })}
                      </div>

                      {/* Detailed 4-Step Timeline with live timestamps */}
                      <div className="order-timeline" aria-label="Order live timeline">
                        {info.steps.map((st) => (
                          <div key={st.key} className={`order-tl-step is-${st.state}`}>
                            <span className="order-tl-dot" aria-hidden="true">
                              {st.state === 'done' ? '✓' : st.state === 'current' ? '●' : ''}
                            </span>
                            <div className="order-tl-body">
                              <div className="order-tl-label">{st.label}</div>
                              <div className="order-tl-sub">
                                {st.at ? fmtClockTime(st.at) : st.sub}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Full Order Info Grid */}
                      <div className="order-info-grid">
                        <div className="order-info-cell">
                          <span className="order-info-k dish-inline-label">
                            <Armchair size={12} strokeWidth={2.3} aria-hidden="true" /> Table &amp; Waiter
                          </span>
                          <span className="order-info-v">Table {orderTable} · {waiterName}</span>
                        </div>
                        <div className="order-info-cell">
                          <span className="order-info-k dish-inline-label">
                            <User size={12} strokeWidth={2.3} aria-hidden="true" /> Customer
                          </span>
                          <span className="order-info-v">
                            {order.customer || guestProfile.name}
                            {(order.customerPhone || guestProfile.phone)
                              ? ` · ${order.customerPhone || guestProfile.phone}`
                              : ''}
                          </span>
                        </div>
                        <div className="order-info-cell">
                          <span className="order-info-k dish-inline-label">
                            <Clock size={12} strokeWidth={2.3} aria-hidden="true" /> Est. Prep Time
                          </span>
                          <span className="order-info-v">~{info.estMin} min ({info.itemCount} items)</span>
                        </div>
                        <div className="order-info-cell">
                          <span className="order-info-k dish-inline-label">
                            <Flame size={12} strokeWidth={2.3} aria-hidden="true" /> Kitchen Station
                          </span>
                          <span className="order-info-v">
                            {info.stations.length > 0 ? info.stations.join(' · ') : 'Main Kitchen'}
                          </span>
                        </div>
                      </div>

                      {/* Itemized Dish Breakdown with per-item prep times & 1-Tap Repeat */}
                      <div className="order-line-list">
                        {order.lines.map((l, idx) => {
                          const item = byId(l.itemId, state.menu);
                          return (
                            <div key={`${l.itemId}-${idx}`} className="order-line-row">
                              <div className="dish-inline-label" style={{ gap: 10 }}>
                                <DishThumb
                                  img={item.img}
                                  emoji={item.emoji}
                                  alt={item.name}
                                  className="order-thumb"
                                  size={34}
                                  decorative
                                />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  <span style={{ fontWeight: 700 }}>
                                    {l.qty}× {formatLineTitle(l, state.menu)}
                                  </span>
                                  {l.note && (
                                    <span style={{ fontSize: 11.5, color: 'var(--brown)', fontWeight: 600 }}>
                                      Taste: {l.note}
                                    </span>
                                  )}
                                  <span style={{ fontSize: 11.5, color: 'var(--mute)' }}>
                                    {item.section} · ~{item.prep} min prep
                                  </span>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <button
                                  type="button"
                                  className="order-repeat-chip"
                                  title={`Repeat ${item.name}`}
                                  onClick={() => {
                                    setCart((prev) => [
                                      ...prev,
                                      {
                                        itemId: l.itemId,
                                        qty: 1,
                                        size: l.size,
                                        ...(l.note ? { note: l.note } : {}),
                                      },
                                    ]);
                                    playAnimeSfx('add', { force: true });
                                    showSakugaToast(
                                      `1× ${formatLineTitle(l, state.menu)} cart mein repeat ho gaya!`,
                                      'green',
                                      'REPEAT!'
                                    );
                                  }}
                                >
                                  <RotateCcw size={11} strokeWidth={2.4} aria-hidden="true" />
                                  <span>+1</span>
                                </button>
                                <strong>{fmt(linePrice(l, state.menu))}</strong>
                              </div>
                            </div>
                          );
                        })}
                        <div className="order-line-row order-line-total">
                          <span>Total ({info.itemCount} items)</span>
                          <strong>{fmt(orderTotal(order, state.menu))}</strong>
                        </div>
                      </div>
                    </motion.section>
                  );
                })
              )}

              {/* Recent Paid Orders so completed orders stay visible in Mera order for the same phone number */}
              {myPastOrders.length > 0 && (
                <section className="g-card" aria-label="Paid orders history" data-testid="past-orders-history-card">
                  <div className="tracker-head" style={{ marginBottom: 8 }}>
                    <h3 className="icon-heading" style={{ fontSize: 17 }}>
                      <CheckCircle2 size={17} strokeWidth={2.3} color="var(--green)" aria-hidden="true" />
                      <span>
                        Aapke Purane Orders · {guestProfile.phone} ({myPastOrders.length})
                      </span>
                    </h3>
                    {lastPaid && (
                      <button
                        type="button"
                        className="guest-wifi-copy-btn"
                        onClick={() => setTab('bill')}
                      >
                        <Receipt size={13} strokeWidth={2.2} aria-hidden="true" />
                        <span>Receipt dekho</span>
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {myPastOrders.map((po) => (
                      <div key={po.id} className="past-order-item">
                        <div className="past-order-top">
                          <span>
                            <strong>Order #{shortId(po.id)}</strong>
                            {po.table ? ` · Table ${po.table}` : ''}
                            {' · '}
                            {fmtClockTime(po.paidAt ?? po.createdAt)}
                          </span>
                          <span className="tag-pill tag-green">
                            <Check size={12} strokeWidth={2.6} aria-hidden="true" /> Paid{po.method ? ` (${po.method})` : ''} · {fmt(orderTotal(po, state.menu))}
                          </span>
                        </div>
                        <div className="past-order-bottom-row">
                          <div className="past-order-lines">
                            {po.lines
                              .map((l) => `${l.qty}× ${formatLineTitle(l, state.menu)}`)
                              .join(', ')}
                          </div>
                          <button
                            type="button"
                            data-testid={`reorder-past-order-${po.id}`}
                            className="same-phone-reorder-btn"
                            onClick={() => handleReorderPastOrder(po)}
                          >
                            <RotateCcw size={12} strokeWidth={2.5} aria-hidden="true" />
                            <span>Dobara Order Karo</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Dynamic Admin-controlled WiFi Card */}
              <section className="g-card wifi-card" aria-label="Guest WiFi">
                <div style={{ minWidth: 0 }}>
                  <h3 className="icon-heading" style={{ fontSize: 17 }}>
                    <Wifi size={17} strokeWidth={2.3} color="var(--navy)" aria-hidden="true" />
                    <span>Free WiFi</span>
                  </h3>
                  <p style={{ fontSize: 12.5, color: 'var(--mute)' }}>
                    Khana aate-aate mast WiFi connect karo
                  </p>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <div className="wifi-creds">{state.wifi.name}</div>
                  <div className="wifi-creds" style={{ color: 'var(--brown)' }}>
                    {state.wifi.password ? `Pass: ${state.wifi.password}` : 'Open (No Password)'}
                  </div>
                  <button
                    type="button"
                    className="guest-wifi-copy-btn"
                    onClick={handleCopyWifiPass}
                  >
                    {copiedWifi ? (
                      <>
                        <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} strokeWidth={2.3} aria-hidden="true" />
                        <span>Copy Password</span>
                      </>
                    )}
                  </button>
                </div>
              </section>

              {/* Kuch chahiye? Waiter Call */}
              <section className="g-card" aria-labelledby="need-help-heading">
                <h3 id="need-help-heading" style={{ fontSize: 19 }}>
                  Kuch chahiye?
                </h3>
                <p style={{ fontSize: 13, color: 'var(--mute)', marginTop: 2 }}>
                  {waiterOf(state, table)} aapki table par aayenge
                </p>

                <div className="call-btn-wrap">
                  <span className="call-btn-ring" aria-hidden="true" />
                  <button
                    type="button"
                    className="btn big"
                    onClick={() => callWaiter(table, 'Waiter')}
                  >
                    <Bell size={17} strokeWidth={2.3} aria-hidden="true" />
                    <span>Waiter ko bulao</span>
                  </button>
                </div>

                <div className="chip-row">
                  <button
                    type="button"
                    className="chip"
                    onClick={() => callWaiter(table, 'Pani')}
                  >
                    <Droplets size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Pani</span>
                  </button>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => callWaiter(table, 'Napkin')}
                  >
                    <Layers size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Napkin</span>
                  </button>
                </div>

                {openCalls.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <span className="tag-pill tag-green">
                      <Check size={12} strokeWidth={2.6} aria-hidden="true" /> Waiter aa raha hu ({openCalls.map((c) => c.kind).join(', ')})
                    </span>
                  </div>
                )}
              </section>
            </motion.div>
          )}

          {/* ============ BILL TAB ============ */}
          {tab === 'bill' && (
            <motion.div
              key="tab-bill"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {myOrders.length > 0 && pendingPaymentReq ? (
                <motion.section
                  key="payment-pending-view"
                  data-testid="payment-pending-card"
                  className="g-card pay-pending-card"
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={SPRING}
                >
                  <div className="pay-pending-hero">
                    <div className="pay-pending-radar" aria-hidden="true">
                      <span className="pay-pending-ring" />
                      <span className="pay-pending-core">
                        <Clock size={26} strokeWidth={2.3} />
                      </span>
                    </div>
                    <span className="pay-pending-badge">
                      <Lock size={12} strokeWidth={2.5} aria-hidden="true" />
                      <span>ADMIN APPROVAL PENDING</span>
                    </span>
                    <h2 className="pay-pending-title">Payment Verification Chal Raha Hai</h2>
                    <p className="pay-pending-sub">
                      Aapne <strong>{fmt(pendingPaymentReq.amount)}</strong> ({pendingPaymentReq.method}) submit kar diya hai. Admin check kar raha hai ki payment receive hua ya nahi — approve hote hi receipt yahin live unlock ho jayegi!
                    </p>
                  </div>

                  <div className="pay-pending-summary">
                    <div className="bill-row">
                      <span>Table</span>
                      <strong>Table {table}</strong>
                    </div>
                    <div className="bill-row">
                      <span>Order ID</span>
                      <strong>
                        {pendingPaymentReq.orderIds.map((id) => `#${shortId(id)}`).join(', ')}
                      </strong>
                    </div>
                    <div className="bill-row">
                      <span>Payment Method</span>
                      <strong>{pendingPaymentReq.method}</strong>
                    </div>
                    {pendingPaymentReq.discount > 0 && (
                      <div className="bill-row" style={{ color: 'var(--green)' }}>
                        <span>Promo Discount</span>
                        <strong>-{fmt(pendingPaymentReq.discount)}</strong>
                      </div>
                    )}
                    {pendingPaymentReq.tip > 0 && (
                      <div className="bill-row">
                        <span>Tip</span>
                        <strong>{fmt(pendingPaymentReq.tip)}</strong>
                      </div>
                    )}
                    <div className="bill-row total">
                      <span>Submitted Amount</span>
                      <strong>{fmt(pendingPaymentReq.amount)}</strong>
                    </div>
                  </div>

                  <div className="pay-pending-lock-note">
                    <ShieldCheck size={16} strokeWidth={2.3} aria-hidden="true" />
                    <span>
                      Jab tak Admin &ldquo;Payment Received&rdquo; approve nahi karta, receipt lock rahegi. Page khula rakho — approval live sync hoga!
                    </span>
                  </div>

                  <div className="pay-pending-actions">
                    <button
                      type="button"
                      className="chip"
                      onClick={() => {
                        callWaiter(table, 'Bill');
                        showSakugaToast('Counter / Waiter ko reminder bhej diya gaya!', 'gold', 'TING!');
                      }}
                    >
                      <Bell size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Counter ko remind karo</span>
                    </button>
                    <button
                      type="button"
                      className="chip"
                      onClick={() => setTab('menu')}
                    >
                      <span>Menu dekho</span>
                    </button>
                  </div>
                </motion.section>
              ) : myOrders.length > 0 ? (
                <section className="g-card">
                  {rejectedPaymentReq && (
                    <motion.div
                      data-testid="payment-rejected-banner"
                      className="pay-rejected-banner"
                      role="alert"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={SPRING}
                    >
                      <AlertTriangle size={17} strokeWidth={2.3} aria-hidden="true" />
                      <div>
                        <strong>Payment confirm nahi ho paya</strong>
                        <p>
                          {rejectedPaymentReq.note ||
                            'Admin ne payment receive confirm nahi kiya. Kripya payment check karke dubara submit karein.'}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <h2 style={{ fontSize: 22 }}>Table {table} ka bill</h2>
                    <button
                      type="button"
                      className="chip"
                      onClick={() => callWaiter(table, 'Bill')}
                    >
                      <Receipt size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Waiter ko bulao</span>
                    </button>
                  </div>

                  {state.billReq[table] && (
                    <div style={{ marginBottom: 10 }}>
                      <span className="tag-pill tag-green">
                        <Check size={12} strokeWidth={2.6} aria-hidden="true" /> Waiter ko bill ke liye bol diya gaya hai
                      </span>
                    </div>
                  )}

                  {myOrders.map((order) => (
                    <div key={order.id} style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 12, color: 'var(--mute)', fontWeight: 700 }}>
                        Order #{shortId(order.id)}
                      </div>
                      {order.lines.map((l, idx) => (
                        <div key={`${l.itemId}-${idx}`} className="bill-row">
                          <span>
                            {l.qty}× {byId(l.itemId, state.menu).name}
                            {l.deal ? ' (Deal)' : ''}
                          </span>
                          <strong>{fmt(linePrice(l, state.menu))}</strong>
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="bill-row total">
                    <span>Subtotal</span>
                    <span>{fmt(myBillTotal)}</span>
                  </div>

                  {/* Admin-Customizable Promote & Get Discount Offers */}
                  {activePromos.length > 0 && (
                    <div className="bill-promo-box" aria-label="Promotion discount offers">
                      <div className="bill-promo-head">
                        <span className="dish-inline-label">
                          <Gift size={15} strokeWidth={2.3} aria-hidden="true" />
                          <span>Promote Karo &amp; Discount Pao</span>
                        </span>
                        {appliedDiscount > 0 && (
                          <span className="bill-promo-saved">-{fmt(appliedDiscount)} saved!</span>
                        )}
                      </div>
                      <div className="bill-promo-list">
                        {activePromos.map((p) => {
                          const calc = computeVerifiedPromoDiscount(
                            myBillTotal,
                            p,
                            completedPromoIds
                          );
                          const isApplied = selectedPromoId === p.id && calc.verified;
                          const isVerifying = verifyingPromoId === p.id;
                          const href = promoActionHref(p);
                          const targetLabel = promoTargetShortLabel(p);
                          return (
                            <div
                              key={p.id}
                              className={`bill-promo-item ${isApplied ? 'is-applied' : ''}`}
                            >
                              <div className="bill-promo-item-top">
                                <span className="bill-promo-tag">
                                  <PromoPlatformIcon platform={p.platform} size={13} />
                                  <span>{formatPromoBadge(p)}</span>
                                </span>
                                <strong className="bill-promo-title">{p.title}</strong>
                              </div>
                              <p className="bill-promo-desc">{p.description}</p>
                              {!calc.eligible && calc.reason && (
                                <div className="bill-promo-min">{calc.reason}</div>
                              )}
                              <div className="bill-promo-actions">
                                {isApplied ? (
                                  <div className="bill-promo-applied-row">
                                    <span className="bill-promo-applied-badge">
                                      <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                                      <span>
                                        Target Complete · Applied (-{fmt(calc.discount)})
                                      </span>
                                    </span>
                                    <div className="bill-promo-applied-links">
                                      {href && (
                                        <a
                                          href={href}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="bill-promo-link"
                                        >
                                          <span>{ PROMO_CTA[p.platform] }</span>
                                          <ExternalLink size={11} strokeWidth={2.3} aria-hidden="true" />
                                        </a>
                                      )}
                                      {paidParts === 0 && (
                                        <button
                                          type="button"
                                          className="bill-promo-unapply"
                                          onClick={() => setSelectedPromoId(null)}
                                        >
                                          Hatao
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ) : isVerifying ? (
                                  <div
                                    className="bill-promo-verifying"
                                    role="status"
                                    aria-live="polite"
                                  >
                                    <Sparkles size={13} strokeWidth={2.4} aria-hidden="true" />
                                    <span>Target khul gaya · Offer apply ho raha hai...</span>
                                  </div>
                                ) : calc.eligible && paidParts === 0 ? (
                                  href ? (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="bill-promo-target-btn"
                                      onClick={() =>
                                        handleTriggerPromoTarget(p, calc.potentialDiscount)
                                      }
                                    >
                                      <PromoPlatformIcon platform={p.platform} size={14} />
                                      <span>
                                        {targetLabel} · Apply (-{fmt(calc.potentialDiscount)})
                                      </span>
                                      <ExternalLink
                                        size={13}
                                        strokeWidth={2.4}
                                        aria-hidden="true"
                                      />
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      className="bill-promo-target-btn"
                                      onClick={() =>
                                        handleTriggerPromoTarget(p, calc.potentialDiscount)
                                      }
                                    >
                                      <PromoPlatformIcon platform={p.platform} size={14} />
                                      <span>
                                        {targetLabel} · Apply (-{fmt(calc.potentialDiscount)})
                                      </span>
                                    </button>
                                  )
                                ) : (
                                  <span className="bill-promo-locked">
                                    Min Bill {fmt(p.minBill)} par Unlock hoga
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <span className="field-label">
                    Bill split karo {paidParts > 0 ? `(${paidParts}/${splitParts} paid)` : ''}
                  </span>
                  <div className="chip-row" role="group" aria-label="Split bill">
                    {[1, 2, 3].map((p) => (
                      <button
                        key={p}
                        type="button"
                        disabled={paidParts > 0}
                        className={`chip ${splitParts === p ? 'on' : ''}`}
                        onClick={() => setSplitParts(p)}
                      >
                        {p === 1 ? '1 (Full)' : `${p} ways`}
                      </button>
                    ))}
                  </div>

                  <span className="field-label">Tip ({tipPct}%)</span>
                  <div className="chip-row" role="group" aria-label="Tip percentage">
                    {[0, 5, 10, 15].map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        className={`chip ${tipPct === tp ? 'on' : ''}`}
                        onClick={() => setTipPct(tp)}
                      >
                        {tp}%
                      </button>
                    ))}
                  </div>

                  <span className="field-label">Payment method</span>
                  <div className="chip-row" role="group" aria-label="Payment method">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        className={`chip ${method === pm ? 'on' : ''}`}
                        onClick={() => setMethod(pm)}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>

                  <div
                    style={{
                      marginTop: 14,
                      paddingTop: 10,
                      borderTop: '1px solid var(--line)',
                    }}
                  >
                    {appliedDiscount > 0 && selectedPromo && (
                      <div className="bill-row" style={{ color: 'var(--green)', fontWeight: 700 }}>
                        <span className="dish-inline-label">
                          <Gift size={14} strokeWidth={2.2} aria-hidden="true" />
                          <span>Promo ({selectedPromo.title})</span>
                        </span>
                        <span>-{fmt(appliedDiscount)}</span>
                      </div>
                    )}
                    <div className="bill-row">
                      <span>Tip ({tipPct}%)</span>
                      <span>{fmt(splitCalc.tip)}</span>
                    </div>
                    <div className="bill-row">
                      <span>Total + Tip</span>
                      <strong>{fmt(splitCalc.grand)}</strong>
                    </div>
                    {splitParts > 1 && (
                      <div className="bill-row">
                        <span>Per person ({splitParts} ways)</span>
                        <strong>{fmt(splitCalc.share)}</strong>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="guest-submit-payment-btn"
                    className="btn big"
                    style={{ marginTop: 12 }}
                    onClick={handlePayShare}
                  >
                    <Send size={15} strokeWidth={2.3} aria-hidden="true" />
                    <span>Pay {fmt(splitCalc.grand)} · Submit for Admin Approval</span>
                  </button>
                  <p className="pay-gate-hint">
                    <Lock size={12} strokeWidth={2.4} aria-hidden="true" />
                    <span>Admin payment receive confirm karke approve karega, uske baad thermal receipt milegi.</span>
                  </p>
                </section>
              ) : lastPaid ? (
                <motion.div
                  data-testid="guest-receipt-unlocked"
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={SPRING}
                >
                  <div className="pay-approved-ribbon">
                    <CheckCircle2 size={16} strokeWidth={2.5} aria-hidden="true" />
                    <span>Admin Approved · Payment Received — Aapka Bill Clear Ho Gaya!</span>
                  </div>

                  <GuestThankYouCard
                    receipt={lastPaid}
                    table={table}
                    guestName={guestProfile.name}
                    guestPhone={guestProfile.phone}
                    visits={guestLoyaltyLookup?.visits}
                    loyaltyPoints={guestLoyaltyLookup?.loyaltyPoints}
                    reviewSubmitted={reviewSentAt === lastPaid.at}
                    onExploreMenu={() => setTab('menu')}
                  />

                  <ReceiptPrinter
                    receipt={lastPaid}
                    table={table}
                    guestName={guestProfile.name}
                    guestPhone={guestProfile.phone}
                  />

                  <section className="g-card" style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        textAlign: 'left',
                      }}
                    >
                      <label htmlFor="receipt-email" className="field-label" style={{ marginTop: 0 }}>
                        Email receipt (optional)
                      </label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          id="receipt-email"
                          type="email"
                          className="text-input"
                          placeholder="aapka@email.com"
                          value={receiptEmail}
                          onChange={(e) => setReceiptEmail(e.target.value)}
                        />
                        <button
                          type="button"
                          className="chip on"
                          onClick={() => {
                            if (receiptEmail.trim()) {
                              setReceiptSentTo(receiptEmail.trim());
                            }
                          }}
                        >
                          Bhejo
                        </button>
                      </div>
                      {receiptSentTo && (
                        <p
                          style={{
                            marginTop: 6,
                            fontSize: 13,
                            fontWeight: 600,
                            color: 'var(--green)',
                          }}
                        >
                          Receipt {receiptSentTo} par bhej di gayi.
                        </p>
                      )}
                    </div>

                    {/* Star rating + review */}
                    <div
                      style={{
                        marginTop: 18,
                        paddingTop: 14,
                        borderTop: '1px solid var(--line)',
                      }}
                    >
                      {reviewSentAt === lastPaid.at ? (
                        <motion.div
                          data-testid="guest-review-thankyou-banner"
                          className="thankyou-review-sent-box"
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={SPRING}
                        >
                          <div className="thankyou-review-sent-badge">
                            <Sparkles size={14} strokeWidth={2.4} aria-hidden="true" />
                            <span>{stars}★ Feedback Received</span>
                          </div>
                          <h3>
                            Dil Se Shukriya, {guestProfile.name || 'Mehmaan'} Ji! 🙏
                          </h3>
                          <p>
                            Aapka pyar aur {stars}-star rating {state.brandName || BRAND} team ke liye sabse bada inaam hai. Agli baar jaldi milte hain!
                          </p>
                        </motion.div>
                      ) : (
                        <form onSubmit={handleSendReview}>
                          <h3 style={{ fontSize: 19 }}>
                            {guestProfile.name ? `${guestProfile.name.split(' ')[0]} Ji, ` : ''}Khana kaisa laga?
                          </h3>
                          <SakugaRating value={stars} onChange={setStars} />
                          <textarea
                            className="text-area"
                            rows={2}
                            placeholder="Kuch kehna chahoge? (optional)"
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                          />
                          <button
                            type="submit"
                            className="btn big"
                            style={{ marginTop: 10 }}
                          >
                            Review bhejo
                          </button>
                        </form>
                      )}
                    </div>
                  </section>
                </motion.div>
              ) : (
                <section className="g-card empty-card">
                  <span className="empty-icon-circle" aria-hidden="true">
                    <Receipt size={24} strokeWidth={2.2} />
                  </span>
                  <p>Bill khaali hai. Order karne ke baad yahan bill dikhega.</p>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => callWaiter(table, 'Bill')}
                  >
                    <Receipt size={14} strokeWidth={2.2} aria-hidden="true" />
                    <span>Waiter ko bulao</span>
                  </button>
                </section>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="guest-dev-footer" aria-label="Contact Developer">
          <DeveloperContactButton compact />
        </footer>
      </main>

      {/* Fixed bottom bar: Cart Bar + Floating Pill Dock */}
      <div className="guest-bottom">
        <AnimatePresence>
          {cartQty > 0 && (
            <motion.button
              type="button"
              className="cart-bar"
              initial={{ y: 70, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={SPRING}
              onClick={() => setCartOpen(true)}
            >
              <span className="cart-bar-left">
                <motion.span
                  key={cartQty}
                  className="cart-qty-badge tabular-nums"
                  initial={{ scale: 1.32 }}
                  animate={{ scale: 1 }}
                  transition={SPRING}
                >
                  <ShoppingBag size={13} strokeWidth={2.5} aria-hidden="true" />
                  <span>{cartQty}</span>
                </motion.span>
                <span className="cart-bar-copy">
                  <strong>Cart dekho</strong>
                  <span className="cart-bar-sub">Order bhejne ke liye tap karo</span>
                </span>
              </span>
              <span className="cart-bar-right">
                <span className="cart-bar-total tabular-nums">{fmt(cartTotal)}</span>
                <ArrowRight size={16} strokeWidth={2.6} aria-hidden="true" />
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        <nav className="bottom-nav" data-testid="guest-bottom-navbar" aria-label="Guest navigation">
          {(
            [
              { key: 'menu' as const, Icon: UtensilsCrossed, label: 'Menu', badge: 0, billTag: '' },
              {
                key: 'order' as const,
                Icon: Clock,
                label: 'Mera order',
                badge: myActiveOrders.length > 0 ? myActiveOrders.length : cartQty,
                billTag: '',
              },
              {
                key: 'bill' as const,
                Icon: Receipt,
                label: 'Bill',
                badge: 0,
                billTag: myBillTotal > 0 ? fmt(discountedSubtotal) : '',
              },
            ] as const
          ).map(({ key, Icon, label, badge, billTag }) => {
            const isAct = tab === key;
            return (
              <button
                key={key}
                type="button"
                className={`bottom-tab ${isAct ? 'active' : ''}`}
                aria-current={isAct ? 'page' : undefined}
                onClick={() => setTab(key)}
              >
                {isAct && (
                  <motion.span
                    layoutId="guestNavPill"
                    className="bottom-tab-pill-bg"
                    transition={SPRING}
                  />
                )}
                <span className="bottom-tab-inner">
                  <span className="bottom-tab-icon-wrap" aria-hidden="true">
                    <Icon size={18} strokeWidth={isAct ? 2.5 : 2.1} />
                    {badge > 0 && (
                      <span className="tab-badge tabular-nums">{badge}</span>
                    )}
                  </span>
                  <span className="bottom-tab-label">
                    {label}
                    {billTag && !isAct && (
                      <span className="bottom-tab-bill-mini tabular-nums"> · {billTag}</span>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Upgraded Item Detail & Customizer Sheet */}
      <AnimatePresence>
        {detailItem && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailItem(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={detailItem.name}
              data-testid="dish-customizer-sheet"
              className="sheet-panel dish-customizer-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-handle" />
              <div className="sheet-head">
                <div className="customizer-head-info">
                  <div className="customizer-head-badges">
                    <span className="menu-veg-dot" title="Pure Veg" aria-hidden="true">
                      <span />
                    </span>
                    <span className="customizer-kicker">{detailItem.cat} · {detailItem.section}</span>
                    {isBestsellerDish(detailItem) && (
                      <span className="menu-bestseller-pill">
                        <Star size={10} strokeWidth={2.6} aria-hidden="true" />
                        <span>Bestseller</span>
                      </span>
                    )}
                  </div>
                  <h2>{detailItem.name}</h2>
                </div>
                <div className="customizer-head-actions">
                  {(() => {
                    const isFav = favIds.includes(detailItem.id);
                    return (
                      <button
                        type="button"
                        data-testid={`fav-btn-${detailItem.id}`}
                        aria-label={
                          isFav
                            ? `Remove ${detailItem.name} from favorites`
                            : `Save ${detailItem.name} to favorites`
                        }
                        aria-pressed={isFav}
                        className={`sheet-fav-btn ${isFav ? 'is-fav' : ''}`}
                        onClick={() => toggleFavoriteDish(detailItem.id, detailItem.name)}
                      >
                        <Heart
                          size={15}
                          strokeWidth={2.3}
                          fill={isFav ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    className="sheet-close"
                    aria-label="Band karo"
                    onClick={() => setDetailItem(null)}
                  >
                    <X size={16} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="customizer-top-layout">
                <motion.div
                  className="item-sheet-hero"
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING}
                >
                  <DishThumb
                    img={detailItem.img}
                    emoji={detailItem.emoji}
                    alt={detailItem.name}
                    className="item-sheet-thumb"
                  />
                </motion.div>

                <div className="customizer-summary">
                  <p style={{ color: 'var(--mute)', fontSize: 13.5 }}>{detailItem.desc}</p>
                  <div className="item-sheet-tags">
                    <span className="tag-pill tag-warm">
                      <Clock size={12} strokeWidth={2.4} aria-hidden="true" /> ~{detailItem.prep} min
                    </span>
                    <span className="tag-pill tag-warm">
                      ~{dishCaloriesEst(detailItem)} kcal
                    </span>
                    <span className="tag-pill tag-warm">
                      {detailItem.spice > 0 ? spiceDots(detailItem.spice) : 'Mild'}
                    </span>
                    {detailItem.allergens.length > 0 ? (
                      detailItem.allergens.map((a) => (
                        <span key={a} className="tag-pill tag-red">
                          {a}
                        </span>
                      ))
                    ) : (
                      <span className="tag-pill tag-green">No Allergens</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Free Taste & Chutney Add-On Tags */}
              <div className="customizer-group">
                <span className="customizer-label">
                  Taste &amp; Chutney Customization (Free)
                </span>
                <div className="custom-tag-grid">
                  {customTagsForDish(detailItem).map((tag) => {
                    const isSelected = customTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        data-testid={`custom-tag-${tag}`}
                        className={`custom-tag-chip ${isSelected ? 'on' : ''}`}
                        onClick={() => {
                          setCustomTags((prev) =>
                            prev.includes(tag)
                              ? prev.filter((t) => t !== tag)
                              : [...prev, tag]
                          );
                        }}
                      >
                        {isSelected && <Check size={12} strokeWidth={2.6} aria-hidden="true" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Special Kitchen Instruction */}
              <div className="customizer-group">
                <label htmlFor="custom-chef-note" className="customizer-label">
                  Chef ke liye khaas note (optional)
                </label>
                <input
                  id="custom-chef-note"
                  type="text"
                  data-testid="custom-chef-note-input"
                  className="text-input"
                  placeholder="e.g. Bina pyaaz, extra garma-garam..."
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                />
              </div>

              {/* Smart Pairing Recommendation */}
              {(() => {
                const pair = dishPairingItem(detailItem, state.menu);
                if (!pair) return null;
                return (
                  <div className="smart-pairing-box" data-testid="smart-pairing-box">
                    <div className="smart-pairing-left">
                      <DishThumb
                        img={pair.img}
                        emoji={pair.emoji}
                        alt={pair.name}
                        className="smart-pairing-thumb"
                        size={36}
                      />
                      <div>
                        <span className="smart-pairing-kicker">PERFECT PAIRING</span>
                        <div className="smart-pairing-name">
                          Saath mein <strong>{pair.name}</strong> ({fmt(pair.price)})?
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="smart-pairing-add-btn"
                      className="chip on"
                      onClick={() => {
                        setItemQty(pair.id, getQty(pair.id) + 1);
                        playAnimeSfx('add', { force: true });
                        showSakugaToast(`${pair.name} saath mein add ho gaya!`, 'gold', 'PAIRED!');
                      }}
                    >
                      + Add {fmt(pair.price)}
                    </button>
                  </div>
                );
              })()}

              {(() => {
                const unitPrice = detailItem.price;
                return (
                  <div className="sheet-footer-row">
                    <div className="stepper" aria-label="Quantity">
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label="Kam karo"
                        onClick={() => setCustomQty((q) => Math.max(1, q - 1))}
                      >
                        <Minus size={14} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                      <motion.span
                        key={customQty}
                        className="stepper-qty"
                        initial={{ scale: 1.4 }}
                        animate={{ scale: 1 }}
                        transition={SPRING}
                      >
                        {customQty}
                      </motion.span>
                      <button
                        type="button"
                        className="stepper-btn"
                        aria-label="Badhao"
                        onClick={() => setCustomQty((q) => q + 1)}
                      >
                        <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      data-testid="customizer-submit-btn"
                      className="btn big"
                      onClick={handleApplyDishCustomization}
                    >
                      Add to Order · {fmt(unitPrice * customQty)}
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Sheet */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Aapka order"
              className="sheet-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-handle" />
              <div className="sheet-head">
                <h2 className="icon-heading">
                  <ShoppingBag size={20} strokeWidth={2.3} aria-hidden="true" />
                  <span>Aapka order</span>
                </h2>
                <button
                  type="button"
                  className="sheet-close"
                  aria-label="Cart band karo"
                  onClick={() => setCartOpen(false)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              {cart.length === 0 ? (
                <p style={{ color: 'var(--mute)', padding: '16px 0' }}>Cart khaali hai.</p>
              ) : (
                <>
                  <div className="cart-lines">
                    {cart.map((line, idx) => {
                      const item = byId(line.itemId, state.menu);
                      return (
                        <div key={`${line.itemId}-${line.size}-${line.deal ? 'd' : 'r'}-${idx}`} className="cart-line">
                          <div className="dish-inline-label" style={{ minWidth: 0, flex: 1, gap: 10 }}>
                            <DishThumb
                              img={item.img}
                              emoji={item.emoji}
                              alt={item.name}
                              className="cart-thumb"
                              size={40}
                              decorative
                            />
                            <div style={{ minWidth: 0 }}>
                              <div className="cart-line-name">
                                {formatLineTitle(line, state.menu)}
                              </div>
                              {line.note && (
                                <div className="cart-line-note">
                                  {line.note}
                                </div>
                              )}
                              <div className="cart-line-sub tabular-nums">
                                {fmt(linePrice(line, state.menu))} · ~{item.prep}m prep
                              </div>
                            </div>
                          </div>
                          <div className="cart-line-controls">
                            <div className="stepper" aria-label={`${item.name} quantity`}>
                              <button
                                type="button"
                                className="stepper-btn"
                                aria-label={`Remove one ${item.name}`}
                                onClick={() => updateCartIndexQty(idx, -1)}
                              >
                                <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                              </button>
                              <span className="stepper-qty tabular-nums">{line.qty}</span>
                              <button
                                type="button"
                                className="stepper-btn"
                                aria-label={`Add one more ${item.name}`}
                                onClick={() => updateCartIndexQty(idx, 1)}
                              >
                                <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              className="cart-remove-btn"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => removeCartIndex(idx)}
                            >
                              <X size={13} strokeWidth={2.4} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {showDeal && (
                    <div className="deal-upsell">
                      <span className="dish-inline-label">
                        <Sparkles size={15} strokeWidth={2.3} color="var(--gold)" aria-hidden="true" />
                        <span>Saath mein Masala Chai sirf {fmt(DEAL_PRICE)} mein?</span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={addDealChai}
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="cart-summary">
                    <span style={{ fontWeight: 700, fontSize: 16 }}>Total ({cartQty} items)</span>
                    <strong className="tabular-nums" style={{ fontFamily: 'var(--f-d)', fontSize: 22 }}>
                      {fmt(cartTotal)}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span className="cart-eta-note dish-inline-label" style={{ marginBottom: 0 }}>
                      <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Aane mein ~{cartEta} min</span>
                    </span>
                    <button
                      type="button"
                      className="chip"
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      onClick={() => setCart([])}
                    >
                      Clear cart
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn big"
                    onClick={handlePlaceOrder}
                  >
                    <Send size={16} strokeWidth={2.3} aria-hidden="true" />
                    <span>Order bhejo · {fmt(cartTotal)}</span>
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Waiter & Help Sheet (accessible from any Guest tab!) */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHelpOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Quick Waiter Help"
              className="sheet-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-handle" />
              <div className="sheet-head">
                <h2 className="icon-heading">
                  <Bell size={20} strokeWidth={2.3} aria-hidden="true" />
                  <span>Table {table} Help</span>
                </h2>
                <button
                  type="button"
                  className="sheet-close"
                  aria-label="Band karo"
                  onClick={() => setHelpOpen(false)}
                >
                  <X size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>
              <p style={{ color: 'var(--mute)', fontSize: 13.5, marginBottom: 14 }}>
                {waiterOf(state, table)} aapki table par turant aayenge. Kya chahiye?
              </p>

              <div className="quick-help-grid">
                {(
                  [
                    { kind: 'Waiter', Icon: UserCheck, label: 'Waiter Bulao' },
                    { kind: 'Pani', Icon: Droplets, label: 'Pani Chahiye' },
                    { kind: 'Napkin', Icon: Layers, label: 'Napkin / Tissue' },
                    { kind: 'Bill', Icon: Receipt, label: 'Bill Le Aao' },
                  ] as const
                ).map(({ kind, Icon, label }, idx) => (
                  <motion.button
                    key={kind}
                    type="button"
                    className="quick-help-card"
                    initial={{ opacity: 0, y: 12, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...SPRING, delay: 0.04 + idx * 0.04 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      callWaiter(table, kind);
                      showSakugaToast(
                        `${waiterOf(state, table)} ko "${kind}" request bhej di gayi!`,
                        'green',
                        'SENT!'
                      );
                      setHelpOpen(false);
                    }}
                  >
                    <span className="quick-help-icon-badge" aria-hidden="true">
                      <Icon size={22} strokeWidth={2.2} />
                    </span>
                    <span>{label}</span>
                  </motion.button>
                ))}
              </div>

              {openCalls.length > 0 && (
                <div style={{ marginTop: 14, textAlign: 'center' }}>
                  <span className="tag-pill tag-green">
                    <Check size={12} strokeWidth={2.6} aria-hidden="true" /> Active request: {openCalls.map((c) => c.kind).join(', ')}
                  </span>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <TableQrSheet
        tableNum={qrModalTable}
        waiterName={qrModalTable ? waiterOf(state, qrModalTable) : undefined}
        onClose={() => setQrModalTable(null)}
      />

      {/* Past Orders / Purane Orders Modal Sheet */}
      <AnimatePresence>
        {pastOrdersOpen && (
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPastOrdersOpen(false)}
          >
            <motion.div
              className="sheet-panel past-orders-sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Past Orders / Purane Orders"
              data-testid="past-orders-sheet"
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              transition={SPRING}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sheet-head past-orders-sheet-head">
                <div>
                  <span className="past-orders-kicker">ORDER HISTORY</span>
                  <h3>Past Orders / Purane Orders</h3>
                </div>
                <button
                  type="button"
                  className="sheet-close-btn"
                  aria-label="Close Past Orders"
                  onClick={() => setPastOrdersOpen(false)}
                >
                  <X size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              <div className="past-orders-sheet-body">
                {myActiveOrders.length === 0 && myPastOrders.length === 0 ? (
                  <div className="past-orders-empty" data-testid="past-orders-empty-state">
                    <div className="past-orders-empty-icon" aria-hidden="true">
                      <Receipt size={34} strokeWidth={2} />
                    </div>
                    <h4>Abhi koi purana order nahi hai</h4>
                    <p>
                      Aap jab bhi {state.brandName || BRAND} se order karenge, aapki poori order
                      history (Order ID, items, quantity, table number aur bill) yahan dikhegi.
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setPastOrdersOpen(false)}
                    >
                      Menu Dekho &amp; Order Karo
                    </button>
                  </div>
                ) : (
                  <div className="past-orders-list">
                    {[...myActiveOrders, ...myPastOrders].map((ord) => {
                      const total = orderTotal(ord, state.menu);
                      const dtStr = new Date(ord.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const statusLabel = ord.paid
                        ? 'Paid & Completed'
                        : ord.status === 'served'
                        ? 'Served'
                        : ord.status === 'ready'
                        ? 'Ready'
                        : ord.status === 'cooking'
                        ? 'Cooking'
                        : 'Order Placed';
                      const tableNum = ord.table ?? 0;

                      return (
                        <article
                          key={ord.id}
                          className="past-order-card"
                          data-testid={`past-order-card-${ord.id}`}
                        >
                          <div className="past-order-card-head">
                            <div className="past-order-id-wrap">
                              <strong className="tabular-nums">Order #{shortId(ord.id)}</strong>
                              <span className="past-order-date tabular-nums">{dtStr}</span>
                            </div>
                            <span className={`past-order-status ${ord.paid ? 'is-paid' : 'is-live'}`}>
                              {statusLabel}
                            </span>
                          </div>
                          <div className="past-order-meta-row tabular-nums">
                            <span>
                              {tableNum > 0 ? `Table ${tableNum}` : 'Counter / Takeaway'}
                            </span>
                            <strong>{fmt(total)}</strong>
                          </div>
                          <ul className="past-order-items-ul">
                            {ord.lines.map((l, idx) => (
                              <li key={`${ord.id}-${l.itemId}-${idx}`} className="past-order-item-li">
                                <span>
                                  <strong className="tabular-nums">{l.qty}×</strong>{' '}
                                  {formatLineTitle(l, state.menu)}
                                </span>
                                <span className="tabular-nums">{fmt(linePrice(l, state.menu))}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="past-order-card-foot">
                            <button
                              type="button"
                              className="same-phone-reorder-btn"
                              onClick={() => {
                                handleReorderPastOrder(ord);
                                setPastOrdersOpen(false);
                              }}
                            >
                              <RotateCcw size={13} strokeWidth={2.4} aria-hidden="true" />
                              <span>Dobara Order Karo</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DishHoldZoomOverlay dish={zoomedDish} onRelease={releaseHold} />
    </div>
  );
}

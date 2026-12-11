import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Copy,
  Download,
  Flame,
  KeyRound,
  LayoutGrid,
  Lock,
  Menu,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Sparkles,
  Unlock,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BRAND, catsOf, fmt, isBestsellerDish, type MenuItem } from '../data';
import {
  hasStoredAdminSession,
  lockStaffWorkspaceAccess,
  playChime,
  useStaffWorkspaceAccess,
  useStore,
  verifyStaffAccessCode,
} from '../store';
import { showSakugaToast } from '../sakuga';
import { buildMasterQrUrl, computeLandingSummary } from '../landingSummary';
import { FoodQr, renderFoodQrStandeePng } from '../components/FoodQr';
import DishHoldZoomOverlay, { useDishHoldZoom } from '../components/DishHoldZoomOverlay';
import {
  CountUp,
  DeveloperContactButton,
  Logo,
  SPRING,
  ThemeAndSoundControls,
} from '../ui';
import { buildDishImageAlt } from '../seo';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const HERO_FEAST_IMG = '/src/assets/images/panda_momo_hero_feast_1795084063789.jpg';
const WORKSPACE_GUEST_IMG = '/src/assets/images/panda_momo_menu_banner_1795084064699.jpg';

const CAT_EMOJI_MAP: Record<string, string> = {
  'Momos & Pizza': '🥟',
  Chai: '🍵',
  Snacks: '🥪',
  'Maggi & Rolls': '🍜',
  Cold: '🧋',
  Meetha: '🍮',
};

function getCatEmoji(cat: string): string {
  return CAT_EMOJI_MAP[cat] ?? '🍽️';
}

export default function Landing() {
  const state = useStore();
  const hasStaffAccess = useStaffWorkspaceAccess();
  const isAdminSession = hasStoredAdminSession();
  const summary = useMemo(() => computeLandingSummary(state), [state]);
  const { zoomedDish, getHoldBindProps, releaseHold } = useDishHoldZoom();

  const availDishes = useMemo(
    () => state.menu.filter((item) => item.available),
    [state.menu]
  );

  const menuCategories = useMemo(
    () => ['all', ...catsOf(availDishes, true)],
    [availDishes]
  );

  const [activeCat, setActiveCat] = useState<string>('all');
  const filteredDishes = useMemo(() => {
    const list =
      activeCat === 'all'
        ? availDishes
        : availDishes.filter((item) => item.cat === activeCat);
    return list.length > 0 ? list : availDishes;
  }, [availDishes, activeCat]);

  // Hero Auto-Swipe Dish Carousel State
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroDir, setHeroDir] = useState<1 | -1>(1);
  const [heroPaused, setHeroPaused] = useState(false);
  const [failedDishImgs, setFailedDishImgs] = useState<Record<string, boolean>>({});

  // Full-Menu Auto-Swipe Carousel State
  const [deckIdx, setDeckIdx] = useState(0);
  const [autoSwipePaused, setAutoSwipePaused] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const swiperTrackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileNavOpen]);

  const safeHeroIdx = availDishes.length > 0 ? heroSlideIdx % availDishes.length : 0;
  const activeHeroDish: MenuItem | undefined = availDishes[safeHeroIdx];

  const safeDeckIdx = filteredDishes.length > 0 ? deckIdx % filteredDishes.length : 0;

  // Auto-advance Hero Dish every 3.2s
  useEffect(() => {
    if (heroPaused || availDishes.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroDir(1);
      setHeroSlideIdx((prev) => (prev + 1) % availDishes.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [heroPaused, availDishes.length]);

  // Auto-swipe Full-Menu Dish Carousel every 2.6s & scroll active card into view horizontally
  useEffect(() => {
    if (autoSwipePaused || filteredDishes.length <= 1) return;
    const timer = window.setInterval(() => {
      setDeckIdx((prev) => (prev + 1) % filteredDishes.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [autoSwipePaused, filteredDishes.length]);

  useEffect(() => {
    const track = swiperTrackRef.current;
    if (!track || filteredDishes.length === 0) return;
    const cardEl = track.querySelector<HTMLElement>(
      `[data-dish-slide-idx="${safeDeckIdx}"]`
    );
    if (!cardEl) return;
    const targetLeft =
      cardEl.offsetLeft - track.clientWidth / 2 + cardEl.clientWidth / 2;
    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [safeDeckIdx, filteredDishes.length]);

  function stepHeroSlide(delta: 1 | -1) {
    if (availDishes.length === 0) return;
    setHeroDir(delta);
    setHeroSlideIdx((prev) => (prev + delta + availDishes.length) % availDishes.length);
  }

  function stepDeckSlide(delta: 1 | -1) {
    if (filteredDishes.length === 0) return;
    setDeckIdx((prev) => (prev + delta + filteredDishes.length) % filteredDishes.length);
  }

  const masterQrUrl = useMemo(() => {
    if (typeof window === 'undefined') return '#/m';
    return buildMasterQrUrl(window.location.origin, window.location.pathname);
  }, []);

  const [copiedLink, setCopiedLink] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [staffCodeInput, setStaffCodeInput] = useState('');
  const [staffCodeErr, setStaffCodeErr] = useState('');

  function handleUnlockStaffCode(e: React.FormEvent) {
    e.preventDefault();
    const res = verifyStaffAccessCode(staffCodeInput, state);
    if (res.ok) {
      setStaffCodeErr('');
      setStaffCodeInput('');
      setCodeModalOpen(false);
      playChime(true);
      showSakugaToast(
        'Floor Map, Kitchen aur Reports unlock ho gaye!',
        'green',
        'UNLOCKED!'
      );
    } else {
      setStaffCodeErr(res.error);
    }
  }

  function handleLockStaffCode() {
    lockStaffWorkspaceAccess();
    showSakugaToast('Staff options lock ho gaye.', 'gold', 'LOCKED');
  }

  async function handleCopyMasterLink() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(masterQrUrl);
      copied = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = masterQrUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedLink(true);
      showSakugaToast('Single QR menu link copy ho gaya!', 'green', 'COPIED');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } else {
      showSakugaToast(`Scan URL: ${masterQrUrl}`, 'gold', 'LINK');
    }
  }

  const brandName = (state.brandName || BRAND).trim();

  async function handleDownloadMasterQr() {
    try {
      const dataUrl = await renderFoodQrStandeePng(
        masterQrUrl,
        brandName,
        'Scan for Menu & Table Order'
      );
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'panda-momo-food-qr.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showSakugaToast('Food-style Menu QR PNG download ho gaya!', 'green', 'SAVED');
    } catch {
      showSakugaToast('QR download karne mein issue aaya, phir try karo.', 'red', 'ERR');
    }
  }

  const secondaryWorkspaces = useMemo(
    () => [
      {
        href: '#/staff',
        kicker: 'Floor Operations',
        title: 'Waiter Floor Map',
        sub: 'Live table status grid, call alerts, WhatsApp delivery orders & fast table settlement.',
        meta: `${summary.freeTables} free · ${summary.openHelpCalls} help calls`,
      },
      {
        href: '#/kitchen',
        kicker: 'Prep Display',
        title: 'Kitchen Display (KDS)',
        sub: 'Station filter tabs, live prep countdowns, late alerts and 1-tap ready chime.',
        meta: `${summary.activeKitchenOrders} orders in queue · ~${summary.liveEtaMin} min`,
      },
      {
        href: '#/owner',
        kicker: 'Analytics',
        title: 'Owner Reports',
        sub: 'Hourly sales trend, best-selling momos & chai, staff speed leaderboard & low stock.',
        meta: `${summary.availableDishes} active items · Live ledger`,
      },
    ],
    [summary]
  );

  return (
    <div className="landing-page">
      {/* 3-Zone Editorial Top Bar */}
      <header className="landing-topbar">
        <div className="landing-topbar-inner">
          <a href="#/" className="landing-brand">
            <Logo size={34} />
            <span data-testid="landing-brand-name">{brandName}</span>
          </a>

          <nav className="landing-nav-links" aria-label="Primary navigation">
            <a href="#/m">Guest Menu</a>
            <a href="#/admin">Admin CRM</a>
            {hasStaffAccess ? (
              <>
                <a href="#/staff">Floor Map</a>
                <a href="#/kitchen">Kitchen</a>
                <a href="#/owner">Reports</a>
                {!isAdminSession && (
                  <button
                    type="button"
                    className="chip"
                    onClick={handleLockStaffCode}
                    title="Floor, Kitchen aur Reports options ko wapas chhupao"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                  >
                    <Lock size={12} strokeWidth={2.3} aria-hidden="true" />
                    <span>Lock Staff</span>
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setStaffCodeErr('');
                  setCodeModalOpen(true);
                }}
                aria-label="Enter Staff Unique Code"
                style={{ padding: '5px 11px', fontSize: 12.5 }}
              >
                <KeyRound size={13} strokeWidth={2.3} aria-hidden="true" />
                <span>Staff Code</span>
              </button>
            )}
          </nav>

          <div className="landing-topbar-right">
            <ThemeAndSoundControls />
            <a href="#/m" className="btn btn-sm landing-nav-cta">
              <UtensilsCrossed size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Open Menu</span>
              <ArrowRight size={14} strokeWidth={2.3} aria-hidden="true" />
            </a>
            <button
              type="button"
              className={`landing-mobile-menu-btn ${mobileNavOpen ? 'is-open' : ''}`}
              data-testid="landing-mobile-menu-btn"
              aria-label={mobileNavOpen ? 'Navigation menu band karo' : 'Navigation menu kholo'}
              aria-expanded={mobileNavOpen}
              aria-controls="landing-mobile-drawer"
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              {mobileNavOpen ? (
                <X size={20} strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Menu size={20} strokeWidth={2.4} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Responsive Mobile & Tablet Navigation Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <>
              <motion.div
                className="landing-mobile-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
              <motion.nav
                id="landing-mobile-drawer"
                data-testid="landing-mobile-drawer"
                className="landing-mobile-drawer"
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
              >
                <div className="landing-mobile-drawer-links">
                  <a
                    href="#/m"
                    className="landing-mobile-link"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <UtensilsCrossed size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>Guest Menu</span>
                    <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                  </a>
                  <a
                    href="#/admin"
                    className="landing-mobile-link"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <ShieldCheck size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>Admin CRM</span>
                    <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                  </a>

                  {hasStaffAccess ? (
                    <>
                      <a
                        href="#/staff"
                        className="landing-mobile-link"
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <LayoutGrid size={17} strokeWidth={2.2} aria-hidden="true" />
                        <span>Floor Map</span>
                        <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                      </a>
                      <a
                        href="#/kitchen"
                        className="landing-mobile-link"
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <Flame size={17} strokeWidth={2.2} aria-hidden="true" />
                        <span>Kitchen Display</span>
                        <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                      </a>
                      <a
                        href="#/owner"
                        className="landing-mobile-link"
                        onClick={() => setMobileNavOpen(false)}
                      >
                        <BarChart3 size={17} strokeWidth={2.2} aria-hidden="true" />
                        <span>Owner Reports</span>
                        <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                      </a>
                      {!isAdminSession && (
                        <button
                          type="button"
                          className="landing-mobile-link is-action"
                          onClick={() => {
                            setMobileNavOpen(false);
                            handleLockStaffCode();
                          }}
                        >
                          <Lock size={17} strokeWidth={2.2} aria-hidden="true" />
                          <span>Lock Staff Access</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      className="landing-mobile-link is-action"
                      onClick={() => {
                        setMobileNavOpen(false);
                        setStaffCodeErr('');
                        setCodeModalOpen(true);
                      }}
                    >
                      <KeyRound size={17} strokeWidth={2.2} aria-hidden="true" />
                      <span>Staff Code</span>
                      <ArrowRight size={15} strokeWidth={2.2} className="landing-mobile-link-arrow" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="landing-mobile-drawer-footer">
                  <a
                    href="#/m"
                    className="btn big landing-mobile-drawer-cta"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <UtensilsCrossed size={16} strokeWidth={2.3} aria-hidden="true" />
                    <span>Open Guest Menu</span>
                    <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                  </a>
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </header>

      <main className="landing-body">
        {/* 2-Column Editorial Split Hero */}
        <section className="landing-hero-split" aria-label="Panda Momo overview">
          <div className="landing-hero-copy">
            <motion.span
              className="landing-kicker"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: EASE_OUT }}
            >
              <span className="landing-kicker-dot" aria-hidden="true" />
              <span>Chaipanda Rajnagar · {brandName} · Digital Restro</span>
            </motion.span>
            <motion.h1
              className="landing-title"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.04, ease: EASE_OUT }}
            >
              Har table par garma-garam swad, ek single QR ke saath.
            </motion.h1>
            <motion.p
              className="landing-pitch"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.08, ease: EASE_OUT }}
            >
              {brandName} (Chaipanda Rajnagar) — Rajnagar Viral Restaurant &amp; Digital Restro by
              Risabh Chai Panda. Universal QR scan karo, khaali table chuno aur live kitchen
              countdown ke saath garma-garam momos aur kulhad chai order karo.
            </motion.p>

            <motion.div
              className="landing-hero-highlights"
              aria-label="Key restaurant features"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, delay: 0.1, ease: EASE_OUT }}
            >
              <span className="landing-feature-chip">
                <QrCode size={13} strokeWidth={2.3} aria-hidden="true" />
                <span>1-Tap QR Table Check-In</span>
              </span>
              <span className="landing-feature-chip">
                <Flame size={13} strokeWidth={2.3} aria-hidden="true" />
                <span>Steaming Fresh Momos &amp; Chai</span>
              </span>
              <span className="landing-feature-chip">
                <Clock size={13} strokeWidth={2.3} aria-hidden="true" />
                <span>Live Kitchen Countdown</span>
              </span>
            </motion.div>

            <motion.div
              className="landing-hero-actions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, delay: 0.12, ease: EASE_OUT }}
            >
              <motion.a
                href="#/m"
                className="btn landing-cta-primary"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                <UtensilsCrossed size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Guest Menu Kholo</span>
                <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
              </motion.a>
              <motion.a
                href="#/admin"
                className="chip landing-cta-secondary"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Admin CRM</span>
              </motion.a>
            </motion.div>

            <motion.div
              className="landing-hero-metrics"
              aria-label="Live cafe snapshot"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.16, ease: EASE_OUT }}
            >
              <div className="landing-metric landing-metric-gold">
                <strong className="tabular-nums">
                  <CountUp value={summary.availableDishes} />
                </strong>
                <span>Fresh Dishes</span>
              </div>
              <div className="landing-metric landing-metric-green">
                <strong className="tabular-nums">
                  <CountUp value={summary.freeTables} />/{summary.totalTables}
                </strong>
                <span>Free Tables Now</span>
              </div>
              <div className="landing-metric landing-metric-amber">
                <strong className="tabular-nums">
                  <CountUp value={summary.liveEtaMin} prefix="~" suffix=" min" />
                </strong>
                <span>Live Kitchen ETA</span>
              </div>
            </motion.div>
          </div>

          <motion.div
            className="landing-hero-media landing-hero-swiper-card"
            data-testid="landing-hero-dish-carousel"
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.08, ease: EASE_OUT }}
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
          >
            {/* Top floating status & controls bar */}
            <div className="landing-hero-slide-topbar">
              <div className="landing-hero-slide-badges">
                <span className="landing-hero-live-pill">
                  <span>
                    {activeHeroDish
                      ? `${getCatEmoji(activeHeroDish.cat)} ${activeHeroDish.cat || 'Signature'}`
                      : 'Steaming Fresh'}
                  </span>
                </span>
                {activeHeroDish && isBestsellerDish(activeHeroDish) && (
                  <span className="landing-hero-bestseller-pill">
                    <Flame size={11} strokeWidth={2.5} aria-hidden="true" />
                    <span>Bestseller</span>
                  </span>
                )}
              </div>

              <div className="landing-hero-nav-group">
                <button
                  type="button"
                  className="landing-hero-arrow-btn"
                  onClick={() => stepHeroSlide(-1)}
                  aria-label="Previous dish"
                >
                  <ChevronLeft size={15} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  className="landing-hero-arrow-btn"
                  onClick={() => stepHeroSlide(1)}
                  aria-label="Next dish"
                >
                  <ChevronRight size={15} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Auto-Swiping Dish Visual Frame */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeHeroDish ? activeHeroDish.id : 'fallback-hero'}
                className="landing-hero-slide-stage"
                initial={{ opacity: 0, x: heroDir * 44, scale: 1.03 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: heroDir * -44, scale: 0.98 }}
                transition={{ duration: 0.38, ease: EASE_OUT }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_e, info) => {
                  if (info.offset.x < -35) stepHeroSlide(1);
                  else if (info.offset.x > 35) stepHeroSlide(-1);
                }}
              >
                {activeHeroDish && activeHeroDish.img && !failedDishImgs[activeHeroDish.id] ? (
                  <img
                    src={activeHeroDish.img}
                    alt={buildDishImageAlt(activeHeroDish)}
                    width={640}
                    height={480}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedDishImgs((prev) => ({ ...prev, [activeHeroDish.id]: true }))
                    }
                  />
                ) : !heroImgFailed ? (
                  <img
                    src={HERO_FEAST_IMG}
                    alt="Steaming handcrafted momos in bamboo steamer with red chili chutney and kulhad masala chai at Panda Momo Chaipanda Rajnagar Digital Restro"
                    width={640}
                    height={480}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                  />
                ) : (
                  <div className="landing-hero-fallback">
                    <Logo size={72} />
                    <span>{brandName} · Steaming Fresh</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Bottom Dish Info Scrim + Price & Quick Order CTA */}
            <div className="landing-hero-scrim landing-hero-dish-scrim">
              <div className="landing-hero-dish-meta-row">
                <div className="landing-hero-dish-copy">
                  <span className="landing-hero-caption-title">
                    {activeHeroDish ? (
                      <>
                        {activeHeroDish.emoji} {activeHeroDish.name}
                      </>
                    ) : (
                      'Steamed Momos & Kulhad Chai'
                    )}
                  </span>
                  <span className="landing-hero-caption-sub">
                    {activeHeroDish
                      ? activeHeroDish.desc
                      : 'Freshly pleated to order · Served piping hot at your table'}
                  </span>
                </div>

                {activeHeroDish && (
                  <div className="landing-hero-dish-right">
                    <div className="landing-hero-price-pill tabular-nums">
                      {fmt(activeHeroDish.price)}
                    </div>
                    <span className="landing-hero-prep-tag tabular-nums">
                      <Clock size={11} strokeWidth={2.3} aria-hidden="true" /> ~{activeHeroDish.prep}m
                    </span>
                  </div>
                )}
              </div>

              {/* Clean Single-Row Progress Bar + Order CTA */}
              {availDishes.length > 1 && (
                <div className="landing-hero-dots-row">
                  <div className="landing-hero-progress-wrap" aria-label={`Dish ${safeHeroIdx + 1} of ${availDishes.length}`}>
                    <span className="landing-hero-step-label tabular-nums">
                      {safeHeroIdx + 1} / {availDishes.length}
                    </span>
                    <div className="landing-hero-progress-track" aria-hidden="true">
                      <span
                        className="landing-hero-progress-fill"
                        style={{
                          width: `${((safeHeroIdx + 1) / availDishes.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <a href="#/m" className="landing-hero-order-chip">
                    <span>Order Now</span>
                    <ArrowRight size={12} strokeWidth={2.5} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </section>

        {/* Automatic All-Dishes Swipe Showcase Section */}
        <section
          className="landing-section landing-dish-swiper-section"
          aria-labelledby="auto-dish-swiper-heading"
          data-testid="landing-auto-dish-swiper"
          onMouseEnter={() => setAutoSwipePaused(true)}
          onMouseLeave={() => setAutoSwipePaused(false)}
        >
          <div className="landing-section-head landing-swiper-head">
            <div>
              <span className="landing-swiper-kicker">
                <Sparkles size={12} strokeWidth={2.4} aria-hidden="true" />
                <span>AUTO-SWIPE LIVE MENU · {availDishes.length} FRESH DISHES</span>
              </span>
              <h2 id="auto-dish-swiper-heading">Garma-Garam Signature Dishes</h2>
              <p className="landing-section-sub">
                Saari dishes apne-aap swipe ho rahi hain — kisi bhi dish par tap karke direct Guest Menu me order lagayein, ya hold karke full-screen preview dekhein.
              </p>
            </div>

            <div className="landing-swiper-controls">
              <button
                type="button"
                className="chip landing-swiper-pause-btn"
                onClick={() => setAutoSwipePaused((p) => !p)}
                aria-label={autoSwipePaused ? 'Resume auto swipe' : 'Pause auto swipe'}
              >
                {autoSwipePaused ? (
                  <>
                    <Play size={13} strokeWidth={2.4} aria-hidden="true" />
                    <span>Auto-Swipe On</span>
                  </>
                ) : (
                  <>
                    <Pause size={13} strokeWidth={2.4} aria-hidden="true" />
                    <span>Auto-Swiping</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="landing-swiper-arrow"
                onClick={() => stepDeckSlide(-1)}
                aria-label="Swipe dishes left"
              >
                <ChevronLeft size={17} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                className="landing-swiper-arrow"
                onClick={() => stepDeckSlide(1)}
                aria-label="Swipe dishes right"
              >
                <ChevronRight size={17} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="landing-swiper-cats" role="tablist" aria-label="Filter auto-swiping dishes">
            {menuCategories.map((cat) => {
              const isAll = cat === 'all';
              const count = isAll
                ? availDishes.length
                : availDishes.filter((d) => d.cat === cat).length;
              const label = isAll ? 'All Dishes' : cat;
              const emoji = isAll ? '🍽️' : getCatEmoji(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCat === cat}
                  className={`cat-pill landing-swiper-cat-pill ${activeCat === cat ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveCat(cat);
                    setDeckIdx(0);
                  }}
                >
                  <span>{emoji}</span>
                  <span>{label}</span>
                  <span className="landing-swiper-cat-count tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Horizontal Auto-Swiping Snap Carousel Track */}
          <div className="landing-dish-track-viewport">
            <div
              ref={swiperTrackRef}
              className="landing-dish-track"
              role="region"
              aria-label="Auto-swiping menu dishes"
            >
              {filteredDishes.map((dish, idx) => {
                const isActive = idx === safeDeckIdx;
                const bestseller = isBestsellerDish(dish);
                const imgBroken = Boolean(failedDishImgs[dish.id]);
                return (
                  <motion.a
                    key={dish.id}
                    href="#/m"
                    data-dish-slide-idx={idx}
                    data-testid={`landing-dish-card-${dish.id}`}
                    className={`landing-dish-slide-card ${isActive ? 'is-spotlight' : ''}`}
                    {...getHoldBindProps(dish)}
                    onMouseEnter={() => setDeckIdx(idx)}
                    whileHover={{ y: -6 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING}
                  >
                    <div className="landing-dish-slide-media">
                      {dish.img && !imgBroken ? (
                        <img
                          src={dish.img}
                          alt={buildDishImageAlt(dish)}
                          width={340}
                          height={220}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedDishImgs((prev) => ({ ...prev, [dish.id]: true }))
                          }
                        />
                      ) : (
                        <div className="landing-dish-slide-emoji-fallback" aria-hidden="true">
                          <span>{dish.emoji}</span>
                        </div>
                      )}

                      <div className="landing-dish-slide-top-tags">
                        <span className="landing-dish-cat-tag">
                          {getCatEmoji(dish.cat)} {dish.cat}
                        </span>
                        {bestseller && (
                          <span className="landing-dish-hot-tag">
                            <Flame size={11} strokeWidth={2.5} aria-hidden="true" />
                            <span>Bestseller</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="landing-dish-slide-body">
                      <div className="landing-dish-slide-title-row">
                        <h3 className="landing-dish-slide-title">
                          <span>{dish.emoji}</span> {dish.name}
                        </h3>
                        <span className="landing-dish-inline-price tabular-nums">
                          {fmt(dish.price)}
                        </span>
                      </div>
                      <p className="landing-dish-slide-desc">{dish.desc}</p>

                      <div className="landing-dish-slide-foot">
                        <span className="landing-dish-prep-meta tabular-nums">
                          <Clock size={12} strokeWidth={2.3} aria-hidden="true" /> ~{dish.prep} min
                          {dish.spice ? ` · ${'🌶️'.repeat(dish.spice)}` : ''}
                        </span>
                        <span className="landing-dish-order-cta">
                          <span>Order</span>
                          <ArrowRight size={13} strokeWidth={2.5} aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </motion.a>
                );
              })}
            </div>
          </div>
        </section>

        {/* Single Master QR Standee Showcase */}
        <section aria-labelledby="single-qr-heading" className="landing-section">
          <div className="landing-section-head">
            <div>
              <h2 id="single-qr-heading">Single Cafe QR Code</h2>
              <p className="landing-section-sub">
                Poore cafe ke liye bas ek QR — scan karte hi guest naam, number aur apna table khud chunta hai.
              </p>
            </div>
          </div>

          <motion.div
            className="single-qr-showcase"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.14, ease: EASE_OUT }}
          >
            {/* Left: Food-Themed Cafe Menu QR Standee */}
            <div className="single-qr-standee single-qr-standee-food">
              <div className="standee-food-top">
                <span className="standee-food-kicker">
                  <QrCode size={12} strokeWidth={2.4} aria-hidden="true" /> STEAMED FRESH · MENU QR
                </span>
                <div className="standee-brand-head">
                  <Logo size={38} />
                  <div>
                    <div className="standee-brand-name">{brandName}</div>
                    <div className="standee-brand-sub">Scan for Menu &amp; Table Order</div>
                  </div>
                </div>
              </div>

              <motion.a
                href="#/m"
                className="standee-qr-link standee-qr-food-plate"
                aria-label="Open Universal Guest Menu QR"
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING}
              >
                <FoodQr
                  value={masterQrUrl}
                  size={212}
                  className="standee-qr-img"
                  label="Panda Momo Food-Style Menu QR Code"
                />
                <span className="standee-scan-beam" aria-hidden="true" />
              </motion.a>

              <div className="standee-food-strip" aria-hidden="true">
                <span>
                  <UtensilsCrossed size={12} strokeWidth={2.3} /> Momos
                </span>
                <span>·</span>
                <span>
                  <Coffee size={12} strokeWidth={2.3} /> Kulhad Chai
                </span>
                <span>·</span>
                <span>
                  <Flame size={12} strokeWidth={2.3} /> Chutney
                </span>
              </div>

              <div className="standee-hint">
                Camera point karo ya QR tap karke Check-In &amp; Menu kholo
              </div>

              <div className="standee-actions">
                <motion.button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleDownloadMasterQr}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING}
                >
                  <Download size={14} strokeWidth={2.3} aria-hidden="true" />
                  <span>Download Food QR PNG</span>
                </motion.button>
                <motion.button
                  type="button"
                  className="chip"
                  onClick={handleCopyMasterLink}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING}
                >
                  {copiedLink ? (
                    <>
                      <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} strokeWidth={2.2} aria-hidden="true" />
                      <span>Copy QR Link</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Right: 3-Step Flow + Live Table Availability */}
            <div className="single-qr-guide">
              <div className="single-qr-guide-head">
                <h3>Ek QR, Zero Confusion</h3>
                <p>
                  Alag-alag table stickers ki zaroorat nahi. Guests isi ek QR ko scan karke apni
                  current table choose aur change kar sakte hain.
                </p>
              </div>

              <ol className="single-qr-steps">
                {[
                  {
                    num: '01',
                    title: 'Scan the Single QR',
                    desc: 'Counter par ya har seat par yahi ek QR code rakhein — phone camera se direct khulta hai.',
                  },
                  {
                    num: '02',
                    title: 'Quick Name & Mobile Check-In',
                    desc: 'Har scan par guest ka naam aur number CRM me save hota hai, WiFi & promo offers ke saath.',
                  },
                  {
                    num: '03',
                    title: 'Pick Free Table & Track Live',
                    desc: 'Live floor status dekh kar table select karein, live prep timer dekhein aur animated bill receipt paayein.',
                  },
                ].map((step, idx) => (
                  <motion.li
                    key={step.num}
                    className="single-qr-step"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.24, delay: 0.16 + idx * 0.05, ease: EASE_OUT }}
                  >
                    <span className="step-num tabular-nums">{step.num}</span>
                    <div>
                      <div className="step-title">{step.title}</div>
                      <div className="step-desc">{step.desc}</div>
                    </div>
                  </motion.li>
                ))}
              </ol>

              <div className="single-qr-tables-bar">
                <div className="single-qr-tables-head">
                  <span className="tables-bar-title">Live Floor Snapshot</span>
                  <span className="tables-bar-summary tabular-nums">
                    {summary.freeTables} Free · {summary.busyTables} Occupied
                  </span>
                </div>
                <div className="tables-strip" aria-label="Quick table links">
                  {summary.tables.map((t, idx) => (
                    <motion.a
                      key={t.num}
                      href={`#/t/${t.num}`}
                      className={`table-strip-item ${t.isFree ? 'is-free' : 'is-busy'}`}
                      title={`Open Table ${t.num} (${t.isFree ? 'Free' : 'Occupied'})`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: 0.18 + idx * 0.02, ease: EASE_OUT }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <span className="table-strip-num tabular-nums">T{t.num}</span>
                      <span className="table-strip-state">
                        {t.isFree ? 'Free' : 'Busy'}
                      </span>
                    </motion.a>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Asymmetric Editorial Bento: Workspaces */}
        <section aria-labelledby="workspaces-heading" className="landing-section">
          <div className="landing-section-head">
            <div>
              <h2 id="workspaces-heading">Saare Workspaces</h2>
              <p className="landing-section-sub">
                Guest ordering se lekar kitchen display aur executive CRM tak — ek tap mein kholo.
              </p>
            </div>
          </div>

          <div className="bento-grid">
            {/* Featured 1: Guest Menu with visual food preview */}
            <motion.a
              href="#/m"
              className="bento-card bento-featured bento-guest"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, delay: 0.16, ease: EASE_OUT }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="bento-featured-copy">
                <span className="landing-card-tag">
                  <Sparkles size={12} strokeWidth={2.4} aria-hidden="true" /> Guest Experience
                </span>
                <span className="bento-title">Guest Menu &amp; QR Order</span>
                <span className="bento-desc">
                  Name &amp; phone check-in, live free/occupied table selector, social promo discounts,
                  countdown tracker aur animated thermal receipt.
                </span>
                <span className="bento-meta tabular-nums">
                  {summary.availableDishes} dishes · ~{summary.liveEtaMin} min avg prep
                </span>
                <span className="landing-card-arrow" aria-hidden="true">
                  Open Guest App <ArrowRight size={14} strokeWidth={2.3} />
                </span>
              </div>
              <div className="bento-featured-media">
                {!bannerImgFailed ? (
                  <img
                    src={WORKSPACE_GUEST_IMG}
                    alt="Steaming momos, samosa and spiced kulhad chai spread"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerImgFailed(true)}
                  />
                ) : (
                  <div className="bento-media-fallback">
                    <Logo size={48} />
                  </div>
                )}
              </div>
            </motion.a>

            {/* Featured 2: Admin CRM */}
            <motion.a
              href="#/admin"
              className="bento-card bento-featured bento-admin"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, delay: 0.2, ease: EASE_OUT }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="bento-featured-copy">
                <span className="landing-card-tag">
                  <ShieldCheck size={12} strokeWidth={2.4} aria-hidden="true" /> Management Console
                </span>
                <span className="bento-title">Admin CRM &amp; Controls</span>
                <span className="bento-desc">
                  Executive KPIs, 360° guest visit profiles, WhatsApp win-back campaigns, WiFi
                  credentials, custom promo discounts aur table management.
                </span>
                <span className="bento-meta tabular-nums">
                  {(state.customers || []).length} CRM guests · {(state.promos || []).filter((p) => p.active).length} active promos
                </span>
                <span className="landing-card-arrow" aria-hidden="true">
                  Open Admin CRM <ArrowRight size={14} strokeWidth={2.3} />
                </span>
              </div>
            </motion.a>

            {/* Row 2: 3 Operational Consoles — ONLY visible when unlocked via Admin Unique Code */}
            {hasStaffAccess ? (
              secondaryWorkspaces.map((ws, idx) => {
                const WsIcon =
                  ws.href === '#/staff'
                    ? LayoutGrid
                    : ws.href === '#/kitchen'
                    ? Flame
                    : BarChart3;
                return (
                  <motion.a
                    key={ws.href}
                    href={ws.href}
                    className="bento-card bento-ops"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: 0.1 + idx * 0.04, ease: EASE_OUT }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <span className="landing-card-tag">
                      <WsIcon size={12} strokeWidth={2.4} aria-hidden="true" /> {ws.kicker}
                    </span>
                    <span className="landing-card-title">{ws.title}</span>
                    <span className="landing-card-sub">{ws.sub}</span>
                    <span className="bento-ops-foot">
                      <span className="bento-meta tabular-nums">{ws.meta}</span>
                      <span className="landing-card-arrow" aria-hidden="true">
                        Open <ArrowRight size={13} strokeWidth={2.3} />
                      </span>
                    </span>
                  </motion.a>
                );
              })
            ) : (
              <motion.div
                className="bento-card landing-staff-lock-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: 0.22, ease: EASE_OUT }}
              >
                <div className="landing-staff-lock-info">
                  <div className="landing-staff-lock-icon" aria-hidden="true">
                    <KeyRound size={18} strokeWidth={2.3} />
                  </div>
                  <div className="landing-staff-lock-copy">
                    <div className="landing-staff-lock-title">
                      Staff Operations Locked (Unique Code Protected)
                    </div>
                    <div className="landing-staff-lock-sub">
                      Staff options dekhne ke liye Admin ka set kiya gaya Unique Code daalo.
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleUnlockStaffCode}
                  className="landing-staff-lock-form"
                >
                  <label htmlFor="landing-inline-staff-code" className="sr-only">
                    Staff Unique Access Code
                  </label>
                  <input
                    id="landing-inline-staff-code"
                    type="password"
                    className="input landing-staff-lock-input"
                    value={staffCodeInput}
                    onChange={(e) => {
                      setStaffCodeInput(e.target.value);
                      if (staffCodeErr) setStaffCodeErr('');
                    }}
                    placeholder="Enter Unique Code"
                    autoComplete="off"
                  />
                  <button type="submit" className="btn btn-sm landing-staff-lock-btn">
                    <Unlock size={14} strokeWidth={2.3} aria-hidden="true" />
                    <span>Unlock Staff</span>
                  </button>
                  {staffCodeErr && (
                    <span
                      role="alert"
                      className="landing-staff-lock-err"
                    >
                      {staffCodeErr}
                    </span>
                  )}
                </form>
              </motion.div>
            )}
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="landing-footer">
          <div className="landing-footer-left">
            <span className="landing-footer-brand">{brandName}</span>
            <span className="landing-footer-sep" aria-hidden="true">·</span>
            <span className="landing-footer-note">Single-QR Ordering &amp; Restaurant CRM</span>
          </div>
          <div className="landing-footer-actions">
            <DeveloperContactButton compact />
          </div>
        </footer>
      </main>

      {/* Staff Unique Code Modal (triggered from Top Navbar "Staff Code" button) */}
      <AnimatePresence>
        {codeModalOpen && !hasStaffAccess && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCodeModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="staff-code-modal-title"
              className="modal-sheet"
              style={{ maxWidth: 400 }}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <KeyRound size={18} strokeWidth={2.3} aria-hidden="true" />
                  <h3 id="staff-code-modal-title" style={{ margin: 0, fontSize: 18 }}>
                    Staff Unique Code
                  </h3>
                </div>
                <button
                  type="button"
                  className="chip"
                  onClick={() => setCodeModalOpen(false)}
                  aria-label="Close Staff Code dialog"
                  style={{ padding: '4px 8px' }}
                >
                  <X size={15} strokeWidth={2.3} aria-hidden="true" />
                </button>
              </div>

              <p style={{ fontSize: 13.5, opacity: 0.8, marginBottom: 14 }}>
                Admin CRM me jo Unique Code set kiya gaya hai, woh daal kar staff options unlock
                karo.
              </p>

              <form onSubmit={handleUnlockStaffCode} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label htmlFor="modal-staff-code-input" className="label">
                    Unique Access Code
                  </label>
                  <input
                    id="modal-staff-code-input"
                    type="password"
                    className="input"
                    value={staffCodeInput}
                    onChange={(e) => {
                      setStaffCodeInput(e.target.value);
                      if (staffCodeErr) setStaffCodeErr('');
                    }}
                    placeholder="Enter unique code"
                    autoFocus
                    autoComplete="off"
                  />
                </div>
                {staffCodeErr && (
                  <div
                    role="alert"
                    style={{
                      color: '#DC2626',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    {staffCodeErr}
                  </div>
                )}
                <button type="submit" className="btn big">
                  <Unlock size={16} strokeWidth={2.3} aria-hidden="true" />
                  <span>Unlock Staff Options</span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <DishHoldZoomOverlay dish={zoomedDish} onRelease={releaseHold} />
    </div>
  );
}

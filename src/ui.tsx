import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { animate, AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Github,
  Instagram,
  MessageCircle,
  Moon,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  attachSakugaCanvas,
  dismissSakugaToast,
  getToasts,
  resizeCanvas,
  showSakugaToast,
  subscribeToasts,
  triggerSakuga,
} from './sakuga';
import {
  playAnimeSfx,
  setAnimeSfxEnabled,
  setThemeMode,
  toggleThemeMode,
  useAnimeSfxEnabled,
  useThemeMode,
} from './themeAudio';
import {
  buildPwaInstallUrl,
  getApkInstallSteps,
  useOnlineStatus,
  usePWAInstall,
} from './pwaInstall';
import { BRAND } from './data';
import { useStore } from './store';
const FoodQr = lazy(() =>
  import('./components/FoodQr').then((m) => ({ default: m.FoodQr }))
);

export const SPRING = { type: 'spring' as const, stiffness: 380, damping: 32 };
export const SAKUGA_SPRING = { type: 'spring' as const, stiffness: 520, damping: 20, mass: 0.7 };

/** Single full-viewport canvas over the page for Sakuga VFX (idle when no effects). */
export function SakugaCanvas() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    attachSakugaCanvas(ref.current);
    const onResize = () => resizeCanvas();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      attachSakugaCanvas(null);
    };
  }, []);

  return <canvas ref={ref} className="sk-canvas" aria-hidden="true" />;
}

/** Anime-styled floating toast stack (<sakuga-toast> reference). */
export function SakugaToastHost() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts);

  return (
    <div className="sk-toast-host noprint" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            role="status"
            className={`sk-toast sk-toast-${t.tone}`}
            initial={{ y: -28, scale: 0.75, opacity: 0, rotate: -2 }}
            animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
            exit={{ y: -16, scale: 0.85, opacity: 0 }}
            transition={SAKUGA_SPRING}
          >
            <span className="sk-toast-sfx">{t.sfx}</span>
            <span className="sk-toast-msg">{t.message}</span>
            <button
              type="button"
              className="sk-toast-close"
              aria-label="Toast band karo"
              onClick={() => dismissSakugaToast(t.id)}
            >
              <X size={13} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Chunky ink-outlined anime toggle switch (<sakuga-toggle> reference). */
export function SakugaToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`sk-toggle ${checked ? 'on' : ''}`}
      onClick={(e) => {
        triggerSakuga(e.currentTarget, 'smoke', checked ? 'OFF!' : 'ON!');
        onChange(!checked);
      }}
    >
      <motion.span
        className="sk-toggle-knob"
        layout
        transition={SAKUGA_SPRING}
      />
    </button>
  );
}

/** Bold ink-outlined 5-star anime rating (<sakuga-rating> reference). */
export function SakugaRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (stars: number) => void;
}) {
  return (
    <div className="sk-rating" role="radiogroup" aria-label="Rating stars">
      {[1, 2, 3, 4, 5].map((st) => {
        const active = st <= value;
        return (
          <motion.button
            key={st}
            type="button"
            role="radio"
            aria-checked={st === value}
            aria-label={`${st} ${st === 1 ? 'star' : 'stars'}`}
            className={`sk-star-btn ${active ? 'on' : ''}`}
            whileHover={{ scale: 1.18, rotate: -6 }}
            whileTap={{ scale: 0.82 }}
            animate={{ scale: active ? [1.26, 1] : 1 }}
            transition={SAKUGA_SPRING}
            onClick={(e) => {
              onChange(st);
              triggerSakuga(e.currentTarget, 'star', st === 5 ? '5★!' : undefined);
            }}
          >
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path
                d="M18 3.5 L22.2 12.1 L31.6 13.4 L24.8 20 L26.4 29.4 L18 24.9 L9.6 29.4 L11.2 20 L4.4 13.4 L13.8 12.1 Z"
                fill={active ? '#FFB81C' : '#FFFFFF'}
                stroke="#1B1A4A"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
            </svg>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Cel-shaded ink-outlined progress bar (<sakuga-progress> reference). */
export function SakugaProgress({
  pct,
  tone = 'gold',
  label,
}: {
  pct: number;
  tone?: 'gold' | 'red' | 'green';
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div
      className="sk-progress"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <motion.div
        className={`sk-progress-fill sk-progress-${tone}`}
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={SPRING}
      />
    </div>
  );
}

/** Dish photo thumbnail with clean automatic fallback to emoji if URL is empty or fails to load. */
export function DishThumb({
  img,
  emoji,
  alt,
  className = '',
  size,
  decorative = false,
}: {
  img?: string;
  emoji?: string;
  alt: string;
  className?: string;
  size?: number;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [img]);

  const showImg = Boolean(img && img.trim()) && !failed;
  const dimStyle =
    typeof size === 'number'
      ? { width: size, height: size, minWidth: size, minHeight: size }
      : undefined;

  return (
    <span
      className={`dish-thumb-wrap ${className}`.trim()}
      style={dimStyle}
      aria-hidden={decorative ? 'true' : undefined}
    >
      {showImg ? (
        <img
          src={img}
          alt={decorative ? '' : `${alt} – Panda Momo & Chaipanda Rajnagar`}
          width={typeof size === 'number' ? size : 64}
          height={typeof size === 'number' ? size : 64}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="dish-thumb-emoji" aria-hidden="true">
          {emoji || '🍽️'}
        </span>
      )}
    </span>
  );
}

export function Logo({
  size = 48,
  logoOverride,
}: {
  size?: number;
  logoOverride?: string;
}) {
  const state = useStore();
  const activeLogo = (logoOverride !== undefined ? logoOverride : state.brandLogo || '').trim();
  const activeBrand = (state.brandName || BRAND).trim();
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [activeLogo]);

  if (activeLogo && !imgErr) {
    return (
      <span
        className="cp-logo cp-logo-custom"
        data-testid="custom-brand-logo"
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(8, Math.round(size * 0.28)),
        }}
      >
        <img
          src={activeLogo}
          alt={`${activeBrand} logo`}
          className="cp-logo-custom-img"
          width={size}
          height={size}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
        />
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="cp-logo"
      data-testid="default-panda-logo"
    >
      <rect width="48" height="48" rx="14" fill="#1B1A4A" />
      {/* Subtle gold halo behind panda */}
      <circle cx="24" cy="25" r="16" fill="#FFB81C" opacity="0.18" />
      {/* Panda ears */}
      <circle cx="13.5" cy="14.5" r="5.2" fill="#141338" stroke="#FFB81C" strokeWidth="1.8" />
      <circle cx="34.5" cy="14.5" r="5.2" fill="#141338" stroke="#FFB81C" strokeWidth="1.8" />
      {/* Panda head (steaming momo roundness) */}
      <ellipse cx="24" cy="25.5" rx="14.2" ry="12.6" fill="#FFFDF8" stroke="#FFB81C" strokeWidth="2" />
      {/* Eye patches */}
      <ellipse cx="18.2" cy="24.4" rx="3.4" ry="4" transform="rotate(-14 18.2 24.4)" fill="#1B1A4A" />
      <ellipse cx="29.8" cy="24.4" rx="3.4" ry="4" transform="rotate(14 29.8 24.4)" fill="#1B1A4A" />
      {/* Eye highlights */}
      <circle cx="19" cy="23.4" r="1.25" fill="#FFFFFF" />
      <circle cx="29" cy="23.4" r="1.25" fill="#FFFFFF" />
      {/* Rosy gold cheeks */}
      <ellipse cx="14.2" cy="28.6" rx="2.1" ry="1.2" fill="#FFB81C" opacity="0.85" />
      <ellipse cx="33.8" cy="28.6" rx="2.1" ry="1.2" fill="#FFB81C" opacity="0.85" />
      {/* Nose & happy smile */}
      <ellipse cx="24" cy="28.2" rx="2.3" ry="1.5" fill="#1B1A4A" />
      <path
        d="M21.2 31.2 C22.5 32.8, 25.5 32.8, 26.8 31.2"
        stroke="#1B1A4A"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Steaming gold wisps above head */}
      {[
        { x: 20, delay: 0 },
        { x: 24, delay: 0.45 },
        { x: 28, delay: 0.9 },
      ].map((s, idx) => (
        <motion.path
          key={idx}
          d={`M${s.x} 11.5 C${s.x - 1.5} 9.2, ${s.x + 1.5} 7.2, ${s.x} 5`}
          stroke="#FFB81C"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: [0, 0.95, 0], y: [3, -3.5] }}
          transition={{
            duration: 1.9,
            repeat: Infinity,
            delay: s.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </svg>
  );
}

export function ChaiGlass({
  fill,
  done = false,
}: {
  fill: number;
  done?: boolean;
}) {
  const clipId = useId();
  const clamped = Math.max(4, Math.min(100, fill));
  const topY = 46;
  const bottomY = 184;
  const liquidHeight = bottomY - topY;
  const targetY = bottomY - (clamped / 100) * liquidHeight;

  return (
    <svg
      width="160"
      height="220"
      viewBox="0 0 160 220"
      fill="none"
      role="img"
      aria-label={`Chai glass ${Math.round(clamped)}% bhar gaya`}
      className="cp-glass"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M34 46 H118 L106 184 H46 L34 46 Z" />
        </clipPath>
      </defs>

      <ellipse cx="76" cy="202" rx="44" ry="8" fill="#1B1A4A" opacity="0.12" />

      <AnimatePresence>
        {clamped > 60 && (
          <g>
            {[
              { x: 54, delay: 0 },
              { x: 76, delay: 0.45 },
              { x: 98, delay: 0.9 },
            ].map((s, idx) => (
              <motion.path
                key={idx}
                d={`M${s.x} 38 C${s.x - 6} 28, ${s.x + 6} 18, ${s.x} 8`}
                stroke="#8A5A33"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: [0, 0.85, 0], y: [8, -10] }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  delay: s.delay,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </g>
        )}
      </AnimatePresence>

      <path d="M34 46 H118 L106 184 H46 L34 46 Z" fill="#FFFBF1" />

      <g clipPath={`url(#${clipId})`}>
        <motion.g
          initial={{ y: bottomY }}
          animate={{ y: targetY }}
          transition={SPRING}
        >
          <rect x="20" y="6" width="120" height="190" fill="#B8742F" />
          <motion.path
            d="M0 8 Q 15 0, 30 8 T 60 8 T 90 8 T 120 8 T 150 8 T 180 8 T 210 8 T 240 8 L240 24 L0 24 Z"
            fill="#C98A3F"
            animate={{ x: [0, -60] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          />
        </motion.g>
      </g>

      <path
        d="M44 60 L51 168"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.35"
      />

      <path
        d="M115 74 C144 74, 144 134, 110 138"
        stroke="#1B1A4A"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      <path
        d="M32 46 H120 L107.5 185.5 C107.3 188 105.2 190 102.7 190 H49.3 C46.8 190 44.7 188 44.5 185.5 L32 46 Z"
        stroke="#1B1A4A"
        strokeWidth="5"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M28 46 H124"
        stroke="#1B1A4A"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {done && (
        <motion.path
          d="M58 118 L71 131 L97 101"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}
        />
      )}
    </svg>
  );
}

export function CountUp({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-IN');

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function PaidCheck() {
  return (
    <motion.div
      className="paid-check-wrap"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={SAKUGA_SPRING}
      aria-hidden="true"
    >
      <svg width="82" height="82" viewBox="0 0 82 82" fill="none">
        <circle cx="43" cy="43" r="35" fill="#B6B0FF" />
        <circle cx="39" cy="39" r="35" fill="#2E7D5B" stroke="#1B1A4A" strokeWidth="3.2" />
        <motion.path
          d="M23 40.5 L34 51.5 L55.5 28"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.18, ease: 'easeOut' }}
        />
      </svg>
    </motion.div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Haan, karo',
  danger = false,
  dark = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  dark?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            className={`confirm-box ${dark ? 'dark' : ''}`}
            initial={{ scale: 0.88, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0, y: 14 }}
            transition={SAKUGA_SPRING}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-dialog-title">{title}</h3>
            <p className="confirm-msg">{message}</p>
            <div className="confirm-actions">
              <button
                type="button"
                className={dark ? 'btn-ghost-dark' : 'chip'}
                onClick={onCancel}
              >
                Cancel
              </button>
              <button
                type="button"
                className={danger ? 'btn btn-danger' : 'btn'}
                onClick={onConfirm}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Glassmorphic In-App APK / PWA Install Button + Modal Guide. */
export function PWAInstallButton({
  compact = false,
  variant = 'pill',
  label,
}: {
  compact?: boolean;
  variant?: 'pill' | 'hero';
  label?: string;
}) {
  const { isInstallable, isInstalled, platform, triggerNativeInstall } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'desktop'>(() =>
    platform === 'ios' ? 'ios' : 'android'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  const installUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return 'https://ais-pre-mx3wpdl5uysyzskef2slxy-429441342401.asia-southeast1.run.app/';
    }
    return buildPwaInstallUrl(window.location.origin, window.location.pathname);
  }, []);

  // Automatically hide button when running as an installed standalone APK / PWA
  if (isInstalled) {
    return null;
  }

  const state = useStore();
  const brandName = (state.brandName || BRAND).trim();
  const steps = getApkInstallSteps(activeTab);

  async function handleInstallClick() {
    if (isInstallable) {
      const accepted = await triggerNativeInstall();
      if (accepted) {
        playAnimeSfx('fanfare', { force: true });
        showSakugaToast(`${brandName} APK / App install ho gaya!`, 'green', 'INSTALLED!');
        return;
      }
    }
    setOpen(true);
    playAnimeSfx('popOpen', { force: true });
  }

  function closeModal() {
    setOpen(false);
    playAnimeSfx('popClose', { force: true });
  }

  async function handleCopyInstallUrl() {
    try {
      await navigator.clipboard.writeText(installUrl);
    } catch {
      // Fallback ignored
    }
    setCopiedUrl(true);
    playAnimeSfx('confirm', { force: true });
    showSakugaToast('App Install Link copy ho gaya!', 'green', 'APK LINK!');
    window.setTimeout(() => setCopiedUrl(false), 2200);
  }

  const pwaBuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(installUrl)}`;

  return (
    <>
      <button
        type="button"
        className={
          variant === 'hero'
            ? 'chip landing-cta-secondary pwa-install-btn pwa-install-hero'
            : `pwa-install-btn ${compact ? 'is-compact' : ''}`
        }
        data-testid={variant === 'hero' ? 'pwa-install-hero-btn' : 'pwa-install-btn'}
        aria-label="Install Panda Momo APK App"
        title="Panda Momo Android APK / Mobile App Install Karo"
        onClick={handleInstallClick}
      >
        <Smartphone size={variant === 'hero' ? 15 : compact ? 13 : 14} strokeWidth={2.3} aria-hidden="true" />
        {!compact && <span>{label || (variant === 'hero' ? 'Install APK / App' : 'APK')}</span>}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="modal-backdrop apk-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeModal}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="apk-modal-title"
                  data-testid="apk-install-modal"
                  className="apk-modal glass-surface"
                  initial={{ scale: 0.88, opacity: 0, y: 16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.88, opacity: 0, y: 16 }}
                  transition={SAKUGA_SPRING}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="apk-modal-head">
                    <div className="apk-modal-brand">
                      <Logo size={38} />
                      <div>
                        <span className="apk-modal-kicker">ANDROID WEBAPK · IOS · PWA</span>
                        <h3 id="apk-modal-title" className="apk-modal-title">
                          Install {brandName} APK
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sheet-close dev-close-mini"
                      aria-label="APK installer band karo"
                      onClick={closeModal}
                    >
                      <X size={15} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="apk-platform-tabs" role="tablist" aria-label="Install platform">
                    {(
                      [
                        { id: 'android', label: 'Android APK' },
                        { id: 'ios', label: 'iPhone / iOS' },
                        { id: 'desktop', label: 'QR & .APK File' },
                      ] as Array<{ id: 'android' | 'ios' | 'desktop'; label: string }>
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        className={`apk-tab-btn ${activeTab === tab.id ? 'on' : ''}`}
                        onClick={() => {
                          setActiveTab(tab.id);
                          playAnimeSfx('tab');
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="apk-modal-body">
                    <div className="apk-qr-column">
                      <div className="apk-qr-plate">
                        <Suspense fallback={<div style={{ width: 146, height: 146 }} />}>
                          <FoodQr
                            value={installUrl}
                            size={146}
                            label="Scan to Install Panda Momo Mobile App"
                          />
                        </Suspense>
                      </div>
                      <span className="apk-qr-caption">
                        Phone camera se scan karke direct mobile app kholo
                      </span>
                    </div>

                    <div className="apk-steps-column">
                      {isInstallable && (
                        <button
                          type="button"
                          className="btn big apk-direct-btn"
                          onClick={async () => {
                            const ok = await triggerNativeInstall();
                            if (ok) {
                              playAnimeSfx('fanfare', { force: true });
                              showSakugaToast(`${brandName} APK install ho gaya!`, 'green', 'APK READY!');
                              setOpen(false);
                            }
                          }}
                        >
                          <Download size={16} strokeWidth={2.4} aria-hidden="true" />
                          <span>1-Tap Direct Install App</span>
                        </button>
                      )}

                      <ol className="apk-steps-list">
                        {steps.map((st) => (
                          <li key={st.num} className="apk-step-item">
                            <span className="apk-step-num tabular-nums">{st.num}</span>
                            <div>
                              <strong className="apk-step-title">{st.title}</strong>
                              <p className="apk-step-detail">{st.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="apk-modal-foot">
                    <button
                      type="button"
                      className="btn btn-sm"
                      data-testid="apk-copy-link-btn"
                      onClick={handleCopyInstallUrl}
                    >
                      {copiedUrl ? (
                        <>
                          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                          <span>App Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} strokeWidth={2.3} aria-hidden="true" />
                          <span>Copy App Install Link</span>
                        </>
                      )}
                    </button>

                    <a
                      href={pwaBuilderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chip apk-builder-link"
                    >
                      <Download size={14} strokeWidth={2.3} aria-hidden="true" />
                      <span>Build .APK Package</span>
                      <ExternalLink size={12} strokeWidth={2.3} aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

/** Non-intrusive Glassmorphic Offline Mode indicator banner. */
export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="pwa-offline-pill glass-surface noprint"
      role="status"
      aria-live="polite"
      data-testid="pwa-offline-indicator"
    >
      <WifiOff size={14} strokeWidth={2.4} aria-hidden="true" />
      <span>Offline Mode — Cached menu &amp; data active</span>
    </div>
  );
}

/** Compact Normal/Dark mode + Anime Touch SFX controls. */
export function ThemeAndSoundControls({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const theme = useThemeMode();
  const sfxOn = useAnimeSfxEnabled();
  const isDark = theme === 'dark';

  return (
    <div className={`mode-controls ${compact ? 'is-compact' : ''} ${className}`.trim()}>
      <PWAInstallButton compact={compact} />

      <button
        type="button"
        className={`theme-mode-btn ${isDark ? 'is-dark' : 'is-normal'}`}
        data-testid="theme-mode-toggle"
        aria-pressed={isDark}
        aria-label={isDark ? 'Switch to Normal Mode' : 'Switch to Dark Mode'}
        title={isDark ? 'Normal Mode lagao' : 'Dark Mode lagao'}
        onClick={() => {
          const next = toggleThemeMode(theme);
          setThemeMode(next);
          playAnimeSfx('tab');
        }}
      >
        {isDark ? (
          <Sun size={compact ? 13 : 14} strokeWidth={2.3} aria-hidden="true" />
        ) : (
          <Moon size={compact ? 13 : 14} strokeWidth={2.3} aria-hidden="true" />
        )}
        {!compact && <span>{isDark ? 'Normal' : 'Dark'}</span>}
      </button>

      <button
        type="button"
        className={`sfx-toggle-btn ${sfxOn ? 'is-on' : 'is-off'}`}
        data-testid="anime-sfx-toggle"
        aria-pressed={sfxOn}
        aria-label={sfxOn ? 'Mute anime touch sounds' : 'Enable anime touch sounds'}
        title={sfxOn ? 'Anime Touch Sound: ON' : 'Anime Touch Sound: OFF'}
        onClick={() => {
          const next = !sfxOn;
          setAnimeSfxEnabled(next);
          if (next) playAnimeSfx('add');
        }}
      >
        {sfxOn ? (
          <Volume2 size={compact ? 13 : 14} strokeWidth={2.3} aria-hidden="true" />
        ) : (
          <VolumeX size={compact ? 13 : 14} strokeWidth={2.3} aria-hidden="true" />
        )}
        {!compact && <span>{sfxOn ? 'SFX' : 'Mute'}</span>}
      </button>
    </div>
  );
}

const DEV_WHATSAPP = '9334208980';
const DEV_GITHUB = 'https://github.com/xarvind7';
const DEV_INSTAGRAM_HANDLE = '@xarvind07';
const DEV_INSTAGRAM_URL = 'https://instagram.com/xarvind07';

/** Compact Contact Developer button that opens a tiny floating Sci-Fi holographic popover near the button without covering the page. */
export function DeveloperContactButton({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'wa' | 'ig' | 'gh' | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  async function handleCopy(text: string, key: 'wa' | 'ig' | 'gh', label: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedKey(key);
    showSakugaToast(`${label} copy ho gaya!`, 'gold', 'COPIED!');
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
  }

  const rows: Array<{
    key: 'wa' | 'ig' | 'gh';
    Icon: typeof MessageCircle;
    label: string;
    value: string;
    copyVal: string;
    href: string;
    accent?: string;
  }> = [
    {
      key: 'wa',
      Icon: MessageCircle,
      label: 'WhatsApp',
      value: `+91 ${DEV_WHATSAPP}`,
      copyVal: DEV_WHATSAPP,
      href: `https://wa.me/91${DEV_WHATSAPP}`,
      accent: 'is-wa',
    },
    {
      key: 'ig',
      Icon: Instagram,
      label: 'Instagram',
      value: DEV_INSTAGRAM_HANDLE,
      copyVal: DEV_INSTAGRAM_HANDLE,
      href: DEV_INSTAGRAM_URL,
    },
    {
      key: 'gh',
      Icon: Github,
      label: 'GitHub',
      value: 'xarvind7',
      copyVal: DEV_GITHUB,
      href: DEV_GITHUB,
    },
  ];

  function toggleModal() {
    if (open) {
      setOpen(false);
      playAnimeSfx('popClose', { force: true });
    } else {
      setOpen(true);
      playAnimeSfx('whoosh', { force: true });
    }
  }

  function closeModal() {
    setOpen(false);
    playAnimeSfx('popClose', { force: true });
  }

  useEffect(() => {
    if (!open) return;

    const updateAnchor = () => {
      const btn = triggerRef.current;
      const card = cardRef.current;
      if (!btn || !card) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardW = Math.min(258, vw - 20);
      const cardH = 192;

      let left = rect.right - cardW;
      if (left < 10) left = Math.max(10, rect.left);
      if (left + cardW > vw - 10) left = Math.max(10, vw - cardW - 10);

      const spaceAbove = rect.top;
      const openAbove = spaceAbove >= cardH + 14 || spaceAbove > vh - rect.bottom;

      card.style.setProperty('--dev-pop-left', `${Math.round(left)}px`);
      if (openAbove) {
        const bottom = Math.max(10, Math.min(vh - cardH - 10, vh - rect.top + 8));
        card.style.setProperty('--dev-pop-bottom', `${Math.round(bottom)}px`);
        card.style.setProperty('--dev-pop-top', 'auto');
      } else {
        const top = Math.max(10, Math.min(vh - cardH - 10, rect.bottom + 8));
        card.style.setProperty('--dev-pop-top', `${Math.round(top)}px`);
        card.style.setProperty('--dev-pop-bottom', 'auto');
      }
    };

    updateAnchor();
    const raf = window.requestAnimationFrame(updateAnchor);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        playAnimeSfx('popClose', { force: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updateAnchor);
    window.addEventListener('scroll', updateAnchor, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updateAnchor);
      window.removeEventListener('scroll', updateAnchor, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid="contact-developer-btn"
        aria-expanded={open}
        className={[
          'dev-trigger-btn',
          dark ? 'dev-trigger-dark' : '',
          compact ? 'dev-trigger-compact' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={toggleModal}
      >
        <Code2 size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>Contact Developer</span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="dev-scifi-backdrop"
                onClick={closeModal}
                aria-hidden="false"
              >
                <motion.div
                  ref={cardRef}
                  role="dialog"
                  aria-modal="false"
                  aria-labelledby="dev-modal-title"
                  data-testid="dev-compact-modal"
                  className="dev-modal dev-scifi-card"
                  initial={{
                    opacity: 0,
                    scale: 0.78,
                    y: 10,
                    filter: 'brightness(1.85) blur(3px)',
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    filter: 'brightness(1) blur(0px)',
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.82,
                    y: 8,
                    filter: 'brightness(1.5) blur(2px)',
                    transition: { duration: 0.14, ease: 'easeIn' },
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 430,
                    damping: 27,
                    mass: 0.65,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Sci-Fi HUD Cyber Grid, Laser Scanline & 4 Corner Brackets */}
                  <div className="dev-scifi-grid" aria-hidden="true" />
                  <motion.div
                    className="dev-scifi-scanline"
                    aria-hidden="true"
                    initial={{ top: '-15%', opacity: 0.9 }}
                    animate={{ top: '115%', opacity: [0.9, 1, 0.25] }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <span className="dev-scifi-corner is-tl" aria-hidden="true" />
                  <span className="dev-scifi-corner is-tr" aria-hidden="true" />
                  <span className="dev-scifi-corner is-bl" aria-hidden="true" />
                  <span className="dev-scifi-corner is-br" aria-hidden="true" />

                  {/* Ultra-Compact Holographic Identity Bar */}
                  <div className="dev-scifi-head">
                    <div className="dev-scifi-head-left">
                      <div className="dev-scifi-orb" aria-hidden="true">
                        <span className="dev-scifi-ring is-outer" />
                        <span className="dev-scifi-ring is-inner" />
                        <span className="dev-scifi-core">
                          <Code2 size={13} strokeWidth={2.4} />
                        </span>
                      </div>
                      <div className="dev-scifi-id-block">
                        <div className="dev-scifi-title-row">
                          <h3 id="dev-modal-title" className="dev-scifi-name">
                            xarvind07
                          </h3>
                          <span className="dev-scifi-pulse-dot" aria-hidden="true" />
                        </div>
                        <span className="dev-scifi-role">DEV // HOLO-ID 07</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="dev-scifi-close"
                      aria-label="Developer info band karo"
                      onClick={closeModal}
                    >
                      <X size={13} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                  </div>

                  {/* Mini Staggered Cyber Contact Rows */}
                  <div className="dev-scifi-list">
                    {rows.map(({ key, Icon, label, value, copyVal, href, accent }, idx) => (
                      <motion.div
                        key={key}
                        className={`dev-scifi-row ${accent || ''}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: 0.05 + idx * 0.045,
                          type: 'spring',
                          stiffness: 420,
                          damping: 28,
                        }}
                      >
                        <div className="dev-scifi-row-left">
                          <span className="dev-scifi-icon" aria-hidden="true">
                            <Icon size={12} strokeWidth={2.3} />
                          </span>
                          <div className="dev-scifi-row-text">
                            <span className="dev-scifi-channel">{label}</span>
                            <strong className="dev-scifi-val">{value}</strong>
                          </div>
                        </div>

                        <div className="dev-scifi-actions">
                          <button
                            type="button"
                            className={`dev-scifi-btn ${copiedKey === key ? 'is-copied' : ''}`}
                            aria-label={`Copy ${label}`}
                            onClick={() => handleCopy(copyVal, key, label)}
                          >
                            {copiedKey === key ? (
                              <Check size={11} strokeWidth={2.6} aria-hidden="true" />
                            ) : (
                              <Copy size={11} strokeWidth={2.2} aria-hidden="true" />
                            )}
                          </button>
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`dev-scifi-link ${accent || ''}`}
                            aria-label={`Open ${label}`}
                          >
                            <span>Open</span>
                            <ExternalLink size={10} strokeWidth={2.5} aria-hidden="true" />
                          </a>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}


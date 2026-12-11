import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Logo, OfflineIndicator, SakugaCanvas, SakugaToastHost } from './ui';
import { BRAND } from './data';
import { inferSfxFromLabel, triggerSakuga } from './sakuga';
import { classifyAnimeTouchSound, initThemeMode, playAnimeSfx } from './themeAudio';
import { useStore } from './store';
import { applyDocumentSeo, initOptionalGoogleSeoIntegrations } from './seo';
import StaffAccessGate from './components/StaffAccessGate';

const Landing = lazy(() => import('./pages/Landing'));
const Customer = lazy(() => import('./pages/Customer'));
const Admin = lazy(() => import('./pages/Admin'));
const Staff = lazy(() => import('./pages/Staff'));
const Kitchen = lazy(() => import('./pages/Kitchen'));
const Owner = lazy(() => import('./pages/Owner'));

const LOADER_STATUS_LINES = [
  'Fresh menu aur live kitchen sync ho raha hai…',
  'Garma-garam kulhad chai aur momos taiyaar ho rahe hain…',
  'Aapki table aur live order status load ho raha hai…',
];

export function RouteLoadingShell({ message }: { message?: string }) {
  const state = useStore();
  const brandName = (state.brandName || BRAND).trim();
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % LOADER_STATUS_LINES.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      data-testid="panda-route-loader"
      className="panda-route-loader"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="panda-loader-orb panda-loader-orb-a" aria-hidden="true" />
      <div className="panda-loader-orb panda-loader-orb-b" aria-hidden="true" />

      <div className="panda-loader-card">
        <div className="panda-loader-stage">
          <div className="panda-loader-glow" aria-hidden="true" />
          <div className="panda-loader-orbit-outer" aria-hidden="true" />
          <div className="panda-loader-orbit" aria-hidden="true" />
          <div className="panda-loader-steam" aria-hidden="true">
            <span className="steam-wisp wisp-1" />
            <span className="steam-wisp wisp-2" />
            <span className="steam-wisp wisp-3" />
          </div>
          <div className="panda-loader-mascot">
            <Logo size={62} />
          </div>
        </div>

        <div className="panda-loader-copy">
          <span className="panda-loader-kicker" data-testid="route-loader-kicker">
            {brandName.toUpperCase()} CAFÉ
          </span>
          <h2 className="panda-loader-title">{brandName}</h2>
          <p className="panda-loader-sub">{message || LOADER_STATUS_LINES[lineIdx]}</p>
        </div>

        <div className="panda-loader-bar-track" aria-hidden="true">
          <div className="panda-loader-bar-fill" />
        </div>

        <div className="panda-loader-meta" aria-hidden="true">
          <span>Digital Restro</span>
          <span>·</span>
          <span>Live Kitchen Sync</span>
        </div>
      </div>
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<
  { children: ReactNode; onResetHome: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('AppErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="panda-route-loader" role="alert">
          <div className="panda-loader-card panda-error-card">
            <div className="panda-error-icon" aria-hidden="true">
              <AlertTriangle size={28} strokeWidth={2.2} />
            </div>
            <div className="panda-loader-copy">
              <span className="panda-loader-kicker">RECOVERY MODE</span>
              <h2 className="panda-loader-title">Kuch technical dikkat aa gayi</h2>
              <p className="panda-loader-sub">
                Chinta mat karo — aapka data safe hai. Page reload karo ya Home par wapas jao.
              </p>
            </div>
            <div className="panda-error-actions">
              <button
                type="button"
                className="btn"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  this.props.onResetHome();
                }}
              >
                <Home size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Home Par Jao</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function readHash(): string {
  if (window.location.hash) {
    return window.location.hash;
  }
  const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (pathname === '/admin' || pathname === '/admin-panel') {
    return '#/admin';
  }
  if (pathname === '/menu' || pathname === '/m') {
    return '#/m';
  }
  if (pathname === '/staff') {
    return '#/staff';
  }
  if (pathname === '/kitchen') {
    return '#/kitchen';
  }
  if (pathname === '/owner') {
    return '#/owner';
  }
  return '#/';
}

export default function App() {
  const [hash, setHash] = useState<string>(readHash);
  const state = useStore();

  useEffect(() => {
    initThemeMode();
    initOptionalGoogleSeoIntegrations();
  }, []);

  useEffect(() => {
    applyDocumentSeo(hash, state.menu);
  }, [hash, state.menu]);

  useEffect(() => {
    const onNavChange = () => setHash(readHash());
    window.addEventListener('hashchange', onNavChange);
    window.addEventListener('popstate', onNavChange);
    return () => {
      window.removeEventListener('hashchange', onNavChange);
      window.removeEventListener('popstate', onNavChange);
    };
  }, []);

  // Global Anime-Style Sound SFX on EVERY touch + Sakuga VFX delegation
  useEffect(() => {
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Element | null;
      if (!target) return;
      const interactive = target.closest(
        'button, a, [role="button"], [role="tab"], [role="switch"], [role="radio"], input, select, label'
      );
      if (interactive instanceof HTMLButtonElement && interactive.disabled) return;
      // Avoid double sound on the SFX toggle itself (it plays its own confirmation sound)
      if (interactive?.classList.contains('sfx-toggle-btn')) return;

      const label = (
        interactive?.textContent ||
        interactive?.getAttribute('aria-label') ||
        ''
      ).trim();
      const classNames = interactive?.className ? String(interactive.className) : '';
      const tagName = interactive?.tagName || target.tagName || '';

      const sfxType = classifyAnimeTouchSound(label, classNames, tagName);
      playAnimeSfx(sfxType);
    };

    const onClick = (ev: MouseEvent) => {
      const target = ev.target as Element | null;
      if (!target) return;
      const btn = target.closest(
        'button.btn, button.add-outline-btn, button.coaster-btn, button.chip, button.chip-dark, button.cat-pill, button.cart-bar, button.stepper-btn, button.guest-qr-btn, button.coaster-qr-btn, button.quick-help-card, button.pay-approve-btn'
      ) as HTMLButtonElement | null;
      if (!btn || btn.disabled) return;

      const label = (btn.textContent || btn.getAttribute('aria-label') || '').trim();
      const sfx = inferSfxFromLabel(label);

      if (
        btn.classList.contains('btn') ||
        btn.classList.contains('coaster-btn') ||
        btn.classList.contains('cart-bar') ||
        btn.classList.contains('pay-approve-btn')
      ) {
        triggerSakuga(btn, 'primary', sfx);
      } else if (
        btn.classList.contains('add-outline-btn') ||
        btn.classList.contains('stepper-btn') ||
        btn.classList.contains('quick-help-card')
      ) {
        triggerSakuga(btn, 'spark', btn.classList.contains('add-outline-btn') ? 'ADD!' : sfx);
      } else if (btn.classList.contains('cat-pill')) {
        triggerSakuga(btn, 'slash');
      } else {
        triggerSakuga(btn, 'secondary', sfx);
      }
    };

    let rafSpotId: number | null = null;
    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      const target = ev.target as Element | null;
      if (!target) return;
      const card = target.closest(
        '.menu-card, .menu-combo-card, .bento-card, .g-card, .d-card, .kpi-card, .crm-cust-card, .coaster-btn, .floor-tabletop, .thankyou-celebration-card'
      ) as HTMLElement | null;
      if (!card) return;
      const clientX = ev.clientX;
      const clientY = ev.clientY;
      if (rafSpotId !== null) cancelAnimationFrame(rafSpotId);
      rafSpotId = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const x = Math.round(clientX - rect.left);
          const y = Math.round(clientY - rect.top);
          card.style.setProperty('--mx', `${x}px`);
          card.style.setProperty('--my', `${y}px`);
        }
      });
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      if (rafSpotId !== null) cancelAnimationFrame(rafSpotId);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  let page;
  let routeGroup = 'landing';
  const tableMatch = hash.match(/^#\/t\/(\d+)/);
  if (tableMatch) {
    routeGroup = 'guest';
    page = <Customer key={hash} initialTable={Number(tableMatch[1])} />;
  } else if (hash.startsWith('#/m')) {
    routeGroup = 'guest';
    page = <Customer key={hash} initialTable={null} />;
  } else if (hash.startsWith('#/admin')) {
    routeGroup = 'admin';
    page = <Admin />;
  } else if (hash.startsWith('#/staff')) {
    routeGroup = 'staff';
    page = (
      <StaffAccessGate workspaceTitle="Waiter Floor Map">
        <Staff />
      </StaffAccessGate>
    );
  } else if (hash.startsWith('#/kitchen')) {
    routeGroup = 'kitchen';
    page = (
      <StaffAccessGate workspaceTitle="Kitchen Display (KDS)">
        <Kitchen />
      </StaffAccessGate>
    );
  } else if (hash.startsWith('#/owner')) {
    routeGroup = 'owner';
    page = (
      <StaffAccessGate workspaceTitle="Owner Reports">
        <Owner />
      </StaffAccessGate>
    );
  } else {
    routeGroup = 'landing';
    page = <Landing />;
  }

  // Play silky anime page-transition whoosh whenever route switches
  const prevRouteRef = useRef<string>(routeGroup);
  useEffect(() => {
    if (prevRouteRef.current !== routeGroup) {
      prevRouteRef.current = routeGroup;
      playAnimeSfx('whoosh', { force: true });
    }
  }, [routeGroup]);

  return (
    <MotionConfig reducedMotion="user">
      <AppErrorBoundary
        onResetHome={() => {
          window.location.hash = '#/';
          setHash('#/');
        }}
      >
        <motion.div
          key={routeGroup}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<RouteLoadingShell />}>{page}</Suspense>
        </motion.div>
      </AppErrorBoundary>
      <OfflineIndicator />
      <SakugaCanvas />
      <SakugaToastHost />
    </MotionConfig>
  );
}

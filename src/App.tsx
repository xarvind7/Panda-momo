import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { resolveRoute } from '#routes';
import ServerSettings from './native/ServerSettings';
import { OfflineIndicator, SakugaCanvas, SakugaToastHost } from './ui';
import { inferSfxFromLabel, triggerSakuga } from './sakuga';
import { classifyAnimeTouchSound, initThemeMode, playAnimeSfx } from './themeAudio';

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

  useEffect(() => {
    initThemeMode();
  }, []);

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
        'button.btn, button.add-outline-btn, button.coaster-btn, button.chip, button.chip-dark, button.cat-pill, button.cart-bar, button.stepper-btn, button.guest-qr-btn, button.coaster-qr-btn, button.quick-help-card, button.pay-approve-btn, button.pwa-install-btn'
      ) as HTMLButtonElement | null;
      if (!btn || btn.disabled) return;

      const label = (btn.textContent || btn.getAttribute('aria-label') || '').trim();
      const sfx = inferSfxFromLabel(label);

      if (
        btn.classList.contains('btn') ||
        btn.classList.contains('coaster-btn') ||
        btn.classList.contains('cart-bar') ||
        btn.classList.contains('pay-approve-btn') ||
        btn.classList.contains('pwa-install-btn')
      ) {
        triggerSakuga(btn, 'primary', btn.classList.contains('pwa-install-btn') ? 'APK!' : sfx);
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

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  const { page, routeGroup } = resolveRoute(hash);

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
      <AnimatePresence mode="wait">
        <motion.div
          key={routeGroup}
          initial={{ opacity: 0, y: 10, scale: 0.992 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.995 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {page}
        </motion.div>
      </AnimatePresence>
      <OfflineIndicator />
      <ServerSettings />
      <SakugaCanvas />
      <SakugaToastHost />
    </MotionConfig>
  );
}

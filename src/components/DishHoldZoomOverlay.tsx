import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Flame, Hand, Star, UtensilsCrossed } from 'lucide-react';
import {
  dishCaloriesEst,
  fmt,
  halfPrice,
  isBestsellerDish,
  supportsHalfPortion,
  type MenuItem,
} from '../data';
import { playAnimeSfx } from '../themeAudio';

function formatSpice(level: MenuItem['spice']): string {
  return level > 0 ? '🌶️'.repeat(level) : '';
}

const HOLD_DELAY_MS = 170;
const MOVE_CANCEL_PX = 18;

const INTERACTIVE_CONTROL_SELECTOR =
  '.add-outline-btn, .stepper, .stepper-btn, .menu-fav-btn, .menu-half-quick-btn, .menu-customize-link';

export function useDishHoldZoom() {
  const [zoomedDish, setZoomedDish] = useState<MenuItem | null>(null);
  const timerRef = useRef<number | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const justHeldRef = useRef(false);
  const activeHoldRef = useRef(false);

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPointRef.current = null;
  }, []);

  const releaseHold = useCallback(() => {
    clearHoldTimer();
    if (activeHoldRef.current) {
      activeHoldRef.current = false;
      setZoomedDish(null);
      window.setTimeout(() => {
        justHeldRef.current = false;
      }, 120);
    }
  }, [clearHoldTimer]);

  useEffect(() => {
    const onRelease = () => releaseHold();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') releaseHold();
    };
    window.addEventListener('pointerup', onRelease, true);
    window.addEventListener('pointercancel', onRelease, true);
    window.addEventListener('mouseup', onRelease, true);
    window.addEventListener('touchend', onRelease, true);
    window.addEventListener('touchcancel', onRelease, true);
    window.addEventListener('blur', onRelease);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearHoldTimer();
      window.removeEventListener('pointerup', onRelease, true);
      window.removeEventListener('pointercancel', onRelease, true);
      window.removeEventListener('mouseup', onRelease, true);
      window.removeEventListener('touchend', onRelease, true);
      window.removeEventListener('touchcancel', onRelease, true);
      window.removeEventListener('blur', onRelease);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [clearHoldTimer, releaseHold]);

  const getHoldBindProps = useCallback(
    (item: MenuItem) => ({
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const target = e.target as Element | null;
        if (target?.closest(INTERACTIVE_CONTROL_SELECTOR)) return;

        clearHoldTimer();
        justHeldRef.current = false;
        startPointRef.current = { x: e.clientX, y: e.clientY };

        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          activeHoldRef.current = true;
          justHeldRef.current = true;
          setZoomedDish(item);
          playAnimeSfx('whoosh', { force: true });
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
              navigator.vibrate(14);
            } catch {
              // Ignore vibration restrictions
            }
          }
        }, HOLD_DELAY_MS);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        if (timerRef.current === null || !startPointRef.current) return;
        const dx = e.clientX - startPointRef.current.x;
        const dy = e.clientY - startPointRef.current.y;
        if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
          clearHoldTimer();
        }
      },
      onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
        // Cancel pending timer if mouse slides off card before hold triggers
        if (e.pointerType === 'mouse' && !activeHoldRef.current) {
          clearHoldTimer();
        }
      },
      onContextMenu: (e: React.MouseEvent<HTMLElement>) => {
        // Prevent browser long-press context menu while holding a dish card
        if (activeHoldRef.current || timerRef.current !== null) {
          e.preventDefault();
        }
      },
      onClickCapture: (e: React.MouseEvent<HTMLElement>) => {
        if (justHeldRef.current) {
          e.preventDefault();
          e.stopPropagation();
          justHeldRef.current = false;
        }
      },
    }),
    [clearHoldTimer]
  );

  return {
    zoomedDish,
    getHoldBindProps,
    releaseHold,
  };
}

export default function DishHoldZoomOverlay({
  dish,
  onRelease,
}: {
  dish: MenuItem | null;
  onRelease?: () => void;
}) {
  if (typeof document === 'undefined') return null;

  const spice = dish ? formatSpice(dish.spice) : '';
  const isBest = dish ? isBestsellerDish(dish) : false;
  const hasHalf = dish ? supportsHalfPortion(dish) : false;
  const kcal = dish ? dishCaloriesEst(dish) : 0;

  return createPortal(
    <AnimatePresence>
      {dish && (
        <motion.div
          key={`dish-hold-zoom-${dish.id}`}
          data-testid="dish-hold-zoom-overlay"
          className="dish-hold-zoom-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${dish.name} full preview`}
          onPointerUp={onRelease}
          onTouchEnd={onRelease}
          onClick={onRelease}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.13, ease: 'easeOut' } }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <motion.div
            className="dish-hold-zoom-card"
            initial={{ opacity: 0, scale: 0.84, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.88,
              y: 10,
              transition: { duration: 0.13, ease: 'easeOut' },
            }}
            transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.65 }}
          >
            {/* Full-bleed crystal-clear dish photo */}
            <div className="dish-hold-zoom-media">
              {dish.img ? (
                <img
                  src={dish.img}
                  alt={dish.name}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="dish-hold-zoom-emoji" aria-hidden="true">
                  {dish.emoji}
                </div>
              )}
              <div className="dish-hold-zoom-scrim" aria-hidden="true" />
            </div>

            {/* Top Floating Badges */}
            <div className="dish-hold-zoom-top">
              <div className="dish-hold-zoom-badges">
                <span className="menu-veg-dot" title="Pure Veg" aria-hidden="true">
                  <span />
                </span>
                <span className="dish-hold-zoom-pill">
                  <UtensilsCrossed size={12} strokeWidth={2.3} aria-hidden="true" />
                  <span>{dish.cat}</span>
                </span>
                {isBest && (
                  <span className="dish-hold-zoom-hot">
                    <Star size={11} strokeWidth={2.6} aria-hidden="true" />
                    <span>Bestseller</span>
                  </span>
                )}
              </div>

              <span className="dish-hold-zoom-pill tabular-nums">
                <Clock size={12} strokeWidth={2.4} aria-hidden="true" />
                <span>~{dish.prep} min · {kcal} kcal</span>
              </span>
            </div>

            {/* Bottom Transparent Text Overlay */}
            <div className="dish-hold-zoom-content">
              <div className="dish-hold-zoom-head">
                <div className="dish-hold-zoom-titles">
                  <h2 className="dish-hold-zoom-name">
                    <span>{dish.emoji}</span> {dish.name}
                  </h2>
                  {spice && (
                    <span className="dish-hold-zoom-spice">
                      <Flame size={13} strokeWidth={2.4} aria-hidden="true" />
                      <span>{spice}</span>
                    </span>
                  )}
                </div>

                <div className="dish-hold-zoom-price-col">
                  <span className="dish-hold-zoom-price tabular-nums">{fmt(dish.price)}</span>
                  {hasHalf && (
                    <span className="dish-hold-zoom-half tabular-nums">
                      Half {fmt(halfPrice(dish.price))}
                    </span>
                  )}
                </div>
              </div>

              <p className="dish-hold-zoom-desc">{dish.desc}</p>

              <div className="dish-hold-zoom-footer">
                <span className="dish-hold-zoom-section">
                  Fresh from {dish.section}
                </span>
                <span className="dish-hold-zoom-release-hint">
                  <Hand size={13} strokeWidth={2.3} aria-hidden="true" />
                  <span>Hold chhodte hi wapas normal ho jayega</span>
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

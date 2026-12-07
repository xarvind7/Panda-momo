import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Check,
  Copy,
  Heart,
  PartyPopper,
  Sparkles,
  Star,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';
import {
  BRAND,
  buildPostBillFarewell,
  fmt,
  type PaidReceipt,
} from '../data';
import { ChaiGlass, Logo, SPRING } from '../ui';
import { useStore } from '../store';
import { playAnimeSfx } from '../themeAudio';
import { showSakugaToast } from '../sakuga';

interface GuestThankYouCardProps {
  receipt: PaidReceipt;
  table: number;
  guestName: string;
  guestPhone?: string;
  visits?: number;
  loyaltyPoints?: number;
  reviewSubmitted?: boolean;
  onExploreMenu?: () => void;
}

interface ConfettiPiece {
  id: number;
  leftPct: number;
  delay: number;
  duration: number;
  rotate: number;
  color: string;
  size: number;
  shape: 'pill' | 'circle' | 'star';
}

const CONFETTI_COLORS = [
  '#F97316',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#FBBF24',
  '#FB7185',
  '#38BDF8',
];

export default function GuestThankYouCard({
  receipt,
  table,
  guestName,
  guestPhone,
  visits,
  loyaltyPoints,
  reviewSubmitted = false,
  onExploreMenu,
}: GuestThankYouCardProps) {
  const [burstKey, setBurstKey] = useState(1);
  const [copiedPass, setCopiedPass] = useState(false);

  const state = useStore();
  const brandName = (state.brandName || BRAND).trim();

  const farewell = useMemo(
    () =>
      buildPostBillFarewell({
        guestName,
        guestPhone,
        receipt,
        table,
        visits,
        loyaltyPoints,
        reviewSubmitted,
        brandName,
      }),
    [guestName, guestPhone, receipt, table, visits, loyaltyPoints, reviewSubmitted, brandName]
  );

  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 22 }, (_, idx) => ({
      id: idx,
      leftPct: 4 + ((idx * 17) % 92),
      delay: (idx % 7) * 0.08,
      duration: 1.9 + (idx % 5) * 0.25,
      rotate: (idx % 2 === 0 ? 1 : -1) * (120 + idx * 18),
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      size: 7 + (idx % 4) * 2,
      shape: idx % 3 === 0 ? 'star' : idx % 2 === 0 ? 'pill' : 'circle',
    }));
  }, []);

  useEffect(() => {
    playAnimeSfx('fanfare');
  }, [receipt.at]);

  useEffect(() => {
    if (reviewSubmitted) {
      setBurstKey((prev) => prev + 1);
      playAnimeSfx('fanfare');
    }
  }, [reviewSubmitted]);

  const handleCelebrateAgain = () => {
    setBurstKey((prev) => prev + 1);
    playAnimeSfx('fanfare', { force: true });
    showSakugaToast(
      `Dil Se Shukriya, ${farewell.honorificName}! Agli baar dosto ke saath phir zaroor aana!`,
      'gold',
      'SHUKRIYA! 🎉'
    );
  };

  const handleCopyPass = async () => {
    const shareText = `${brandName} VIP Welcome Pass: ${farewell.nextVisitPassCode} (${farewell.displayName} · ${farewell.totalLoyaltyPoints} Loyalty Pts)`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setCopiedPass(true);
      playAnimeSfx('confirm');
      setTimeout(() => setCopiedPass(false), 2400);
    } catch {
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 2400);
    }
  };

  const paidTotal = receipt.grand ?? receipt.total;

  return (
    <motion.section
      data-testid="guest-thankyou-card"
      className="thankyou-celebration-card"
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING}
    >
      {/* Floating celebratory confetti burst stage */}
      <div
        key={burstKey}
        className="thankyou-confetti-stage"
        aria-hidden="true"
      >
        {confettiPieces.map((piece) => (
          <motion.span
            key={piece.id}
            className={`thankyou-confetti-piece shape-${piece.shape}`}
            style={{
              left: `${piece.leftPct}%`,
              width: piece.size,
              height: piece.shape === 'pill' ? piece.size * 1.8 : piece.size,
              backgroundColor: piece.color,
            }}
            initial={{ opacity: 0, y: -14, scale: 0.4, rotate: 0 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [-10, 48, 125, 190],
              x: [0, (piece.id % 2 === 0 ? 1 : -1) * 18, (piece.id % 3 === 0 ? -1 : 1) * 12],
              scale: [0.5, 1.15, 0.95, 0.6],
              rotate: piece.rotate,
            }}
            transition={{
              duration: piece.duration,
              delay: piece.delay,
              ease: 'easeOut',
            }}
          />
        ))}
      </div>

      {/* Top badge bar */}
      <div className="thankyou-top-pills">
        <span className="thankyou-milestone-pill" data-testid="thankyou-milestone-badge">
          <Sparkles size={13} strokeWidth={2.4} aria-hidden="true" />
          <span>{farewell.milestoneBadge}</span>
        </span>
        <span className="thankyou-paid-pill">
          <span>{fmt(paidTotal)} Paid · Table {table}</span>
        </span>
      </div>

      {/* Animated Mascot + Steaming Chai & Momo Emblem */}
      <div className="thankyou-avatar-stage">
        <motion.div
          className="thankyou-halo-ring"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          aria-hidden="true"
        />
        <motion.div
          className="thankyou-mascot-core"
          initial={{ scale: 0.7, rotate: -8 }}
          animate={{ scale: [1, 1.06, 1], rotate: [0, -3, 3, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Logo size={68} />
        </motion.div>
        <motion.div
          className="thankyou-chai-float"
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        >
          <ChaiGlass fill={100} done />
        </motion.div>
      </div>

      {/* Personalized Guest Name & Gratitude Headline */}
      <div className="thankyou-hero-copy">
        <div className="thankyou-guest-name-tag" data-testid="thankyou-guest-name">
          <Heart size={13} strokeWidth={2.5} fill="currentColor" aria-hidden="true" />
          <span>Special Thanks To {farewell.displayName}</span>
        </div>

        <motion.h2
          key={`${burstKey}-${reviewSubmitted ? 'rev' : 'base'}`}
          data-testid="thankyou-headline"
          className="thankyou-headline"
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING}
        >
          {farewell.headline}
        </motion.h2>

        <p className="thankyou-subheadline">{farewell.subheadline}</p>
      </div>

      {/* Warm "Agli Baar Phir Zaroor Aana" Invitation Box */}
      <motion.div
        data-testid="thankyou-comeback-box"
        className="thankyou-comeback-box"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.08 }}
      >
        <div className="thankyou-comeback-header">
          <span className="thankyou-comeback-icon" aria-hidden="true">
            🙏
          </span>
          <div>
            <h3 className="thankyou-comeback-title" data-testid="thankyou-comeback-title">
              {farewell.comebackTitle}
            </h3>
            <span className="thankyou-comeback-kicker">
              {brandName} Café · Garma-Garam Chai & Momos
            </span>
          </div>
        </div>

        <p className="thankyou-comeback-message" data-testid="thankyou-comeback-message">
          {farewell.comebackMessage}
        </p>

        <div className="thankyou-comeback-promise">
          <Star size={14} strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
          <span>{farewell.comebackPromise}</span>
        </div>
      </motion.div>

      {/* Personalized Next-Visit VIP Welcome Pass & Loyalty Points */}
      <div className="thankyou-vip-pass" data-testid="thankyou-vip-pass">
        <div className="thankyou-vip-pass-head">
          <div className="thankyou-vip-pass-title">
            <Ticket size={15} strokeWidth={2.3} aria-hidden="true" />
            <span>Next Visit VIP Comeback Pass</span>
          </div>
          <span className="thankyou-vip-visit-chip">Visit #{farewell.visitCount}</span>
        </div>

        <div className="thankyou-vip-stats-grid">
          <div className="thankyou-vip-stat">
            <span className="thankyou-vip-stat-label">Aaj Earned</span>
            <strong className="thankyou-vip-stat-val flame">
              +{farewell.earnedPoints} Pts
            </strong>
          </div>
          <div className="thankyou-vip-stat">
            <span className="thankyou-vip-stat-label">Total Loyalty</span>
            <strong className="thankyou-vip-stat-val">
              {farewell.totalLoyaltyPoints} Pts
            </strong>
          </div>
          <div className="thankyou-vip-stat">
            <span className="thankyou-vip-stat-label">Guest Pass ID</span>
            <strong className="thankyou-vip-stat-code" data-testid="thankyou-pass-code">
              {farewell.nextVisitPassCode}
            </strong>
          </div>
        </div>

        <div className="thankyou-vip-perk-row">
          <div className="thankyou-vip-perk-text">
            <Award size={15} strokeWidth={2.3} aria-hidden="true" />
            <span>{farewell.nextVisitPerk}</span>
          </div>
          <button
            type="button"
            data-testid="thankyou-copy-pass-btn"
            className="thankyou-copy-pass-btn"
            onClick={handleCopyPass}
          >
            {copiedPass ? (
              <>
                <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Copy size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Save Pass</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Celebration & Order-More Actions */}
      <div className="thankyou-action-row">
        <button
          type="button"
          data-testid="thankyou-celebrate-btn"
          className="thankyou-celebrate-btn"
          onClick={handleCelebrateAgain}
        >
          <PartyPopper size={16} strokeWidth={2.3} aria-hidden="true" />
          <span>Celebrate Again ✨</span>
        </button>

        {onExploreMenu && (
          <button
            type="button"
            data-testid="thankyou-back-to-menu-btn"
            className="thankyou-menu-btn"
            onClick={onExploreMenu}
          >
            <UtensilsCrossed size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>Meetha / Ek Aur Chai?</span>
          </button>
        )}
      </div>
    </motion.section>
  );
}

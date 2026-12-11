import React from 'react';
import { motion } from 'framer-motion';

interface FloatingDishItem {
  id: string;
  src: string;
  label: string;
  from: 'top' | 'bottom' | 'left' | 'right';
  style: React.CSSProperties;
  size: number;
  floatDuration: number;
  delay: number;
  tilt: number;
}

const LANDING_FLOATERS: FloatingDishItem[] = [
  {
    id: 'fl-left-top',
    src: '/images/dishes/dish_steamed_momo_1796116596401.jpg',
    label: 'Steamed Momos',
    from: 'left',
    style: { top: '16%', left: '1.1%' },
    size: 74,
    floatDuration: 6.2,
    delay: 0.1,
    tilt: -7,
  },
  {
    id: 'fl-right-top',
    src: '/images/dishes/dish_kulhad_chai_1795103489812.jpg',
    label: 'Kulhad Chai',
    from: 'top',
    style: { top: '6.5%', right: '1.2%' },
    size: 72,
    floatDuration: 5.8,
    delay: 0.2,
    tilt: 6,
  },
  {
    id: 'fl-right-mid',
    src: '/images/dishes/dish_cafe_pizza_1796116599497.jpg',
    label: 'Cheese Pizza',
    from: 'right',
    style: { top: '44%', right: '1.1%' },
    size: 76,
    floatDuration: 6.8,
    delay: 0.3,
    tilt: 8,
  },
  {
    id: 'fl-left-mid',
    src: '/images/dishes/dish_mango_lassi_sample.jpg',
    label: 'Mango Lassi',
    from: 'left',
    style: { top: '52%', left: '1.0%' },
    size: 68,
    floatDuration: 6.4,
    delay: 0.35,
    tilt: -5,
  },
  {
    id: 'fl-left-bottom',
    src: '/images/dishes/dish_samosa_pakoda_1795103489354.jpg',
    label: 'Garam Samosa',
    from: 'bottom',
    style: { bottom: '7.5%', left: '1.4%' },
    size: 70,
    floatDuration: 7.0,
    delay: 0.4,
    tilt: 5,
  },
  {
    id: 'fl-right-bottom',
    src: '/images/dishes/dish_peri_peri_fries_sample.jpg',
    label: 'Peri-Peri Fries',
    from: 'bottom',
    style: { bottom: '7%', right: '1.4%' },
    size: 70,
    floatDuration: 6.5,
    delay: 0.45,
    tilt: -6,
  },
];

const ADMIN_FLOATERS: FloatingDishItem[] = [
  {
    id: 'adm-top-left',
    src: '/images/dishes/dish_masala_chai_1795103490050.jpg',
    label: 'Masala Chai',
    from: 'left',
    style: { top: '12%', left: '1.2%' },
    size: 62,
    floatDuration: 6.8,
    delay: 0.1,
    tilt: -6,
  },
  {
    id: 'adm-top-right',
    src: '/images/dishes/dish_kurkure_momo_1796116597968.jpg',
    label: 'Kurkure Momo',
    from: 'top',
    style: { top: '9%', right: '1.4%' },
    size: 64,
    floatDuration: 6.4,
    delay: 0.2,
    tilt: 6,
  },
  {
    id: 'adm-bot-left',
    src: '/images/dishes/dish_pav_bhaji_sample.jpg',
    label: 'Pav Bhaji',
    from: 'bottom',
    style: { bottom: '9%', left: '1.4%' },
    size: 62,
    floatDuration: 7.2,
    delay: 0.3,
    tilt: 5,
  },
  {
    id: 'adm-bot-right',
    src: '/images/dishes/dish_gulab_jamun_1796989144884.jpg',
    label: 'Gulab Jamun',
    from: 'right',
    style: { bottom: '11%', right: '1.2%' },
    size: 60,
    floatDuration: 6.6,
    delay: 0.35,
    tilt: -5,
  },
];

function entryOffset(from: FloatingDishItem['from']): { x: number; y: number } {
  switch (from) {
    case 'top':
      return { x: 0, y: -48 };
    case 'bottom':
      return { x: 0, y: 48 };
    case 'left':
      return { x: -56, y: 0 };
    case 'right':
      return { x: 56, y: 0 };
  }
}

export function FloatingFoodAmbience({
  variant = 'landing',
}: {
  variant?: 'landing' | 'admin';
}): React.ReactElement {
  const items = variant === 'admin' ? ADMIN_FLOATERS : LANDING_FLOATERS;

  return (
    <div
      className={`floating-food-ambience is-${variant}`}
      aria-hidden="true"
      data-testid={`floating-food-ambience-${variant}`}
    >
      {items.map((item) => {
        const offset = entryOffset(item.from);
        return (
          <motion.div
            key={item.id}
            className="floating-food-item"
            style={item.style}
            initial={{ opacity: 0, x: offset.x, y: offset.y, scale: 0.82, rotate: item.tilt }}
            animate={{
              opacity: variant === 'admin' ? 0.42 : 0.88,
              x: [0, item.from === 'left' ? 7 : item.from === 'right' ? -7 : 4, 0],
              y: [0, -10, 4, 0],
              scale: 1,
              rotate: [item.tilt, item.tilt + 3.5, item.tilt - 2.5, item.tilt],
            }}
            transition={{
              opacity: { duration: 0.75, delay: item.delay },
              scale: { duration: 0.75, delay: item.delay },
              x: { duration: item.floatDuration, repeat: Infinity, ease: 'easeInOut', delay: item.delay },
              y: { duration: item.floatDuration * 0.9, repeat: Infinity, ease: 'easeInOut', delay: item.delay },
              rotate: { duration: item.floatDuration * 1.1, repeat: Infinity, ease: 'easeInOut', delay: item.delay },
            }}
          >
            <div
              className="floating-food-orb"
              style={{ width: item.size, height: item.size }}
            >
              <img
                src={item.src}
                alt=""
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    '/images/dishes/dish_masala_chai_1795103490050.jpg';
                }}
              />
            </div>
            {variant === 'landing' && (
              <span className="floating-food-tag">{item.label}</span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

export function ChaiSteamWisps({ className = '' }: { className?: string }): React.ReactElement {
  return (
    <div className={`chai-steam-wisps ${className}`} aria-hidden="true">
      <span className="chai-steam-wisp wisp-1" />
      <span className="chai-steam-wisp wisp-2" />
      <span className="chai-steam-wisp wisp-3" />
    </div>
  );
}

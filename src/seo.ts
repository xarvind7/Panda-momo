import type { MenuItem } from './data';

export const DEFAULT_PUBLIC_ORIGIN =
  'https://ais-pre-mx3wpdl5uysyzskef2slxy-429441342401.asia-southeast1.run.app';

export const SEO_TARGET_KEYWORDS = [
  'Chaipanda',
  'PandaMomo',
  'Chaipanda Rajnagar',
  'Panda Momo Rajnagar',
  'Rajnagar Viral Restaurant',
  'Digital Restro',
  'Digital Restaurant',
  'Panda Momo',
  'Risabh Chai Panda',
] as const;

export interface RouteSeoMeta {
  routeKey: 'home' | 'menu' | 'table' | 'admin' | 'staff' | 'kitchen' | 'owner';
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'restaurant.menu';
  keywords: string;
  imagePath: string;
}

export interface SeoFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SEO_FAQ_ITEMS: SeoFaqItem[] = [
  {
    id: 'faq-what-is-chaipanda',
    question: 'Panda Momo (Chaipanda Rajnagar) aur Digital Restro kya hai?',
    answer:
      'Panda Momo — jise food lovers Chaipanda Rajnagar, PandaMomo aur Risabh Chai Panda ke naam se bhi jaante hain — ek modern Digital Restro hai jahan guests table par rakhe Single QR code ko scan karke garma-garam steamed momos, kulhad chai, pizza, maggi aur snacks bina line me lage order kar sakte hain.',
  },
  {
    id: 'faq-single-qr-ordering',
    question: 'Chaipanda Digital Restro par Single QR code se order kaise karein?',
    answer:
      'Table ya counter par lage Universal Food QR ko phone camera se scan karein, apna naam aur 10-digit mobile number daal kar check-in karein, live floor snapshot se apni khaali table chunein aur menu se direct order place karein.',
  },
  {
    id: 'faq-signature-menu',
    question: 'Panda Momo Rajnagar ke menu me kaun-kaun si signature dishes aur prices hain?',
    answer:
      'Hamare menu me 100 fresh items hain jo ₹30 se ₹240 ke beech hain — jaise Masala Chai (₹30), Kulhad Chai (₹40), Veg Steamed Momo 8 pc (₹80), Kurkure Momo 8 pc (₹120), Tandoori Momo 8 pc (₹130), Cheese Veggie Pizza 7" (₹160), Classic Masala Maggi (₹50), Crispy Paneer Roll (₹90) aur Cold Coffee (₹80).',
  },
  {
    id: 'faq-live-order-tracker',
    question: 'Kya order karne ke baad live kitchen preparation time aur bill split dikhta hai?',
    answer:
      'Haan, Digital Restro ke Guest Menu me har order ke liye live kitchen ETA countdown, preparing-to-ready progress tracker, waiter call bell, doston ke saath instant bill split calculator aur digital thermal receipt milti hai.',
  },
  {
    id: 'faq-guest-wifi-promos',
    question: 'Kya Chaipanda / Panda Momo me guest Wi-Fi aur social media discounts milte hain?',
    answer:
      'Haan, check-in karte hi guests ko free cafe Wi-Fi details aur active social promo offers (jaise Instagram follow ya reel tag discounts) menu ke andar hi mil jaate hain.',
  },
];

export function normalizePublicOrigin(origin?: string): string {
  const raw = (origin || DEFAULT_PUBLIC_ORIGIN).trim().replace(/\/+$/, '');
  if (!raw || raw === 'null') return DEFAULT_PUBLIC_ORIGIN;
  return raw;
}

export function buildDishImageAlt(
  dish: Pick<MenuItem, 'name' | 'cat' | 'price'>
): string {
  const catPart = dish.cat ? ` (${dish.cat})` : '';
  return `${dish.name}${catPart} – ₹${dish.price} at Panda Momo & Chaipanda Rajnagar Digital Restro`;
}

export function getRouteSeoMeta(
  hashOrPath: string,
  originInput?: string
): RouteSeoMeta {
  const origin = normalizePublicOrigin(originInput);
  const clean = (hashOrPath || '#/').trim();
  const baseKeywords = SEO_TARGET_KEYWORDS.join(', ');
  const defaultImg = `${origin}/pwa-512x512.png`;

  const tableMatch = clean.match(/^#\/t\/(\d+)/) || clean.match(/^\/t\/(\d+)/);
  if (tableMatch) {
    const tableNum = Number(tableMatch[1]);
    return {
      routeKey: 'table',
      title: `Table ${tableNum} QR Menu – Panda Momo & Chaipanda Rajnagar`,
      description: `Instant QR table check-in, 100+ fresh momos & kulhad chai dishes, and live kitchen ETA tracker for Table ${tableNum} at Panda Momo (Chaipanda Rajnagar) Digital Restro.`,
      canonicalUrl: `${origin}/menu`,
      robots: 'index, follow',
      ogType: 'restaurant.menu',
      keywords: `${baseKeywords}, Table ${tableNum} QR Menu, QR Table Ordering`,
      imagePath: defaultImg,
    };
  }

  if (
    clean.startsWith('#/m') ||
    clean === '/m' ||
    clean.startsWith('/menu')
  ) {
    return {
      routeKey: 'menu',
      title: 'Digital Menu – Panda Momo & Chaipanda Rajnagar (100+ Dishes)',
      description:
        'Explore 100+ fresh dishes at Panda Momo (Chaipanda Rajnagar) Digital Restro: Steamed & Kurkure Momos, Kulhad Chai, Pizza, Maggi & Rolls with QR ordering.',
      canonicalUrl: `${origin}/menu`,
      robots: 'index, follow, max-image-preview:large',
      ogType: 'restaurant.menu',
      keywords: `${baseKeywords}, Panda Momo Menu, Chaipanda Rajnagar Menu, Kulhad Chai Momos Price`,
      imagePath: defaultImg,
    };
  }

  if (clean.startsWith('#/admin') || clean.startsWith('/admin')) {
    return {
      routeKey: 'admin',
      title: 'Admin CRM Console – Panda Momo Digital Restro',
      description:
        'Protected Admin CRM console for Panda Momo (Chaipanda Rajnagar) Digital Restro management, guest profiles, promos, and table configuration.',
      canonicalUrl: `${origin}/`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      keywords: baseKeywords,
      imagePath: defaultImg,
    };
  }

  if (clean.startsWith('#/staff') || clean.startsWith('/staff')) {
    return {
      routeKey: 'staff',
      title: 'Live Waiter Floor Plan – Panda Momo Digital Restro',
      description:
        'Real-time color-coded waiter floor plan dashboard for Panda Momo (Chaipanda Rajnagar) Digital Restro showing Free, Ordering, Cooking, and Eating tables.',
      canonicalUrl: `${origin}/`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      keywords: baseKeywords,
      imagePath: defaultImg,
    };
  }

  if (clean.startsWith('#/kitchen') || clean.startsWith('/kitchen')) {
    return {
      routeKey: 'kitchen',
      title: 'Kitchen Display System (KDS) – Panda Momo Digital Restro',
      description:
        'Live kitchen display system (KDS) for Panda Momo & Chaipanda Rajnagar Digital Restro with station prep timers and instant ready chimes.',
      canonicalUrl: `${origin}/`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      keywords: baseKeywords,
      imagePath: defaultImg,
    };
  }

  if (clean.startsWith('#/owner') || clean.startsWith('/owner')) {
    return {
      routeKey: 'owner',
      title: 'Owner Analytics & Reports – Panda Momo Digital Restro',
      description:
        'Live sales analytics, bestseller momos & chai insights, and stock tracker for Panda Momo (Chaipanda Rajnagar) Digital Restro.',
      canonicalUrl: `${origin}/`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      keywords: baseKeywords,
      imagePath: defaultImg,
    };
  }

  return {
    routeKey: 'home',
    title: 'Panda Momo & Chaipanda Rajnagar | Digital Restro & QR Menu',
    description:
      'Order steaming momos, kulhad chai & snacks at Panda Momo (Chaipanda Rajnagar) — Rajnagar Viral Restaurant & Digital Restro by Risabh Chai Panda.',
    canonicalUrl: `${origin}/`,
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogType: 'website',
    keywords: baseKeywords,
    imagePath: defaultImg,
  };
}

/**
 * Builds verified Schema.org JSON-LD (@graph with Restaurant, WebSite, Menu, and FAQPage).
 * Strict compliance: Uses ONLY verified facts from the codebase (brand names, Rajnagar locality,
 * verified dish names & INR prices from src/data.ts). Never fabricates street addresses, phone numbers,
 * opening hours, star ratings, or reviews.
 */
export function buildStructuredDataGraph(
  originInput?: string,
  menuItems?: MenuItem[]
): Record<string, unknown> {
  const origin = normalizePublicOrigin(originInput);
  const avail = (menuItems || []).filter((m) => m.available);

  const sampleSections = [
    'Momos & Pizza',
    'Chai',
    'Snacks',
    'Maggi & Rolls',
    'Cold',
    'Meetha',
  ];

  const hasMenuSection = sampleSections
    .map((cat) => {
      const catItems = avail.filter((m) => m.cat === cat).slice(0, 6);
      if (catItems.length === 0) return null;
      return {
        '@type': 'MenuSection',
        name: cat,
        hasMenuItem: catItems.map((item) => ({
          '@type': 'MenuItem',
          name: item.name,
          description: item.desc,
          offers: {
            '@type': 'Offer',
            price: String(item.price),
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        })),
      };
    })
    .filter(Boolean);

  const restaurantNode: Record<string, unknown> = {
    '@type': 'Restaurant',
    '@id': `${origin}/#restaurant`,
    name: 'Panda Momo',
    alternateName: [
      'Chaipanda',
      'PandaMomo',
      'Chaipanda Rajnagar',
      'Panda Momo Rajnagar',
      'Risabh Chai Panda',
      'Rajnagar Viral Restaurant',
      'Digital Restro',
      'Digital Restaurant',
    ],
    description:
      'Panda Momo (Chaipanda Rajnagar) is a Digital Restro and café in Rajnagar known for handcrafted steamed, fried, kurkure and tandoori momos, kulhad masala chai, pizzas, maggi, rolls, and single-QR table ordering.',
    url: `${origin}/`,
    menu: `${origin}/menu`,
    hasMenu: {
      '@type': 'Menu',
      '@id': `${origin}/menu#digital-menu`,
      name: 'Panda Momo & Chaipanda Rajnagar Digital Restro Menu',
      url: `${origin}/menu`,
      ...(hasMenuSection.length > 0 ? { hasMenuSection } : {}),
    },
    servesCuisine: [
      'Momos',
      'Kulhad Chai',
      'Indian Street Food',
      'Pizza',
      'Maggi & Rolls',
      'Cafe Snacks',
    ],
    priceRange: '₹30 - ₹210',
    paymentAccepted: 'Cash, Card, UPI, Bank Transfer',
    currenciesAccepted: 'INR',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Rajnagar',
      addressCountry: 'IN',
    },
    areaServed: {
      '@type': 'City',
      name: 'Rajnagar',
    },
    image: [`${origin}/pwa-512x512.png`],
    sameAs: ['https://instagram.com/xarvind07'],
  };

  const webSiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: `${origin}/`,
    name: 'Panda Momo & Chaipanda Rajnagar – Digital Restro',
    alternateName: ['Chaipanda', 'PandaMomo', 'Digital Restro', 'Risabh Chai Panda'],
    description:
      'Single-QR digital restaurant ordering, live order tracker, visual floor plan dashboard, and café menu for Panda Momo (Chaipanda Rajnagar).',
    publisher: {
      '@id': `${origin}/#restaurant`,
    },
    inLanguage: 'en-IN',
  };

  const faqNode: Record<string, unknown> = {
    '@type': 'FAQPage',
    '@id': `${origin}/#faq`,
    mainEntity: SEO_FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [restaurantNode, webSiteNode, faqNode],
  };
}

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyDocumentSeo(
  hashOrPath: string,
  menuItems?: MenuItem[]
): RouteSeoMeta {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN;
  const meta = getRouteSeoMeta(hashOrPath, origin);

  if (typeof document !== 'undefined') {
    document.title = meta.title;
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'keywords', meta.keywords);
    upsertMetaTag('name', 'robots', meta.robots);
    upsertMetaTag('name', 'author', 'Panda Momo · Chaipanda Rajnagar · Risabh Chai Panda');
    upsertMetaTag('name', 'geo.placename', 'Rajnagar');
    upsertMetaTag('name', 'geo.country', 'IN');

    upsertLinkTag('canonical', meta.canonicalUrl);

    // Open Graph
    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:url', meta.canonicalUrl);
    upsertMetaTag('property', 'og:type', meta.ogType);
    upsertMetaTag(
      'property',
      'og:site_name',
      'Panda Momo · Chaipanda Rajnagar Digital Restro'
    );
    upsertMetaTag('property', 'og:locale', 'en_IN');
    upsertMetaTag('property', 'og:image', meta.imagePath);
    upsertMetaTag(
      'property',
      'og:image:alt',
      'Panda Momo & Chaipanda Rajnagar Digital Restro – Steaming Momos & Kulhad Chai'
    );

    // Twitter Cards
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:image', meta.imagePath);
    upsertMetaTag(
      'name',
      'twitter:image:alt',
      'Panda Momo & Chaipanda Rajnagar Digital Restro – Steaming Momos & Kulhad Chai'
    );

    // Schema.org JSON-LD
    let ldScript = document.getElementById(
      'panda-momo-jsonld'
    ) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'panda-momo-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    const graph = buildStructuredDataGraph(origin, menuItems);
    ldScript.textContent = JSON.stringify(graph);
  }

  return meta;
}

let analyticsInitialized = false;

/**
 * Safely initializes Google Search Console verification tag & Google Analytics 4
 * ONLY when valid environment variables (VITE_GOOGLE_SITE_VERIFICATION / VITE_GA_MEASUREMENT_ID)
 * are provided. Never injects fake IDs or broken trackers.
 */
export function initOptionalGoogleSeoIntegrations(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (analyticsInitialized) return;
  analyticsInitialized = true;

  const env =
    ((import.meta as unknown as { env?: Record<string, string | undefined> })
      .env) || {};

  const gscVerification = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
  if (gscVerification && gscVerification.length >= 10) {
    upsertMetaTag('name', 'google-site-verification', gscVerification);
  }

  const gaId = (env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (/^G-[A-Z0-9]{6,}$/i.test(gaId)) {
    const existing = document.querySelector(
      `script[src*="googletagmanager.com/gtag/js"]`
    );
    if (!existing) {
      const gtagScript = document.createElement('script');
      gtagScript.async = true;
      gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
        gaId
      )}`;
      document.head.appendChild(gtagScript);

      const w = window as unknown as {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };
      w.gtag('js', new Date());
      w.gtag('config', gaId, { anonymize_ip: true });
    }
  }
}

export function buildRobotsTxt(originInput?: string): string {
  const origin = normalizePublicOrigin(originInput);
  return [
    '# robots.txt for Panda Momo & Chaipanda Rajnagar (Digital Restro)',
    'User-agent: *',
    'Allow: /',
    'Allow: /menu',
    'Allow: /m',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /staff',
    'Disallow: /kitchen',
    'Disallow: /owner',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(
  originInput?: string,
  lastmodDate = '2026-12-01'
): string {
  const origin = normalizePublicOrigin(originInput);
  const urls = [
    {
      loc: `${origin}/`,
      changefreq: 'daily',
      priority: '1.0',
    },
    {
      loc: `${origin}/menu`,
      changefreq: 'daily',
      priority: '0.9',
    },
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmodDate}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

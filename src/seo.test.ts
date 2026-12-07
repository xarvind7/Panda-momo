import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSeed } from './data.ts';
import {
  buildDishImageAlt,
  buildRobotsTxt,
  buildSitemapXml,
  buildStructuredDataGraph,
  getRouteSeoMeta,
  SEO_FAQ_ITEMS,
  SEO_TARGET_KEYWORDS,
} from './seo.ts';

test('SEO Engine & Structured Data verification', async (t) => {
  const origin = 'https://ais-pre-mx3wpdl5uysyzskef2slxy-429441342401.asia-southeast1.run.app';

  await t.test('generates unique SEO titles, descriptions, canonicals, and robots directives per route', () => {
    const home = getRouteSeoMeta('#/', origin);
    const menu = getRouteSeoMeta('#/m', origin);
    const table3 = getRouteSeoMeta('#/t/3', origin);
    const admin = getRouteSeoMeta('#/admin', origin);
    const staff = getRouteSeoMeta('#/staff', origin);
    const kitchen = getRouteSeoMeta('#/kitchen', origin);
    const owner = getRouteSeoMeta('#/owner', origin);

    const titles = new Set([
      home.title,
      menu.title,
      table3.title,
      admin.title,
      staff.title,
      kitchen.title,
      owner.title,
    ]);
    assert.equal(titles.size, 7, 'Each route must have a unique SEO title');

    assert.ok(home.title.length >= 30 && home.title.length <= 60);
    assert.ok(home.description.length >= 120 && home.description.length <= 160);
    assert.equal(home.canonicalUrl, `${origin}/`);
    assert.ok(home.robots.includes('index, follow'));

    assert.equal(menu.canonicalUrl, `${origin}/menu`);
    assert.ok(menu.robots.includes('index, follow'));

    // Private operational consoles must be noindex, nofollow
    assert.equal(admin.robots, 'noindex, nofollow');
    assert.equal(staff.robots, 'noindex, nofollow');
    assert.equal(kitchen.robots, 'noindex, nofollow');
    assert.equal(owner.robots, 'noindex, nofollow');
  });

  await t.test('includes all required target keywords naturally', () => {
    const required = [
      'Chaipanda',
      'PandaMomo',
      'Chaipanda Rajnagar',
      'Rajnagar Viral Restaurant',
      'Digital Restro',
      'Panda Momo',
      'Risabh Chai Panda',
    ];
    for (const kw of required) {
      assert.ok(
        SEO_TARGET_KEYWORDS.includes(kw as (typeof SEO_TARGET_KEYWORDS)[number]),
        `Missing target keyword: ${kw}`
      );
    }
  });

  await t.test('builds valid Restaurant, WebSite, Menu, and FAQPage JSON-LD without fabricating unverified fields', () => {
    const seed = makeSeed(false);
    const ld = buildStructuredDataGraph(origin, seed.menu) as {
      '@context': string;
      '@graph': Array<Record<string, unknown>>;
    };

    assert.equal(ld['@context'], 'https://schema.org');
    assert.equal(ld['@graph'].length, 3);

    const restaurant = ld['@graph'][0];
    assert.equal(restaurant['@type'], 'Restaurant');
    assert.equal(restaurant.name, 'Panda Momo');
    assert.ok(Array.isArray(restaurant.alternateName));
    assert.ok((restaurant.alternateName as string[]).includes('Chaipanda Rajnagar'));
    assert.ok((restaurant.alternateName as string[]).includes('Risabh Chai Panda'));
    assert.equal(restaurant.priceRange, '₹30 - ₹210');

    // Must not invent unverified streetAddress, telephone, openingHours, or aggregateRating
    assert.equal(restaurant.telephone, undefined);
    assert.equal(restaurant.openingHours, undefined);
    assert.equal(restaurant.aggregateRating, undefined);

    const faq = ld['@graph'][2];
    assert.equal(faq['@type'], 'FAQPage');
    assert.equal((faq.mainEntity as unknown[]).length, SEO_FAQ_ITEMS.length);
  });

  await t.test('builds descriptive dish image alt text and valid robots.txt + sitemap.xml', () => {
    const alt = buildDishImageAlt({
      name: 'Veg Steamed Momo (8 pc)',
      cat: 'Momos & Pizza',
      price: 80,
    });
    assert.ok(alt.includes('Veg Steamed Momo (8 pc)'));
    assert.ok(alt.includes('Panda Momo & Chaipanda Rajnagar Digital Restro'));

    const robots = buildRobotsTxt(origin);
    assert.ok(robots.includes('Allow: /menu'));
    assert.ok(robots.includes('Disallow: /admin'));
    assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));

    const sitemap = buildSitemapXml(origin, '2026-12-01');
    assert.ok(sitemap.includes(`<loc>${origin}/</loc>`));
    assert.ok(sitemap.includes(`<loc>${origin}/menu</loc>`));
  });
});

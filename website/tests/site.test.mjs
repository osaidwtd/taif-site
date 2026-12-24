// Checks the built files. Run through `npm test`, which builds first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { CONTACT, DEVELOPER, LEGAL_ADDED, LEGAL_UPDATED, SITE, STORES } from '../src/config.mjs';

const dist = new URL('../dist/', import.meta.url);
const read = (f) => readFileSync(new URL(f, dist), 'utf8');
const html = readdirSync(dist).filter((f) => f.endsWith('.html'));
const pages = Object.fromEntries(html.map((f) => [f, read(f)]));
const ids = (h) => [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
const text = (h) => h.replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const words = (s) => s.replace(/[•\-\s]+/g, ' ').trim();

test('the six pages exist, Arabic and right-to-left, one h1 and a unique title each', () => {
  assert.deepEqual(html.sort(), ['404.html', 'contact.html', 'download.html', 'index.html', 'privacy.html', 'terms.html']);
  const titles = new Set();
  for (const [f, h] of Object.entries(pages)) {
    assert.match(h, /<html lang="ar" dir="rtl">/, f);
    assert.equal(h.match(/<h1/g).length, /privacy|terms/.test(f) ? 2 : 1, `${f} h1`); // legal: one per language
    titles.add(h.match(/<title>(.+?)<\/title>/)[1]);
    assert.match(h, /<meta name="description" content=".{15,170}">/, f);
    assert.equal(new Set(ids(h)).size, ids(h).length, `${f} duplicate ids`);
  }
  assert.equal(titles.size, html.length);
});

test('every internal link, anchor and file resolves', () => {
  for (const [f, h] of Object.entries(pages)) {
    const refs = [...h.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
    for (const m of h.matchAll(/srcset="([^"]+)"/g)) refs.push(...m[1].split(', ').map((s) => s.split(' ')[0]));
    for (const ref of refs) {
      const [path, hash] = ref.replace(/\?.*$/, '').split('#');
      const file = path === '/' ? 'index.html' : path.slice(1);
      assert.ok(existsSync(new URL(file, dist)), `${f} -> ${ref}`);
      if (hash) assert.ok(ids(pages[file]).includes(hash), `${f} -> ${ref} anchor`);
    }
  }
  for (const m of read('site.css').matchAll(/url\((\/[^)]+)\)/g)) assert.ok(existsSync(new URL(m[1].slice(1), dist)), m[1]);
});

test('external links go only to the approved addresses', () => {
  const ok = new Set([STORES.ios, STORES.android, CONTACT.whatsapp, CONTACT.instagram, DEVELOPER]);
  for (const [f, h] of Object.entries(pages)) {
    for (const [tag, url] of h.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>/g)) {
      assert.ok(ok.has(url), `${f}: ${url}`);
      assert.match(tag, /rel="noopener"/, f);
    }
    assert.ok(h.includes(`href="${DEVELOPER}"`), `${f} developer link`);
  }
});

test('both real store links are on every page that sells the app', () => {
  assert.equal(STORES.ios, 'https://apps.apple.com/il/app/id6759470182');
  assert.equal(STORES.android, 'https://play.google.com/store/apps/details?id=com.taif.app');
  for (const f of ['index.html', 'download.html', 'contact.html']) for (const u of [STORES.ios, STORES.android]) assert.ok(pages[f].includes(`href="${u}"`), `${f} ${u}`);
  assert.ok(read('site.js').includes(STORES.ios) && read('site.js').includes(STORES.android), 'script fallback links');
  for (const f of html) assert.ok(pages[f].includes('data-store-link'), `${f} header button`);
});

test('legal pages carry the published wording in both languages, plus the approved additions and nothing else', () => {
  for (const name of ['privacy', 'terms']) {
    const old = readFileSync(new URL(`../../${name}.html`, import.meta.url), 'utf8');
    for (const lang of ['ar', 'en']) {
      const before = old.match(new RegExp(`id="content-${lang}"[^>]*>([\\s\\S]*?)</div>`))[1];
      const now = pages[`${name}.html`].match(new RegExp(`<section id="${lang}"[\\s\\S]*?</section>`))[0].replace(/^[\s\S]*?<p class="note">.*?<\/p>/, '');
      const added = LEGAL_ADDED[name]?.[lang];
      const said = words(text(now)).split(added ? `${words(added)} ` : '\0');
      assert.equal(said.length, added ? 2 : 1, `${name} ${lang}: the addition appears once`);
      assert.equal(said.join(''), words(text(before)), `${name} ${lang}`);
      assert.ok(pages[`${name}.html`].includes(LEGAL_UPDATED[name][lang]), `${name} ${lang} date`);
    }
    if (!LEGAL_ADDED[name]) assert.ok(old.includes(pages[`${name}.html`].match(/آخر تحديث: [^<]+/)[0]), `${name}: no change, so the old date`);
  }
});

test('search files point at the public domain', () => {
  assert.equal(SITE, 'https://madebytaif.com');
  const map = read('sitemap.xml');
  for (const p of ['/', '/download.html', '/contact.html', '/privacy.html', '/terms.html']) assert.ok(map.includes(`<loc>${SITE}${p}</loc>`), p);
  assert.ok(!map.includes('404'));
  assert.ok(read('robots.txt').includes(`Sitemap: ${SITE}/sitemap.xml`));
  assert.match(pages['404.html'], /noindex/);
  for (const [f, h] of Object.entries(pages)) {
    if (f !== '404.html') assert.ok(h.includes(`<link rel="canonical" href="${SITE}/${f === 'index.html' ? '' : f}">`), f);
    JSON.parse(h.match(/ld\+json">([\s\S]*?)<\/script>/)[1]);
  }
  JSON.parse(read('site.webmanifest'));
});

test('nothing inline that the content policy would block, and no third-party requests', () => {
  const { site, headers } = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8')).hosting;
  assert.equal(site, 'taif-made');
  const own = headers.filter((rule) => !rule.source.startsWith('/admin'));
  assert.match(JSON.stringify(own), /default-src 'none'; script-src 'self'; style-src 'self';/);
  assert.ok(!/unsafe-/.test(JSON.stringify(own)));
  for (const [f, h] of Object.entries(pages)) {
    assert.ok(!/ style="| on[a-z]+="|<style|<script>/.test(h), f);
    assert.ok(!/(?:src|srcset)="https?:/.test(h), f);
  }
});

test('/admin leads the staff to the panel, and no page tells about it', () => {
  const { redirects, rewrites, headers } = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8')).hosting;
  const forwards = redirects.filter((r) => r.source.startsWith('/admin'));
  if (existsSync(new URL('admin/', dist))) {
    // the panel itself stands here, with its own and stricter protection
    assert.deepEqual(forwards, []);
    assert.deepEqual(rewrites, [{ source: '/admin{,/!(assets){,/**}}', destination: '/admin/index.html' }]);
    for (const [, ref] of read('admin/index.html').matchAll(/(?:src|href)="(\/[^"]*)"/g)) assert.ok(existsSync(new URL(ref.slice(1), dist)), ref);
    const has = (source) => Object.fromEntries(headers.find((rule) => rule.source === source).headers.map((h) => [h.key, h.value]));
    const panel = has('/admin{,/**}');
    assert.match(panel['X-Robots-Tag'], /noindex/);
    assert.match(panel['Content-Security-Policy'], /default-src 'none'.*frame-ancestors 'none'/);
    assert.equal(panel['Cache-Control'], 'no-cache');
    assert.ok(!('X-Robots-Tag' in has('!/admin{,/**}')), 'the shop itself is found by search engines');
  } else {
    assert.deepEqual(forwards, [{ source: '/admin{,/**}', destination: 'https://taif-app-f0cbb.web.app/', type: 302 }]);
  }
  for (const text of [...Object.values(pages), read('sitemap.xml'), read('robots.txt')]) assert.ok(!/\/admin|taif-app-f0cbb/.test(text));
});

test('every image has alt text and a size, and stays light', () => {
  for (const [f, h] of Object.entries(pages)) for (const [t] of h.matchAll(/<img [^>]+>/g)) assert.match(t, /width="\d+".*height="\d+".*alt="/, `${f}: ${t}`);
  for (const f of readdirSync(new URL('img/', dist))) assert.ok(statSync(new URL(`img/${f}`, dist)).size < 110_000, f);
});

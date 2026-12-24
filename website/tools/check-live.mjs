// node tools/check-live.mjs [address]   Checks a deployed copy from the outside. Reads only.
import { existsSync } from 'node:fs';
const base = (process.argv[2] || 'https://madebytaif.com').replace(/\/$/, '');
const panel = existsSync(new URL('../admin-panel.json', import.meta.url)); // it stands here, or /admin only forwards to it
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info && `  ${info}`}`); };
const get = (path, o = {}) => fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...o });

await Promise.all([
  ...[['/', 'هدايا تحمل كلماتك'], ['/download.html', 'حمّل تطبيق طَيف'], ['/contact.html', 'تواصل معنا'], ['/privacy.html', 'سياسة الخصوصية'], ['/terms.html', 'الشروط والأحكام'], ['/accessibility.html', 'بيان إتاحة الوصول']].map(async ([p, words]) => {
    const r = await get(p); const h = await r.text();
    ok(`${p} answers 200 with its own content`, r.status === 200 && h.includes(words), String(r.status));
    ok(`${p} links to owtdfly.com and has the app button`, h.includes('href="https://owtdfly.com"') && h.includes('data-store-link'));
    ok(`${p} has the accessibility menu and its statement`, h.includes('class="access-btn"') && h.includes('id="access"') && h.includes('href="/accessibility.html"'));
    if (p === '/') {
      ok('policy headers', /default-src 'none'/.test(r.headers.get('content-security-policy') || '') && r.headers.get('x-content-type-options') === 'nosniff');
      ok('forced HTTPS (HSTS)', !!r.headers.get('strict-transport-security'));
      const assets = [...new Set([...h.matchAll(/(?:src|href)="(\/[^"#]+\.(?:css|js|webp|svg|png|ico|woff2|webmanifest)[^"]*)"/g)].map((m) => m[1]))];
      const codes = await Promise.all(assets.map(async (a) => (await get(a)).status));
      ok(`${assets.length} files of the home page`, codes.every((c) => c === 200));
    }
  }),
  ...['/robots.txt', '/sitemap.xml', '/favicon.ico', '/og.jpg'].map(async (p) => ok(p, (await get(p)).status === 200)),
  ...[['/privacy', '/privacy.html'], ['/terms', '/terms.html'], ['/contact', '/contact.html'], ['/support', '/contact.html'], ['/download', '/download.html'], ['/accessibility', '/accessibility.html']].map(async ([p, to]) => { const r = await get(p); ok(`${p} forwards to ${to}`, r.status === 301 && (r.headers.get('location') || '').endsWith(to)); }),
  ...(panel
    ? [
        (async () => { const r = await get('/admin'); ok('/admin leads to /admin/', r.status === 301 && /^(https?:\/\/[^/]+)?\/admin\/$/.test(r.headers.get('location') || ''), `${r.status} ${r.headers.get('location')}`); })(),
        ...['/admin/', '/admin/orders', '/admin/login'].map(async (p) => {
          const r = await get(p); const h = await r.text(); const has = (k) => r.headers.get(k) || '';
          ok(`${p} is the admin panel, protected`, r.status === 200 && h.includes('id="root"') && h.includes('src="/admin/assets/') && /noindex/.test(has('x-robots-tag')) && /recaptcha/.test(has('content-security-policy')) && has('x-frame-options') === 'DENY' && has('cache-control') === 'no-cache', String(r.status));
        }),
        (async () => { const h = await (await get('/admin/')).text(); const files = [...h.matchAll(/(?:src|href)="(\/admin\/[^"]+)"/g)].map((m) => m[1]); const all = await Promise.all(files.map(async (f) => { const r = await get(f); return r.status === 200 && /max-age=3600/.test(r.headers.get('cache-control') || ''); })); ok(`${files.length} files of the admin panel`, files.length > 3 && all.every(Boolean)); })(),
        (async () => ok('a file the panel no longer has is a real 404', (await get('/admin/assets/none.js')).status === 404))(),
      ]
    : ['/admin', '/admin/', '/admin/orders'].map(async (p) => { const r = await get(p); ok(`${p} forwards to the admin panel, for now`, r.status === 302 && r.headers.get('location') === 'https://taif-app-f0cbb.web.app/', `${r.status} ${r.headers.get('location')}`); })),
  (async () => ok('unknown page is a real 404', (await get('/no-such-page')).status === 404))(),
  (async () => { const r = await fetch(base.replace('https:', 'http:') + '/', { redirect: 'manual' }); ok('http forwards to https', r.status === 301 && (r.headers.get('location') || '').startsWith('https://')); })().catch((e) => ok('http forwards to https', false, e.message)),
  (async () => { const j = await (await fetch('https://itunes.apple.com/lookup?id=6759470182&country=il')).json(); ok('App Store listing', j.results?.[0]?.bundleId === 'com.owtdfly.taif', `${j.results?.[0]?.trackName} ${j.results?.[0]?.version}`); })(),
  (async () => { const r = await fetch('https://play.google.com/store/apps/details?id=com.taif.app&hl=ar&gl=IL'); ok('Google Play listing', r.status === 200 && (await r.text()).includes('طَيف')); })(),
  (async () => { const h = await (await fetch('https://taif-app-f0cbb.web.app/')).text(); ok('the old address of the admin panel still leads to it', !h.includes('هدايا تحمل كلماتك') && h.includes('id="root"')); })(),
  ...['privacy', 'terms'].map(async (p) => ok(`old ${p} address still answers`, (await fetch(`https://osaidwtd.github.io/taif-site/${p}.html`)).status === 200)),
]).catch((e) => ok(base, false, e.cause?.code || e.message));
console.log(bad ? `\n${bad} failed` : '\nall good');
process.exit(bad ? 1 : 0);

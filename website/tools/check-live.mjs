// node tools/check-live.mjs [address]   Checks a deployed copy from the outside. Reads only.
const base = (process.argv[2] || 'https://madebytaif.com').replace(/\/$/, '');
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info && `  ${info}`}`); };
const get = (path, o = {}) => fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...o });

await Promise.all([
  ...[['/', 'هدايا تحمل كلماتك'], ['/download.html', 'حمّل تطبيق طَيف'], ['/contact.html', 'تواصل معنا'], ['/privacy.html', 'سياسة الخصوصية'], ['/terms.html', 'الشروط والأحكام']].map(async ([p, words]) => {
    const r = await get(p); const h = await r.text();
    ok(`${p} answers 200 with its own content`, r.status === 200 && h.includes(words), String(r.status));
    ok(`${p} links to owtdfly.com and has the app button`, h.includes('href="https://owtdfly.com"') && h.includes('data-store-link'));
    if (p === '/') {
      ok('policy headers', /default-src 'none'/.test(r.headers.get('content-security-policy') || '') && r.headers.get('x-content-type-options') === 'nosniff');
      ok('forced HTTPS (HSTS)', !!r.headers.get('strict-transport-security'));
      const assets = [...new Set([...h.matchAll(/(?:src|href)="(\/[^"#]+\.(?:css|js|webp|svg|png|ico|woff2|webmanifest)[^"]*)"/g)].map((m) => m[1]))];
      const codes = await Promise.all(assets.map(async (a) => (await get(a)).status));
      ok(`${assets.length} files of the home page`, codes.every((c) => c === 200));
    }
  }),
  ...['/robots.txt', '/sitemap.xml', '/favicon.ico', '/og.jpg'].map(async (p) => ok(p, (await get(p)).status === 200)),
  ...[['/privacy', '/privacy.html'], ['/terms', '/terms.html'], ['/contact', '/contact.html'], ['/support', '/contact.html'], ['/download', '/download.html']].map(async ([p, to]) => { const r = await get(p); ok(`${p} forwards to ${to}`, r.status === 301 && (r.headers.get('location') || '').endsWith(to)); }),
  ...['/admin', '/admin/', '/admin/orders'].map(async (p) => { const r = await get(p); ok(`${p} forwards to the admin panel, for now`, r.status === 302 && r.headers.get('location') === 'https://taif-app-f0cbb.web.app/', `${r.status} ${r.headers.get('location')}`); }),
  (async () => ok('unknown page is a real 404', (await get('/no-such-page')).status === 404))(),
  (async () => { const r = await fetch(base.replace('https:', 'http:') + '/', { redirect: 'manual' }); ok('http forwards to https', r.status === 301 && (r.headers.get('location') || '').startsWith('https://')); })().catch((e) => ok('http forwards to https', false, e.message)),
  (async () => { const j = await (await fetch('https://itunes.apple.com/lookup?id=6759470182&country=il')).json(); ok('App Store listing', j.results?.[0]?.bundleId === 'com.owtdfly.taif', `${j.results?.[0]?.trackName} ${j.results?.[0]?.version}`); })(),
  (async () => { const r = await fetch('https://play.google.com/store/apps/details?id=com.taif.app&hl=ar&gl=IL'); ok('Google Play listing', r.status === 200 && (await r.text()).includes('طَيف')); })(),
  (async () => { const h = await (await fetch('https://taif-app-f0cbb.web.app/')).text(); ok('admin panel is still the admin panel', !h.includes('هدايا تحمل كلماتك') && h.includes('id="root"')); })(),
  ...['privacy', 'terms'].map(async (p) => ok(`old ${p} address still answers`, (await fetch(`https://osaidwtd.github.io/taif-site/${p}.html`)).status === 200)),
]).catch((e) => ok(base, false, e.cause?.code || e.message));
console.log(bad ? `\n${bad} failed` : '\nall good');
process.exit(bad ? 1 : 0);

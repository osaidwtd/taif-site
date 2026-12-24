// Builds dist/ from src/ and static/. No framework: plain pages, one stylesheet, one script.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { SITE, STORES } from './src/config.mjs';
import { pages } from './src/pages.mjs';
import { layout } from './src/layout.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
cpSync(join(root, 'static'), dist, { recursive: true, filter: (p) => !p.endsWith('.DS_Store') });
// The shop's admin panel, see tools/take-admin.mjs
if (existsSync(join(root, 'admin-panel'))) cpSync(join(root, 'admin-panel'), join(dist, 'admin'), { recursive: true });

const version = {};
for (const file of ['site.css', 'boot.js', 'site.js']) {
  const body = readFileSync(join(root, 'src', file));
  version[file] = createHash('sha256').update(body).digest('hex').slice(0, 10);
  writeFileSync(join(dist, file), body);
}

for (const os of ['ios', 'android']) {
  const svg = await QRCode.toString(STORES[os], { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#1f4f47', light: '#ffffff' } });
  writeFileSync(join(dist, 'img', `qr-${os}.svg`), svg);
}

for (const page of pages) writeFileSync(join(dist, page.file), layout(page, version));

const urls = pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n');
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(join(dist, 'site.webmanifest'), JSON.stringify({
  name: 'طَيف', short_name: 'طَيف', lang: 'ar', dir: 'rtl', start_url: '/', display: 'browser',
  background_color: '#fdfcf9', theme_color: '#fdfcf9',
  icons: [192, 512].map((s) => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
}));
console.log(`built ${pages.length} pages`);

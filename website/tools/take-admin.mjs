// node tools/take-admin.mjs <apps/taif-admin-web of the app's repository> <its build for /admin> [--dev]
//
// Puts the shop's admin panel under /admin of this site: its files into
// admin-panel/, its protection (headers) into firebase.json. Both are committed
// here, so a later deploy of the website brings the panel along and cannot lose it.
// --dev takes a build for the test project, for a try on this computer only.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [from, built, mode] = process.argv.slice(2);
const root = fileURLToPath(new URL('..', import.meta.url));
const stop = (why) => { console.error(`Refused: ${why}`); process.exit(1); };
if (!from || !built) stop('say where the admin and its build are');

// ── is it the right build? ──────────────────────────────────────────────────
const page = readFileSync(join(built, 'index.html'), 'utf8');
const refs = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
if (!refs.length || refs.some((ref) => !ref.startsWith('/admin/'))) stop('it was not built for /admin (npm run build:domain)');
for (const ref of refs) if (!existsSync(join(built, ref.slice('/admin/'.length)))) stop(`${ref} is missing`);
const scripts = readdirSync(join(built, 'assets')).filter((file) => file.endsWith('.js')).map((file) => readFileSync(join(built, 'assets', file), 'utf8')).join('\n');
const project = /projectId:\s*["'`]([\w-]+)["'`]/.exec(scripts)?.[1];
const wanted = mode === '--dev' ? 'taif-app-dev' : 'taif-app-f0cbb';
if (project !== wanted) stop(`it works with "${project}", not with "${wanted}"`);
const version = execFileSync('git', ['-C', from, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

// ── its files ───────────────────────────────────────────────────────────────
const panel = join(root, 'admin-panel');
if (resolve(built).startsWith(panel)) stop('the build is inside this site');
rmSync(panel, { recursive: true, force: true });
cpSync(built, panel, { recursive: true });
writeFileSync(join(root, 'admin-panel.json'), `${JSON.stringify({ version, project }, null, 2)}\n`);

// ── its address and its headers ─────────────────────────────────────────────
const file = join(root, 'firebase.json');
const config = JSON.parse(readFileSync(file, 'utf8'));
const { hosting } = config;
const own = JSON.parse(readFileSync(join(from, 'firebase.json'), 'utf8')).hosting.headers;
const under = { '!/__/**': '/admin{,/**}', '**/*.@(js|css|woff2|png|svg|ico)': '/admin/**/*.@(js|css|woff2|png|svg|ico)' };
hosting.redirects = hosting.redirects.filter((rule) => !rule.source.startsWith('/admin'));
// a file that is gone stays a 404: the panel then loads itself anew
hosting.rewrites = [{ source: '/admin{,/!(assets){,/**}}', destination: '/admin/index.html' }];
const [everywhere, ...rest] = hosting.headers.filter((rule) => !rule.source.startsWith('/admin'));
hosting.headers = [
  { ...everywhere, source: '!/admin{,/**}' },
  ...rest,
  ...own.map((rule) => ({ ...rule, source: under[rule.source] ?? stop(`firebase.json of the admin has a new rule "${rule.source}": say here where it belongs`) })),
];
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(`The admin panel ${version.slice(0, 9)} (${project}) stands under /admin.`);

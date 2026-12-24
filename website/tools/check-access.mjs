// node tools/check-access.mjs [address]   Every page in every choice of the accessibility menu, in Chromium and WebKit:
//   1. axe with the rules of WCAG 2.1 A and AA; for the gray and the inverted colours the contrast is worked out again from the changed colours,
//      and where words stand on a photo or a gradient, it is measured on the picture of the page
//   2. nothing wider than the screen, cut off or spilling over, from 320 to 1440 px, also with the text spacing of WCAG 1.4.12
//   3. everything by keyboard: order, a focus that is seen, also inside the menu
//   4. what is chosen stays: next page, other tab, "back"; and nothing breaks without storage or without script
//   5. every choice does what it says, and the button is always within reach
// Needs playwright and axe-core, which the site itself does not use:  npm i --no-save playwright axe-core
// or TOOLS=/a/folder/with/both/  (a folder that holds node_modules). A copy to check:  npx firebase serve --only hosting
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(process.env.TOOLS ? `${process.env.TOOLS.replace(/\/$/, '')}/x.js` : import.meta.url);
const pw = require('playwright');
const AXE = readFileSync(process.env.AXE || require.resolve('axe-core/axe.min.js'), 'utf8');
const base = (process.argv[2] || 'http://localhost:5000').replace(/\/$/, '') + '/';
const ONLY = new RegExp(process.env.ONLY || '.');

const PAGES = ['', 'download.html', 'contact.html', 'privacy.html', 'privacy.html#en', 'terms.html', 'terms.html#en', 'accessibility.html', 'accessibility.html#he', 'accessibility.html#en', 'no-such-page'];
const CHOICES = [{}, { colors: 'contrast' }, { colors: 'gray' }, { colors: 'invert' }, { text: 'lg' }, { text: 'xl' }, { text: 'xxl' }, { font: true }, { spacing: true }, { links: true, headings: true }, { images: true }, { motion: true, cursor: true },
  { text: 'xxl', colors: 'contrast', font: true, spacing: true, links: true, headings: true, motion: true, cursor: true, images: true }];
const PHONE = { hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' };
let bad = 0, count = 0;
const ok = (name, faults) => { count++; const list = [faults].flat().filter(Boolean); if (list.length) bad++; if (list.length || process.env.ALL) console.log(`${list.length ? 'FAIL' : 'PASS'}  ${name}${list.map((f) => `\n        ${f}`).join('')}`); };

// The contrast of two colours after a colour matrix (css filter effects, on the sRGB values as they are)
const GRAY = [[.2126, .7152, .0722], [.2126, .7152, .0722], [.2126, .7152, .0722]];
const TURN = [[-.574, 1.43, .144], [.426, .43, .144], [.426, 1.43, -.856]]; // hue-rotate(180deg)
const through = { gray: (c) => GRAY.map((r) => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]), invert: (c) => TURN.map((r) => r[0] * (1 - c[0]) + r[1] * (1 - c[1]) + r[2] * (1 - c[2])).map((v) => Math.min(1, Math.max(0, v))) };
const light = (c) => { const [r, g, b] = c.map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

const visit = async (browser, choice, page, options = {}) => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', ...options });
  if (choice) await c.addInitScript((v) => { try { if (!sessionStorage.length) { sessionStorage.setItem('started', '1'); localStorage.setItem('taif-access', v); } } catch { /* off */ } }, JSON.stringify(choice));
  const p = await c.newPage(); p.faults = [];
  p.on('pageerror', (e) => p.faults.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) p.faults.push(m.text().slice(0, 200)); });
  await p.goto(base + page); await p.evaluate(() => document.fonts.ready); return p;
};
const say = (choice) => Object.entries(choice).map(([k, v]) => (v === true ? k : v)).join('+') || 'as it is';

// Words on photos and gradients: axe leaves them open. The page is photographed without its words, and each word's colour is held against what is behind it.
async function measured(p, open, change) {
  await p.waitForFunction(() => document.getAnimations().every((x) => x.playState !== 'running'), null, { timeout: 3000 }).catch(() => {}); // the download bar slides in
  await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { e.dataset.ink = getComputedStyle(e).color; if (e.matches('h1 svg')) e.style.setProperty('visibility', 'hidden'); } }); // the line under a word is not behind it
  await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) e.style.setProperty('color', 'transparent', 'important'); });
  const look = (list) => p.evaluate((list) => list.map(({ at, need }) => { const e = document.querySelector(at), range = document.createRange(); range.selectNodeContents(e);
    return { at, need, color: e.dataset.ink, boxes: [...range.getClientRects()].filter((b) => b.width > 2 && b.height > 2).map((b) => [b.left + scrollX, b.top + scrollY, b.width, b.height].map(Math.round)) }; }), list);
  const width = p.viewportSize().width, away = (x) => x.boxes.some(([l, , w]) => l < 0 || l + w > width);
  const first = await look(open), out = [];
  for (const words of [first.filter((x) => !away(x)), ...first.filter(away).map((x) => [x])]) {
    if (!words.length) continue;
    let list = words; const swiped = words.some(away);
    if (swiped) { // a photo of the whole page would swipe the row back
      await p.evaluate((at) => document.querySelector(at).scrollIntoView({ inline: 'center', block: 'center', behavior: 'instant' }), words[0].at);
      const y = await p.evaluate(() => scrollY); list = (await look(words)).map((x) => ({ ...x, boxes: x.boxes.map(([l, t, w, h]) => [l, t - y, w, h]) }));
    }
    const shot = (await p.screenshot({ fullPage: !swiped })).toString('base64');
    const q = await p.context().newPage(); // an empty page: the site's own policy allows no data: pictures
    const behind = await q.evaluate(async ({ shot, list }) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (c) => c.charCodeAt(0))])); const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }); const pen = canvas.getContext('2d'); pen.drawImage(image, 0, 0);
      return list.map(({ boxes }) => { const seen = {}; for (const [x, y, w, h] of boxes) { const d = pen.getImageData(x, y, w, h).data; for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3]) { const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; seen[v] = (seen[v] || 0) + 1; } } return Object.entries(seen).map(([v, n]) => [+v, n]); }); }, { shot, list });
    await q.close();
    list.forEach(({ at, need, color }, i) => {
      const ink = color.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255), now = change ? change(ink) : ink; // the picture has gone through the filter already
      const all = behind[i].map(([v, n]) => [ratio(now, [v >> 16, (v >> 8) & 255, v & 255].map((x) => x / 255)), n]).sort((a, b) => a[0] - b[0]); const many = all.reduce((sum, x) => sum + x[1], 0);
      let sum = 0, worst = 99; for (const [r, n] of all) { sum += n; worst = r; if (sum > many * .01) break; } // but for single points
      out.push({ at, need, worst, many });
    });
  }
  return out;
}

async function axe(browser, engine) {
  for (const choice of CHOICES) for (const page of PAGES) for (const [size, options] of [['computer', {}], ['tablet', { ...PHONE, viewport: { width: 820, height: 1180 } }], ['phone', { ...PHONE, viewport: { width: 390, height: 844 } }]]) {
    if (size === 'tablet' && !['as it is', 'contrast', 'xxl'].includes(say(choice))) continue;
    const name = `axe  ${engine}  ${say(choice)}  /${page}  ${size}`; if (!ONLY.test(name)) continue;
    const p = await visit(browser, choice, page, options); let extra = null;
    for (const part of ['page', 'menu']) {
      if (part === 'menu') { if (page) continue; await p.click('.access-btn'); }
      // Straight through the protocol: the page's own policy refuses added scripts, and stays on.
      await p.evaluate(AXE);
      const r = await p.evaluate(async (menu) => { const r = await axe.run(menu ? '#access' : document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'], resultTypes: ['violations', 'incomplete', 'passes'] });
        const pairs = [...r.passes, ...r.incomplete].filter((x) => x.id === 'color-contrast').flatMap((x) => x.nodes).map((n) => ({ at: n.target.join(' '), ...n.any[0]?.data }));
        const left = r.incomplete.filter((x) => x.id === 'color-contrast').flatMap((x) => x.nodes).map((n) => ({ at: n.target.join(' '), need: parseFloat(n.any[0]?.data?.expectedContrastRatio) || 4.5 }));
        return { left, v: r.violations.map((x) => `${x.id} (${x.impact}): ${x.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`), open: r.incomplete.filter((x) => x.id !== 'color-contrast').flatMap((x) => x.nodes.map((n) => `not decided: ${x.id}: ${n.target.join(' ')}`)), pairs }; }, part === 'menu');
      const change = through[choice.colors];
      const weak = change ? r.pairs.filter((x) => x.fgColor && x.bgColor).map((x) => ({ ...x, now: ratio(change(rgb(x.fgColor)), change(rgb(x.bgColor))) })).filter((x) => x.now < parseFloat(x.expectedContrastRatio)).map((x) => `contrast ${x.now.toFixed(2)} instead of ${x.expectedContrastRatio}: ${x.at} ${x.fgColor} on ${x.bgColor}`) : [];
      const more = part === 'menu' || !r.left.length ? [] : await measured(await visit(browser, choice, page, options).then((x) => { extra = x; return x; }), r.left, change);
      if (process.env.ALL && more.length) console.log(`      measured on the picture: ${more.map((x) => `${x.at} ${x.worst.toFixed(1)}`).join(', ')}`);
      ok(`${name}  ${part}`, [...r.v, ...r.open, ...weak.slice(0, 6), ...more.filter((x) => x.many < 20 || x.worst < x.need).map((x) => `contrast ${x.worst.toFixed(2)} instead of ${x.need}: ${x.at}`), ...p.faults]);
      await extra?.context().close(); extra = null;
    }
    await p.context().close();
  }
}

async function fit(browser, engine) {
  const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932], [600, 900], [744, 1133], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900], [844, 390]];
  for (const choice of [...CHOICES, 'WCAG 1.4.12']) for (const page of PAGES) {
    const own = typeof choice === 'string'; const name = `fits  ${engine}  ${own ? choice : say(choice)}  /${page}`; if (!ONLY.test(name)) continue;
    const p = await visit(browser, own ? {} : choice, page); const faults = [];
    if (own) await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { e.style.setProperty('line-height', '1.5', 'important'); e.style.setProperty('word-spacing', '.16em', 'important'); e.style.setProperty('letter-spacing', '.12em', 'important'); if (e.tagName === 'P') e.style.setProperty('margin-bottom', '2em', 'important'); } });
    for (const [width, height] of SIZES) for (const menu of page ? [false] : [false, true]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(50);
      if (menu) await p.evaluate(() => document.querySelector('.access-btn').click());
      const found = await p.evaluate((menu) => {
        const W = document.documentElement.clientWidth, out = []; const name = (e) => `${e.tagName.toLowerCase()}${[...e.classList].map((c) => `.${c}`).join('')} "${(e.textContent || '').trim().slice(0, 24)}"`;
        if (document.documentElement.scrollWidth > W) out.push(`page ${document.documentElement.scrollWidth} px wide`);
        const scrolls = (e) => { for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX) && !x.matches('dialog')) return true; return false; };
        for (const e of document.querySelectorAll(menu ? '#access *' : 'body *')) {
          if (!e.checkVisibility({ visibilityProperty: true }) || e.closest('svg') || (!menu && e.closest('dialog')) || e.matches('.menu-label, .skip, .badge-android img')) continue;
          const own = [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()); if (!own && !e.matches('a, button, img, input')) continue;
          const b = e.getBoundingClientRect(); if (!b.width || scrolls(e)) continue;
          if (b.left < -1 || b.right > W + 1) { out.push(`outside: ${name(e)} ${Math.round(b.left)} to ${Math.round(b.right)}`); continue; }
          if (!own) continue;
          const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect();
          for (let x = e; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x), q = x.getBoundingClientRect(); if ((/hidden|clip/.test(o.overflowX) && (t.left < q.left - 1 || t.right > q.right + 1)) || (/hidden|clip/.test(o.overflowY) && (t.top < q.top - 6 || t.bottom > q.bottom + 6))) { out.push(`cut: ${name(e)}`); break; } }
          if (t.width > b.width + 2 && !e.closest('.traced')) out.push(`spills over: ${name(e)}`);
        }
        const box = document.querySelector('#access').getBoundingClientRect(); if (menu && (box.top < 0 || box.bottom > innerHeight + 1)) out.push(`menu ${Math.round(box.top)} to ${Math.round(box.bottom)} of ${innerHeight}`);
        return [...new Set(out)].slice(0, 4);
      }, menu);
      faults.push(...found.map((f) => `${width}x${height}${menu ? ' menu' : ''}  ${f}`));
      if (menu) await p.keyboard.press('Escape');
    }
    ok(name, faults); await p.context().close();
  }
}

async function keys(browser, engine) {
  const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's Tab leaves links out unless it is told otherwise
  for (const choice of [{}, { colors: 'contrast' }, { colors: 'invert' }, { text: 'xxl' }, { links: true, headings: true }, { links: true, colors: 'contrast' }]) for (const page of PAGES.filter((x) => !x.includes('#'))) for (const width of [1280, 820, 390]) {
    const name = `keys  ${engine}  ${say(choice)}  /${page}  ${width}`; if (!ONLY.test(name)) continue;
    const p = await visit(browser, choice, page, { viewport: { width, height: 844 } }); const faults = [];
    const wanted = await p.evaluate(() => [...document.querySelectorAll('a[href], button, summary, input, [tabindex="0"]')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('dialog') && e.tabIndex >= 0).map((e, i) => { const s = getComputedStyle(e); e.dataset.n = i; e.dataset.before = `${s.outline} ${s.outlineOffset}`; return `${e.tagName} ${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)}`; }));
    const seen = [];
    for (let i = 0; i < wanted.length + 3; i++) {
      await p.keyboard.press(tab);
      const at = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e), b = e.getBoundingClientRect();
        const cover = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.min(innerHeight - 2, Math.max(1, b.top + Math.min(b.height / 2, innerHeight / 2))));
        return { n: +e.dataset.n, ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 && `${s.outline} ${s.outlineOffset}` !== e.dataset.before, inside: b.bottom > 0 && b.top < innerHeight, free: !cover || e.contains(cover) || cover.contains(e), what: `${e.tagName} ${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)}` }; });
      if (!at) break;
      if (seen.includes(at.n)) break; seen.push(at.n);
      if (!at.ring) faults.push(`no ring: ${at.what}`); if (!at.inside) faults.push(`not in sight: ${at.what}`); if (!at.free) faults.push(`covered: ${at.what}`);
    }
    const missed = wanted.filter((_, i) => !seen.includes(i)); if (missed.length) faults.push(`never reached: ${missed.join(' | ')}`);
    if (seen.some((n, i) => i && n < seen[i - 1])) faults.push(`order: ${seen.join(' ')}`);
    ok(`${name}  ${seen.length} stops`, faults); await p.context().close();
  }
  // Inside the menu, in windows as they are: nothing that has the focus lies behind its foot or out of sight.
  for (const text of ['', 'xxl']) for (const [width, height] of [[1440, 900], [1366, 640], [1280, 720], [1024, 600], [820, 1180], [390, 844], [390, 664], [844, 390], [320, 568]]) {
    const name = `keys  ${engine}  in the menu ${text}  ${width}x${height}`; if (!ONLY.test(name)) continue;
    const p = await visit(browser, { text }, '', { viewport: { width, height } }); const faults = []; let stops = 0;
    await p.focus('.access-btn'); await p.keyboard.press('Enter');
    for (let i = 0; i < 14; i++) {
      await p.keyboard.press(tab); await p.waitForTimeout(30);
      const at = await p.evaluate(() => { const e = document.activeElement; if (!e.closest('#access')) return null; const face = e.matches('[type=radio]') ? e.nextElementSibling : e, b = face.getBoundingClientRect(), s = getComputedStyle(face);
        const free = [.1, .5, .9].map((part) => document.elementFromPoint(b.left + b.width / 2, b.top + b.height * part)).every((x) => x && (x === e || face.contains(x) || x.contains(face)) && !(x.closest('.access-foot') && !e.closest('.access-foot')));
        return { what: e.name || e.className || e.textContent.trim().slice(0, 20), free, inside: b.top >= 0 && b.bottom <= innerHeight, ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
      if (!at) continue; stops++;
      if (!at.inside || !at.free) faults.push(`hidden: ${at.what}`); if (!at.ring) faults.push(`no ring: ${at.what}`);
    }
    if (stops < 11) faults.push(`only ${stops} stops`);
    ok(name, faults); await p.context().close();
  }
}

/** What every choice says it does, and that the page without it does not do that anyway. */
async function choices(browser, engine) {
  const look = (p) => p.evaluate(() => { const of = (at, key) => getComputedStyle(document.querySelector(at))[key]; const all = (at, test) => { const list = [...document.querySelectorAll(at)].filter((e) => e.checkVisibility({ visibilityProperty: true })); return list.length > 0 && list.every((e) => test(getComputedStyle(e))); };
    const photo = '.stage > img, .mosaic img, .prints img, .badge img, .qr img';
    return { letters: parseFloat(of('main p', 'fontSize')), family: of('main p', 'fontFamily'), words: parseFloat(of('main p', 'wordSpacing')) || 0, line: parseFloat(of('main p', 'lineHeight')) / parseFloat(of('main p', 'fontSize')),
      moving: document.getAnimations().filter((a) => a.playState === 'running').length, cursor: of('main a', 'cursor') + of('main p', 'cursor'),
      links: all('main a:not(.btn), .foot a', (s) => s.textDecorationLine.includes('underline') && s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2) && all('main a.btn', (s) => s.textDecorationLine.includes('underline')), headings: all('main :is(h1, h2, h3)', (s) => s.outlineStyle === 'dashed' && parseFloat(s.outlineWidth) >= 2),
      photos: [...document.querySelectorAll('main img')].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('.badge, .qr') && !/mark-/.test(e.src)).length, // the name of the shop in its own handwriting stays
      page: of('html', 'filter'), photo: [...document.querySelectorAll(photo)].map((e) => getComputedStyle(e).filter), ground: of('body', 'backgroundColor'), ink: of('main p', 'color') }; });
  const at = async (choice) => { const p = await visit(browser, choice, '', { reducedMotion: 'no-preference' }); await p.waitForTimeout(400); const all = await look(p); all.faults = p.faults; await p.context().close(); return all; };
  if (!ONLY.test(`choices  ${engine}`)) return;
  const was = await at({}); const close = (a, b) => Math.abs(a - b) < .03;
  const DOES = [
    [{ text: 'lg' }, (x) => x.letters > was.letters * 1.1], [{ text: 'xl' }, (x) => x.letters > was.letters * 1.25], [{ text: 'xxl' }, (x) => x.letters >= was.letters * 1.55],
    [{ colors: 'contrast' }, (x) => x.ground === 'rgb(0, 0, 0)' && x.ink === 'rgb(255, 255, 255)'], [{ colors: 'gray' }, (x) => x.page === 'grayscale(1)'],
    [{ colors: 'invert' }, (x) => x.page.startsWith('invert(1)') && x.photo.length > 4 && x.photo.every((f) => f === x.page)], // turned twice, photos and codes stay as they are
    [{ links: true }, (x) => x.links], [{ headings: true }, (x) => x.headings], [{ font: true }, (x) => x.family !== was.family], [{ spacing: true }, (x) => x.words >= x.letters * .15 && x.line >= 1.5 && x.line > was.line],
    [{ motion: true }, (x) => x.moving === 0], [{ cursor: true }, (x) => x.cursor.split('pointer-1x.png').length === 3], [{ images: true }, (x) => x.photos === 0]];
  for (const [choice, does] of DOES) { const now = await at(choice); ok(`choices  ${engine}  ${say(choice)}`, [!does(now) && `does nothing, or not that: ${JSON.stringify(now)}`, does(was) && 'the page is like that without it, so this check says nothing', ...now.faults]); }
  // On a phone double is double, for the headings too.
  const sizes = async (choice) => { const p = await visit(browser, choice, '', { ...PHONE, viewport: { width: 390, height: 844 } }); const all = await p.evaluate(() => ['main p', 'h1', 'h2', 'h3'].map((x) => parseFloat(getComputedStyle(document.querySelector(x)).fontSize))); await p.context().close(); return all; };
  const [one, two] = [await sizes({}), await sizes({ text: 'xxl' })]; ok(`choices  ${engine}  double on a phone`, one.map((x, i) => !close(two[i] / x, 2) && `${x} px became ${two[i]}`));
}

/** The button can always be pressed, lies on nothing, and choosing does not lose the place. */
async function reach(browser, engine) {
  const run = async (name, choice, page, options, work) => { const full = `reach  ${engine}  ${name}`; if (!ONLY.test(full)) return; const p = await visit(browser, choice, page, options); ok(full, [...[await work(p)].flat(), ...p.faults]); await p.context().close(); };
  for (const text of ['', 'xl', 'xxl']) for (const [width, height] of [[568, 320], [640, 360], [667, 375], [740, 360], [844, 390], [932, 430], [390, 844], [1280, 720]]) await run(`answers a press at the top, ${width}x${height} ${text}`, { text }, '', { ...(width < 1000 && PHONE), viewport: { width, height } }, (p) => p.evaluate(() => {
    const b = document.querySelector('.access-btn').getBoundingClientRect(); const free = [[.5, .5], [.3, .15], [.3, .85], [.8, .5]].filter(([x, y]) => document.elementFromPoint(b.left + b.width * x, b.top + b.height * y)?.closest('.access-btn')).length; return free < 4 && `${free} of 4 points`; }));
  for (const [width, height] of [[360, 740], [390, 844], [430, 932], [761, 1000], [820, 1180], [1024, 768], [1180, 820], [1280, 800], [1440, 900]]) for (const page of ['', 'contact.html']) await run(`covers no words at the end of /${page}, ${width}x${height}`, {}, page, { ...(width < 1000 && PHONE), viewport: { width, height } }, async (p) => {
    await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(500);
    return p.evaluate(() => { const b = document.querySelector('.access-btn').getBoundingClientRect(), out = []; const texts = document.createTreeWalker(document.querySelector('.foot'), NodeFilter.SHOW_TEXT);
      for (let t; (t = texts.nextNode());) { if (!t.data.trim()) continue; const range = document.createRange(); range.selectNodeContents(t); for (const r of range.getClientRects()) if (r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom) out.push(`covers "${t.data.trim().slice(0, 30)}"`); } return out; }); });
  for (const [width, height] of [[390, 844], [1280, 800]]) for (const press of ['input[value=xxl]', 'input[value=lg]', 'input[name=images]', 'input[name=spacing]']) await run(`the place stays, ${width}x${height} ${press}`, {}, '', { ...(width < 1000 && PHONE), viewport: { width, height } }, async (p) => {
    const top = () => p.evaluate(() => { window.held ??= [...document.querySelectorAll('main :is(h1, h2, h3, p, li, dd, summary, a)')].find((x) => x.getBoundingClientRect().bottom > 80 && x.getClientRects().length); return held.getBoundingClientRect().top; });
    await p.evaluate(() => scrollTo({ top: document.body.scrollHeight * .45, behavior: 'instant' })); await p.waitForTimeout(300); const before = await top();
    await p.evaluate((at) => { document.querySelector('.access-btn').click(); document.querySelector(at).click(); }, press); await p.waitForTimeout(400); const after = await top(); return Math.abs(after - before) > 3 && `moved from ${Math.round(before)} to ${Math.round(after)} px`; });
  for (const how of ['.access-x', '.access-foot [data-access-close]', 'beside', 'Escape']) await run(`pressed, and closed with ${how}: the keyboard goes on from the button`, {}, 'contact.html', {}, async (p) => {
    await p.evaluate(() => scrollTo({ top: 500, behavior: 'instant' })); await p.click('.access-btn');
    if (how === 'beside') await p.mouse.click(1200, 60); else if (how === 'Escape') await p.keyboard.press('Escape'); else await p.click(how);
    const s = await p.evaluate(() => ({ open: document.getElementById('access').open, focus: document.activeElement.className, y: scrollY })); return (s.open || s.focus !== 'access-btn' || Math.abs(s.y - 500) > 2) && JSON.stringify(s); });
  await run('is not printed', {}, 'privacy.html', {}, async (p) => { await p.emulateMedia({ media: 'print' }); return (await p.isVisible('.access-btn')) && 'printed'; });
  for (const colorScheme of engine === 'chromium' ? ['light', 'dark'] : []) await run(`the × is seen in the high contrast of Windows, ${colorScheme}`, {}, '', { forcedColors: 'active', colorScheme }, async (p) => {
    await p.click('.access-btn'); const shot = (await p.locator('.access-x i').screenshot()).toString('base64'), q = await p.context().newPage(); // the colours by name say nothing: the picture is looked at
    const dots = await q.evaluate(async (shot) => { const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (c) => c.charCodeAt(0))])); const pen = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d'); pen.drawImage(image, 0, 0); const d = pen.getImageData(0, 0, image.width, image.height).data; return [...Array(d.length / 4)].map((_, i) => [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]); }, shot);
    const ground = dots[Math.floor(Math.sqrt(dots.length) / 2)], seen = dots.filter((c) => ratio(c, ground) >= 3).length / dots.length; return seen < .06 && `${Math.round(seen * 100)} % of its picture stands out`; });
}

async function menu(browser, engine) {
  const is = (p) => p.evaluate(() => { const r = document.documentElement; return { text: r.dataset.text || '', colors: r.dataset.colors || '', access: r.dataset.access || '', open: document.getElementById('access').open, focus: document.activeElement.id || document.activeElement.className || document.activeElement.name, stored: (() => { try { return localStorage.getItem('taif-access'); } catch { return 'off'; } })() }; });
  const run = async (name, work, choice, options) => { const full = `menu  ${engine}  ${name}`; if (!ONLY.test(full)) return; const p = await visit(browser, choice, '', options); const faults = []; const must = (what, pass, info) => { if (!pass) faults.push(`${what}: ${JSON.stringify(info)}`); }; try { await work(p, must); } catch (e) { faults.push(e.message.split('\n')[0]); } ok(full, [...faults, ...p.faults]); await p.context().close(); };
  await run('opened, used and closed by keyboard', async (p, must) => {
    await p.focus('.access-btn'); await p.keyboard.press('Enter'); let s = await is(p); must('open, with the heading in focus', s.open && s.focus === 'access-h', s);
    const stops = []; for (let i = 0; i < 16; i++) { await p.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab'); stops.push(await p.evaluate(() => { const e = document.activeElement; return e.closest('#access') ? e.name || e.className || e.textContent.trim() : e === document.body ? 'browser' : `OUTSIDE ${e.className}`; })); }
    must('the focus stays in the menu', !stops.some((x) => x.startsWith('OUTSIDE')), stops); must('every switch is reached', ['text', 'colors', 'links', 'headings', 'font', 'spacing', 'motion', 'cursor', 'images'].every((x) => stops.includes(x)), stops);
    await p.focus('input[name=text]:checked'); await p.keyboard.press('ArrowDown'); s = await is(p); must('arrow down gives larger text', s.text === 'lg', s);
    await p.focus('input[name=links]'); await p.keyboard.press('Space'); s = await is(p); must('space turns a switch on', s.access === 'links', s);
    await p.keyboard.press('Escape'); s = await is(p); must('escape closes, the focus is back on the button', !s.open && s.focus.includes('access-btn'), s); must('both are kept', s.stored === '{"text":"lg","links":true}', s);
  });
  await run('kept on the next page, in the other tab and on "back"; all undone at once', async (p, must) => {
    await p.click('.access-btn'); await p.click('label:has(input[value=contrast])'); await p.click('.access-foot [data-access-close]');
    const other = await p.context().newPage(); await other.goto(base + 'contact.html'); let s = await is(other); must('next page', s.colors === 'contrast', s);
    await p.goto(base + 'download.html'); await other.bringToFront(); await other.click('.access-btn'); await other.click('.access-reset'); s = await is(other); must('reset', !s.colors && s.stored === null, s);
    must('the menu shows it', await other.evaluate(() => document.querySelector('input[name=colors][value=""]').checked), 'not checked');
    await p.waitForTimeout(150); s = await is(p); must('the other tab follows', !s.colors, s);
    await p.goBack(); s = await is(p); must('back', !s.colors, s);
  }, null);
  // Heard with TalkBack on 24 December 2026: every choice came twice, the reset said nothing, and "to the content" read the whole page in one go.
  await run('a screen reader stops once at every choice, and hears the reset', async (p, must) => {
    await p.click('.access-btn'); const tree = await p.locator('#access').ariaSnapshot();
    const titles = await p.locator('#access legend').allTextContents(), loose = (tree.match(/^\s*- text: .*$/gm) || []).filter((l) => !titles.includes(l.replace(/^\s*- text: /, '')));
    must('no loose words beside the choices', !loose.length, loose); must('all choices have their names', (tree.match(/- (radio|switch|checkbox) "[^"]+"/g) || []).length === await p.locator('#access input:visible').count(), tree);
    must('the button has its name once', !(await p.getAttribute('.access-btn', 'title')), 'title');
    for (const time of ['once', 'a second time']) { await p.click('label:has(input[value=lg])'); await p.evaluate(() => { document.querySelector('.access-said').textContent = ''; }); await p.click('.access-reset'); await p.waitForTimeout(300); must(`the reset is said ${time}`, (await p.textContent('.access-said')).trim().length > 5, await p.textContent('.access-said')); }
    await p.click('.access-done, [data-access-close]'); await p.click('.access-btn'); must('opened again it no longer speaks of the reset', (await p.textContent('.access-said')).trim() === '', await p.textContent('.access-said'));
    must('a piece with a sentence is no stop of its own', !(await p.locator('[role=tabpanel][tabindex]').count()), 'tabindex');
  });
  for (const page of PAGES) if (ONLY.test(`menu  ${engine}  to the content /${page}`)) {
    const p = await visit(browser, {}, page, { viewport: { width: 390, height: 844 } }); const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab'; const faults = [];
    await p.focus('.skip'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const at = await p.evaluate(() => { const e = document.querySelector(document.querySelector('.skip').getAttribute('href')), b = e?.getBoundingClientRect(); return e && { what: e.tagName, long: e.textContent.trim().length, top: Math.round(b.top), seen: e.checkVisibility() && b.top >= 0 && b.top < innerHeight / 2, free: !e.contains(document.querySelector('.top')) && document.elementFromPoint(b.left + b.width / 2, b.top + 4)?.closest('.top') == null }; });
    if (!at || at.long > 60 || !at.seen || !at.free) faults.push(`leads to ${JSON.stringify(at)}`);
    await p.keyboard.press(tab); if (!(await p.evaluate(() => !!document.activeElement.closest('main')))) faults.push(`and the next key to ${await p.evaluate(() => document.activeElement.outerHTML.slice(0, 80))}`);
    ok(`menu  ${engine}  to the content /${page}`, faults); await p.context().close();
  }
  await run('a press beside it closes it', async (p, must) => { await p.click('.access-btn'); await p.mouse.click(1200, 60); const s = await is(p); must('closed', !s.open, s); });
  for (const [width, height] of [[320, 568], [390, 844], [412, 915], [820, 1180], [1180, 820]]) for (const choice of [{}, { text: 'lg' }, { spacing: true }, { text: 'lg', spacing: true }]) await run(`the button keeps off the download bar, ${width}x${height} ${say(choice)}`, async (p, must) => {
    for (const part of [.2, .5, .8]) {
      await p.evaluate((part) => scrollTo({ top: document.body.scrollHeight * part, behavior: 'instant' }), part); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const [a, b] = ['.access-btn', '.getbar'].map((x) => document.querySelector(x).getBoundingClientRect()); return { bar: !document.querySelector('.getbar.away'), apart: a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right, a: [a.top, a.bottom].map(Math.round), b: [b.top, b.bottom].map(Math.round), out: [...document.querySelectorAll('.getbar > *')].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()).some((x) => x.left < b.left + 4 || x.right > b.right - 4) }; });
      if (part === .5) must('the bar is there', r.bar, r); must('apart', !r.bar || r.apart, r); must('the bar stays low', !r.bar || r.b[1] - r.b[0] <= 100, r); must('nothing sticks out of the bar', !r.bar || !r.out, r);
    }
  }, choice, { ...PHONE, viewport: { width, height } });
  await run('nonsense in the storage changes nothing', async (p, must) => { const s = await is(p); must('nothing', !s.text && !s.colors && !s.access, s); }, { text: 'huge"><script>', colors: 7, links: 'yes', evil: true });
  if (ONLY.test(`menu ${engine} storage`)) {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await c.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('off', 'SecurityError'); } }));
    const p = await c.newPage(); const faults = []; p.on('pageerror', (e) => faults.push(e.message)); await p.goto(base); await p.click('.access-btn'); await p.click('label:has(input[value=xl])'); const s = await is(p); if (s.text !== 'xl') faults.push(JSON.stringify(s)); ok(`menu  ${engine}  without storage it holds for the page`, faults); await c.close();
    const n = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } }); const q = await n.newPage(); await q.goto(base + 'accessibility.html');
    ok(`menu  ${engine}  without script there is no dead button, and all languages stand below each other`, [await q.isVisible('.access-btn') && 'button seen', await q.isVisible('#access') && 'menu seen', (await q.locator('[data-doc]').count()) !== 3 && 'not three languages', !(await q.locator('[data-doc]').last().isVisible()) && 'last language hidden']); await n.close();
  }
}

for (const engine of (process.env.ENGINES || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  for (const part of [menu, choices, reach, keys, fit, axe]) if (!process.env.PART || process.env.PART.split(',').includes(part.name)) { const t = Date.now(), n = count, b = bad; await part(browser, engine); console.log(`${engine} ${part.name}: ${count - n} checks, ${bad - b} failed, ${Math.round((Date.now() - t) / 1000)} s`); }
  await browser.close();
}
console.log(bad ? `\n${bad} of ${count} checks failed` : `\nall ${count} checks passed`); process.exit(bad ? 1 : 0);

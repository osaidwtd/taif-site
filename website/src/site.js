// Progressive extras only: every link and every word works without this file.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  // Which store does this device use? (iPadOS reports itself as a Mac with a touch screen.)
  const ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : '';
  const badge = os && document.querySelector(`.badge-${os}`);
  const store = badge ? badge.href : os === 'ios' ? 'https://apps.apple.com/il/app/id6759470182' : 'https://play.google.com/store/apps/details?id=com.taif.app';
  if (os) {
    root.dataset.os = os;
    // The store app takes over from here. A new tab would only be left behind empty.
    document.querySelectorAll(`.badge-${os}`).forEach((a) => a.removeAttribute('target'));
    for (const a of document.querySelectorAll('[data-store-link]')) {
      a.href = store;
      if ('storeLabel' in a.dataset) a.textContent = os === 'ios' ? 'افتح App Store' : 'افتح Google Play';
    }
  }

  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Menu
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  const menu = (open) => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.firstElementChild.textContent = open ? 'إغلاق' : 'القائمة'; };
  btn.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('click', (e) => { if (!top.contains(e.target)) menu(false); });
  top.addEventListener('focusout', (e) => { if (e.relatedTarget && !top.contains(e.relatedTarget)) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); btn.focus(); } });

  // Accessibility menu. boot.js keeps the choices and has put them on the page already.
  const access = window.taifAccess;
  const dialog = document.getElementById('access');
  const opener = document.querySelector('.access-btn');
  const fields = [...dialog.querySelectorAll('input')];
  const sync = () => { const { chosen } = access; for (const f of fields) f.checked = f.type === 'radio' ? f.value === (chosen[f.name] || '') : chosen[f.name] === true; };
  const said = dialog.querySelector('.access-said'); // a screen reader says it: the switches that go back are not in its sight
  const openAccess = () => { sync(); said.textContent = ''; if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', ''); document.getElementById('access-h').focus(); };
  const closeAccess = () => { if (dialog.close) dialog.close(); else { dialog.removeAttribute('open'); opener.focus(); } };
  opener.addEventListener('click', openAccess);
  dialog.addEventListener('close', () => opener.focus({ preventScroll: true })); // Safari does not do it after a press
  dialog.querySelectorAll('[data-access-close]').forEach((b) => b.addEventListener('click', closeAccess));
  dialog.addEventListener('click', (e) => { // beside the window
    const box = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) closeAccess();
  });
  // What stood at the top of the screen stays there, however much the page grows.
  const inPlace = (work) => {
    const e = scrollY > 8 && [...document.querySelectorAll('main :is(h1, h2, h3, p, li, dd, summary, a), .foot a')].find((x) => x.getBoundingClientRect().bottom > 80 && x.getClientRects().length);
    const was = e && e.getBoundingClientRect().top;
    work();
    if (e) scrollBy({ top: e.getBoundingClientRect().top - was, behavior: 'instant' });
  };
  dialog.addEventListener('change', (e) => inPlace(() => access.save({ [e.target.name]: e.target.type === 'radio' ? e.target.value || undefined : e.target.checked || undefined })));
  dialog.querySelector('.access-reset').addEventListener('click', () => {
    inPlace(() => { access.save(null); sync(); });
    said.textContent = '';
    setTimeout(() => { said.textContent = 'تمت إعادة الضبط'; }, 100); // empty first, so that a second time is said as well
  });
  const again = () => { access.load(); sync(); };
  addEventListener('storage', (e) => { if (e.key === access.KEY || e.key === null) again(); }); // changed in another tab
  addEventListener('pageshow', (e) => { if (e.persisted) again(); }); // or on the page this one is come back from

  // Choose a sentence
  const tabs = [...document.querySelectorAll('.say-list [role=tab]')];
  const row = matchMedia('(max-width: 900px)'); // the list is a swipeable row at these widths
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const isCalm = () => calm.matches || root.matches('[data-access~="motion"]');
  const pick = (tab, focus) => {
    if (focus) tab.focus();
    if (tab.getAttribute('aria-selected') === 'true') return;
    for (const t of tabs) {
      const on = t === tab;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      const leaves = !on && panel.classList.contains('on');
      panel.classList.toggle('was', leaves);
      if (leaves) setTimeout(() => panel.classList.remove('was'), 700); // it stays below until the new one has faded in
      panel.classList.toggle('on', on);
      panel.classList.toggle('draw', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    }
    if (row.matches) tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' });
  };
  const orient = () => tabs[0]?.parentElement.setAttribute('aria-orientation', row.matches ? 'horizontal' : 'vertical');
  row.addEventListener('change', orient);
  orient();
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowDown: i + 1, ArrowLeft: i + 1, ArrowUp: i - 1, ArrowRight: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });

  // Legal pages: one language at a time. #en or #he opens that text directly.
  const docs = [...document.querySelectorAll('[data-doc]')];
  if (docs.length) {
    const langs = docs.map((d) => d.dataset.doc);
    const asked = () => { const l = location.hash.slice(1); return langs.includes(l) ? l : langs[0]; };
    const lang = (l) => {
      docs.forEach((d) => { d.hidden = d.dataset.doc !== l; });
      document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === l));
    };
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { lang(b.dataset.lang); history.replaceState(null, '', b.dataset.lang === langs[0] ? location.pathname : `#${b.dataset.lang}`); }));
    lang(asked());
    addEventListener('hashchange', () => {
      if (location.hash && !langs.includes(location.hash.slice(1))) return;
      lang(asked());
      scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  // A link such as contact.html#ios opens its answer.
  const reveal = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; };
  addEventListener('hashchange', reveal);
  reveal();

  // Safari can jump to a section before the page has its final height. Hold the place until it settles or the visitor moves.
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target && 'ResizeObserver' in window && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const hold = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }));
    const release = () => hold.disconnect();
    hold.observe(document.body);
    for (const e of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(e, release, { once: true, passive: true });
    addEventListener('load', () => setTimeout(release, 2000));
  }

  // Download bar on phones: shown only while no store badge is on screen.
  const bar = document.querySelector('.getbar');
  if (os && 'IntersectionObserver' in window) {
    bar.hidden = false;
    bar.classList.add('away');
    const seen = new Set();
    const io = new IntersectionObserver((list) => {
      for (const e of list) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
      bar.classList.toggle('away', seen.size > 0);
    });
    document.querySelectorAll('.badges, .foot, .lost').forEach((el) => io.observe(el));
  }
})();

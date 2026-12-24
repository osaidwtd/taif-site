// What a visitor chose in the accessibility menu, on the page before it is painted. Loaded without "defer" for that.
// The choices stay on the device (localStorage) and are written on <html>; what each one does is in site.css.
(() => {
  const KEY = 'taif-access';
  const ONE_OF = { text: ['lg', 'xl', 'xxl'], colors: ['contrast', 'gray', 'invert'] };
  const SWITCHES = ['links', 'headings', 'font', 'spacing', 'motion', 'cursor', 'images'];
  const root = document.documentElement;
  let chosen = {};

  const show = () => {
    for (const name in ONE_OF) chosen[name] ? root.setAttribute(`data-${name}`, chosen[name]) : root.removeAttribute(`data-${name}`);
    const on = SWITCHES.filter((name) => chosen[name]).join(' ');
    on ? root.setAttribute('data-access', on) : root.removeAttribute('data-access');
  };
  // Only what is known here counts, whatever stands in the storage.
  const load = () => {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage is off, or holds something else */ }
    chosen = {};
    for (const name in ONE_OF) if (ONE_OF[name].includes(stored?.[name])) chosen[name] = stored[name];
    for (const name of SWITCHES) if (stored?.[name] === true) chosen[name] = true;
    show();
  };
  const save = (change) => {
    chosen = change ? { ...chosen, ...change } : {};
    show();
    try { change ? localStorage.setItem(KEY, JSON.stringify(chosen)) : localStorage.removeItem(KEY); } catch { /* it holds for this page */ }
  };

  load();
  window.taifAccess = { KEY, load, save, get chosen() { return { ...chosen }; } };
})();

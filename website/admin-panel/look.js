// The chosen look, before the first paint (src/lib/theme.ts). A file of its own because the
// site allows no script inside a page (firebase.json). It goes out as it is written here.
// The old admin noted "dark" without being asked: the first visit starts on paper, then the
// choice counts.
try {
  if (!localStorage.getItem('taif-admin-look')) {
    localStorage.setItem('taif-admin-look', '2');
    localStorage.setItem('taif-admin-theme', 'light');
  }
  if (localStorage.getItem('taif-admin-theme') === 'dark') document.documentElement.classList.add('dark');
} catch {
  /* private mode: paper */
}

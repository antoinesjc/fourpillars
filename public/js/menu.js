// Phones: the main menu folds into a pixel "MENU" button next to the logo.
// Desktop is unchanged (the CSS only hides the menu below 760px).
const nav = document.querySelector('header > nav[aria-label="Main"]');
const header = nav && nav.parentElement;
if (header && !header.querySelector('.fp-menu-btn')) {
  nav.id ||= 'fp-main-nav';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fp-menu-btn';
  btn.setAttribute('aria-controls', nav.id);
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span class="fp-burger" aria-hidden="true"><i></i><i></i><i></i></span><span class="fp-menu-txt">MENU</span>';
  header.insertBefore(btn, nav);
  header.classList.add('fp-has-menu');

  const set = (open) => {
    header.classList.toggle('fp-menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.fp-menu-txt').textContent = open ? 'CLOSE' : 'MENU';
  };
  btn.addEventListener('click', () => set(!header.classList.contains('fp-menu-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('fp-menu-open')) { set(false); btn.focus(); }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', (m) => { if (m.matches) set(false); });
}

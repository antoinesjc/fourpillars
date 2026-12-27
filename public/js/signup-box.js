// The free-account email box on /reading: email, then the 6-digit code in the same place, then
// /account with the chart saved. Also the small window that offers the same thing after 30 seconds.
// Talks to /api/account/start and /api/account/code (src/account.js), like the form on /account.
import { track, visit } from '/js/hit.js';

const CLOSED = 'fp-signup-closed'; // localStorage: the visitor closed the window, never show it again
const POPUP_AFTER = 30; // seconds with the reading on screen

async function api(path, body) {
  const res = await fetch(`/api/account/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { data });
  return data;
}

/**
 * where: chart | bottom | popup. It names the box on /stats events and in the account's sign-up page.
 * birth: the birth details of the reading on screen, saved with the new account.
 */
export function signupBox({ where, birth, title = '' }) {
  const box = document.createElement('div');
  box.className = 'sb';
  box.innerHTML = `<form class="sb-email" novalidate>
${title ? '<h3></h3>' : ''}
<label class="px-field"><span class="px-label">EMAIL</span><input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label>
<input class="px-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<button type="submit" class="rd-btn">Save my chart, free</button>
<p class="px-error" role="alert" hidden></p>
<p class="rd-small">No password: we email you a 6-digit code to type here. ${where === 'popup' ? '' : 'Already have an account? The same box logs you in. '}New accounts also get the Four Pillars letter, unsubscribe anytime. <a href="/privacy">Privacy</a></p>
</form>
<form class="sb-code" novalidate hidden>
<h3>Check your inbox</h3>
<p class="sb-sent" role="status">We emailed a 6-digit code to <b></b>. It works for 10 minutes. Nothing there? Look in your spam folder.</p>
<label class="px-field"><span class="px-label">YOUR CODE</span><input class="sb-digits" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000" required></label>
<button type="submit" class="rd-btn">Open my account</button>
<p class="px-error" role="alert" hidden></p>
<p class="rd-small"><button type="button" class="ac-link">Use another email or send a new code</button></p>
</form>`;
  const [emailForm, codeForm] = box.querySelectorAll('form');
  if (title) emailForm.querySelector('h3').textContent = title;
  const email = emailForm.elements.email;
  const code = codeForm.elements.code;
  const fail = (form, message) => {
    const p = form.querySelector('.px-error');
    p.textContent = message;
    p.hidden = !message;
  };
  const back = (message = '') => {
    codeForm.hidden = true;
    emailForm.hidden = false;
    fail(emailForm, message);
    email.focus();
  };

  emailForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = emailForm.querySelector('button');
    if (btn.disabled) return;
    btn.disabled = true;
    fail(emailForm, '');
    let forecastTz = null;
    try { forecastTz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    try {
      await api('start', {
        email: email.value, website: emailForm.elements.website.value, birth, keep: true, forecastTz,
        visit: { ...visit(), from: `/reading/${where}` },
      });
      track('signup', `${where}-code`);
      codeForm.querySelector('.sb-sent b').textContent = email.value.trim();
      code.value = '';
      fail(codeForm, '');
      emailForm.hidden = true;
      codeForm.hidden = false;
      code.focus();
    } catch (e) {
      fail(emailForm, e.message);
    } finally {
      btn.disabled = false;
    }
  });

  codeForm.querySelector('.ac-link').addEventListener('click', () => back());
  code.addEventListener('input', () => {
    const digits = code.value.replace(/\D/g, '').slice(0, 6);
    if (code.value !== digits) code.value = digits;
    if (digits.length === 6) codeForm.requestSubmit();
  });
  codeForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = codeForm.querySelector('button[type=submit]');
    if (btn.disabled) return;
    if (code.value.length !== 6) { fail(codeForm, 'The code has 6 digits.'); return; }
    btn.disabled = true;
    fail(codeForm, '');
    try {
      const r = await api('code', { email: email.value, code: code.value });
      track('signup', `${where}-done`);
      location.assign(r.next || '/account');
    } catch (e) {
      code.value = '';
      if (e.data?.expired) back(e.message);
      else { fail(codeForm, e.message); code.focus(); }
      btn.disabled = false;
    }
  });

  box.focusEmail = () => email.focus({ preventScroll: true });
  return box;
}

// The visitor is in the middle of something: typing, signing up in another box, or paying.
const busy = () => Boolean(document.activeElement?.matches('input, select, textarea')
  || document.querySelector('.sb-code:not([hidden]), .pay-modal')
  || [...document.querySelectorAll('.sb-email input[name=email]')].some((i) => i.value));

/** A small window in the corner (a sheet at the bottom on phones). It doesn't block the page. */
export function signupPopup({ birth, name, card }) {
  try { if (localStorage.getItem(CLOSED)) return; } catch {}
  let seconds = 0;
  const timer = setInterval(() => {
    if (document.visibilityState !== 'visible') return; // only time spent looking at the page counts
    seconds += 1;
    if (seconds < POPUP_AFTER || busy()) return;
    clearInterval(timer);
    show();
  }, 1000);

  function show() {
    const pop = document.createElement('aside');
    pop.className = 'sp-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-labelledby', 'sp-pop-title');
    pop.innerHTML = `<button type="button" class="sp-close" aria-label="Close">✕</button>
<div class="sp-head"><img alt="" width="540" height="960"><div><h2 id="sp-pop-title"></h2><p>Save it to a free account and get your card, your Chinese saying and your week, every Sunday.</p></div></div>`;
    pop.querySelector('img').src = card;
    pop.querySelector('h2').textContent = `Keep your ${name} chart`;
    pop.append(signupBox({ where: 'popup', birth }));
    const close = () => {
      try { localStorage.setItem(CLOSED, '1'); } catch {}
      track('signup', 'popup-closed');
      removeEventListener('keydown', onKey);
      pop.remove();
    };
    const onKey = (ev) => { if (ev.key === 'Escape' && !document.querySelector('.pay-modal')) close(); };
    addEventListener('keydown', onKey);
    pop.querySelector('.sp-close').addEventListener('click', close);
    document.body.append(pop);
    track('signup', 'popup-shown');
  }
}

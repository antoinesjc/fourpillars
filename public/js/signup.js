// Shared email sign-up handling for every form.signup on the page.
export function wireSignups(root = document) {
  for (const form of root.querySelectorAll('form.signup')) {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const status = form.querySelector('.signup-status');
      const button = form.querySelector('button[type=submit]');
      const data = Object.fromEntries(new FormData(form));
      data.source = data.productId ? 'merch' : form.dataset.source || 'waitlist';
      button.disabled = true;
      try {
        const res = await fetch('/api/subscribe', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error || 'Something went wrong. Please try again.');
        status.textContent = 'You are in. Watch your inbox.';
        status.classList.remove('px-error');
        form.querySelector('input[type=email]').value = '';
      } catch (err) {
        status.textContent = err.message;
        status.classList.add('px-error');
      } finally {
        button.disabled = false;
      }
    });
  }
}

export async function fillCities(datalist) {
  const { CITIES } = await import('/js/cities.js');
  datalist.innerHTML = '';
  for (const c of CITIES) {
    const o = document.createElement('option');
    o.value = c.label;
    datalist.append(o);
  }
}

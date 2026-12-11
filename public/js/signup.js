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

// Birthplace suggestions from the worldwide places list, as the person types.
export function wirePlaceSearch(input, datalist) {
  let timer;
  let last = '';
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim();
      if (q.length < 2 || q === last) return;
      last = q;
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`);
        const labels = await res.json();
        if (input.value.trim() !== q) return;
        datalist.replaceChildren(...labels.map((l) => Object.assign(document.createElement('option'), { value: l })));
      } catch { /* suggestions are optional */ }
    }, 150);
  });
}

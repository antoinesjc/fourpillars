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

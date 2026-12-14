// /compatibility calculator: pick two signs (or type birth years), go to the pair page.
const IDS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const form = document.getElementById('calc');
const btn = form.querySelector('button[type=submit]');

const picked = (side) => form.querySelector(`input[name=${side}]:checked`)?.value;
const update = () => { btn.disabled = !(picked('a') && picked('b')); };

form.addEventListener('change', update);
form.querySelectorAll('input[data-for]').forEach((inp) => {
  inp.addEventListener('input', () => {
    const y = parseInt(inp.value, 10);
    if (y >= 1900 && y <= 2100) {
      const r = form.querySelector(`input[name=${inp.dataset.for}][value=${IDS[(((y - 4) % 12) + 12) % 12]}]`);
      r.checked = true;
      update();
    }
  });
});
form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const a = IDS.indexOf(picked('a')), b = IDS.indexOf(picked('b'));
  if (a < 0 || b < 0) return;
  location.href = `/compatibility/${IDS[Math.min(a, b)]}-${IDS[Math.max(a, b)]}`;
});
update();

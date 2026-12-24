// Chinese sayings, main page: the hanging scroll turns to the next saying every few seconds.
const box = document.querySelector('[data-scroll]');
if (box && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const slides = [...box.querySelectorAll('.sy-slide')];
  let i = 0;
  setInterval(() => {
    if (document.hidden || box.matches(':hover, :focus-within')) return;
    slides[i].classList.remove('on');
    i = (i + 1) % slides.length;
    slides[i].classList.add('on');
  }, 5200);
}

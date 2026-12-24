import { wirePlaceSearch } from '/js/signup.js';
import { swim } from '/js/dragon.js';

wirePlaceSearch(document.querySelector('input[name=place]'), document.getElementById('cities'));

// Everything on the page is still when the visitor asks for less motion.
const dragon = document.querySelector('.dragon');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) swim(dragon);

// Touch screens have no hover, so whatever crosses the middle of the screen takes its colour.
if (matchMedia('(hover: none)').matches) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('lit', e.isIntersecting);
  }, { rootMargin: '-38% 0px -38% 0px' });
  for (const el of document.querySelectorAll('.dragon,.card,.tile,.lights')) io.observe(el);
}

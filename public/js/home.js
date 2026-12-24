import { wirePlaceSearch } from '/js/signup.js';
import { swim } from '/js/dragon.js';

const place = document.querySelector('input[name=place]');
if (place) wirePlaceSearch(place, document.getElementById('cities'));

// The dragon is only on the homepage. Everything is still when the visitor asks for less motion.
const dragon = document.querySelector('.dragon');
if (dragon && !matchMedia('(prefers-reduced-motion: reduce)').matches) swim(dragon);

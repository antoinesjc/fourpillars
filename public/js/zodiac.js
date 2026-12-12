// Zodiac pages: show each animal's merch on Printify's own product photos, like /shop.
import { still, fitStills } from '/js/gallery.js';

const PRINT_VERSION = 1; // keep in step with src/shop/fixed.js
const root = document.querySelector('.zd-shops');
if (root) {
  for (const card of root.querySelectorAll('[data-product]')) {
    const { product, colour, cam, animal } = card.dataset;
    const art = `/merch/print/v${PRINT_VERSION}/animal-${animal}/${product}-${colour}${product === 'print' ? '-12x16' : ''}.png`;
    const box = card.querySelector('.zd-shop-img');
    box.innerHTML = still(product, colour, art, cam, box.querySelector('img')?.alt || '');
    box.classList.add('is-photo');
  }
  fitStills(root);
}

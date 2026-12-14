// Zodiac pages: show each animal's merch on its branded rice-paper photo, like /shop.
import { sceneStill, fitStills } from '/js/gallery.js';

const SCENE_VERSION = 1; // branded photos from scripts/shop-scenes/build.py
const root = document.querySelector('.zd-shops');
if (root) {
  for (const card of root.querySelectorAll('[data-product]')) {
    const { product, colour, animal } = card.dataset;
    const box = card.querySelector('.zd-shop-img');
    box.innerHTML = sceneStill(`/merch/scene/v${SCENE_VERSION}/animal-${animal}/${product}-${colour}.jpg`, box.querySelector('img')?.alt || '');
    box.classList.add('is-photo');
  }
  fitStills(root);
}

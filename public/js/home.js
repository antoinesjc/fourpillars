import { wireSignups, wirePlaceSearch } from '/js/signup.js';
import { initShop } from '/js/shop.js';

wirePlaceSearch(document.querySelector('input[name=place]'), document.getElementById('cities'));
wireSignups();
initShop();

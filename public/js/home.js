import { wireSignups, wirePlaceSearch } from '/js/signup.js';

wirePlaceSearch(document.querySelector('input[name=place]'), document.getElementById('cities'));
wireSignups();

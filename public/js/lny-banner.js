// The Lunar New Year bar on top of the homepage and the 2027 pages. A plain script right after <body>, so it
// is there from the first paint and nothing jumps. It takes itself away: the US order-by line goes after
// 20 January (the date on /shipping) and the whole bar after Lunar New Year, 6 February 2027.
(() => {
  const now = Date.now();
  if (now >= Date.UTC(2027, 1, 7)) return;
  const order = now < Date.UTC(2027, 0, 21, 8); // the end of 20 January in Los Angeles
  document.currentScript.insertAdjacentHTML('afterend', `<a class="lny" href="/shop#newyear" data-banner="lunar-new-year"><img src="/img/papercut/lantern.webp" width="200" height="357" alt="" style="width:22px"><span><b>Lunar New Year is 6 February.</b> ${order ? 'Order by 20 January for delivery in the US in time.' : 'Goats, lanterns and mandarins for the Fire Goat year.'} <u>See the collection</u></span></a>`);
})();

// Touch screens have no hover, so whatever crosses the middle of the screen takes its colour (.lit).
if (matchMedia('(hover: none)').matches) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('lit', e.isIntersecting);
  }, { rootMargin: '-38% 0px -38% 0px' });
  const watch = new Set(document.querySelectorAll('.card,.tile,.lights'));
  for (const img of document.querySelectorAll('.pc:not(.is-el)')) watch.add(img.closest('a,li,tr') || img.parentElement);
  for (const el of watch) io.observe(el);
}

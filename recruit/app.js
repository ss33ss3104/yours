const button = document.querySelector('.menu-button');
const menu = document.querySelector('#mobile-nav');
button.addEventListener('click', () => {
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!expanded));
  menu.hidden = expanded;
});
menu.addEventListener('click', event => {
  if (event.target.closest('a')) { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); button.focus(); }
});

// 見出しと取り組みの各行が、画面に入ったら下から出る（動きを減らす設定では最初から表示）
const reveals = document.querySelectorAll('.reveal');
document.documentElement.classList.add('js');
if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
  reveals.forEach(el => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach(el => io.observe(el));
}

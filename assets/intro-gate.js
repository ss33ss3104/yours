/* 冒頭の線の演出を出すか、最初の描画の前に決める（トップだけで読み込む）。初めて来た人が先頭から開いたときだけ。?intro=1 で毎回見られる（確認用） */
(function (d) {
  try {
    var force = /[?&]intro=1/.test(location.search), nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!force && (localStorage.getItem('yours-intro') || location.hash || (nav && nav.type === 'back_forward'))) return;
    d.className += ' line-intro';
  } catch (e) {}
})(document.documentElement);

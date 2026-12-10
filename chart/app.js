/* Shared base JS (REQUIRED): theme toggle + mark JS enabled. Theme was already applied pre-paint in <head>. */
(function () {
  var r = document.documentElement, SITE = r.dataset.site || 'wt', KEY = SITE + '-theme';
  document.documentElement.classList.add('js-ready');
  function isLight() {
    var t = r.getAttribute('data-theme');
    if (t === 'light') return true;
    if (t === 'dark') return false;
    return matchMedia('(prefers-color-scheme: light)').matches;
  }
  document.querySelectorAll('.theme-tg').forEach(function (b) {
    function lab() { b.setAttribute('aria-pressed', isLight() ? 'true' : 'false'); b.setAttribute('aria-label', isLight() ? 'Switch to dark mode' : 'Switch to light mode'); }
    lab();
    b.addEventListener('click', function () {
      var n = isLight() ? 'dark' : 'light';
      r.setAttribute('data-theme', n);
      try { localStorage.setItem(KEY, n); } catch (e) {}
      lab();
    });
  });
})();

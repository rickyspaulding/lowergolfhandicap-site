(function () {
  'use strict';
  var btn = document.querySelector('.nav-toggle');
  var bar = document.querySelector('.topbar');
  if (!btn || !bar) return;
  btn.addEventListener('click', function () {
    var open = bar.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  bar.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      bar.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Open menu');
    });
  });
})();

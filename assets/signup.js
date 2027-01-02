/* Weekly updates signup. Sends the email and weak spot to the Kit form set in config.js. */
(function () {
  'use strict';
  // Where a signup came from: a tracked link, or else the page they signed up on.
  function source() {
    var from = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' }[new URLSearchParams(location.search).get('from')];
    if (from) return from;
    var p = location.pathname;
    return p === '/' ? 'Homepage' : /^\/join\//.test(p) ? 'Signup page' : /calculator/.test(p) ? 'Calculator' : 'Article';
  }
  function hidden(form, name, value) {
    var h = document.createElement('input');
    h.type = 'hidden'; h.name = name; h.value = value; form.appendChild(h);
  }
  document.querySelectorAll('.weekly-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var c = window.LGH_CONFIG || {}, Q = window.LGHQuiz;
      var weak = form.querySelector('select').value;
      // Remembered on this device only, so /my-plan/ can show the first drill.
      try { localStorage.setItem(Q.KEY, JSON.stringify({ weak: weak })); } catch (err) { /* storage may be off */ }
      if (!/^https:\/\//.test(c.quizFormAction || '')) { location.href = '/my-plan/'; return; }
      form.querySelectorAll('input[type="hidden"]').forEach(function (n) { n.remove(); });
      hidden(form, c.weakSpotFieldName, Q.PLANS[weak].kit);
      if (c.sourceFieldName) hidden(form, c.sourceFieldName, source());
      form.action = c.quizFormAction;
      HTMLFormElement.prototype.submit.call(form);
    });
  });
})();

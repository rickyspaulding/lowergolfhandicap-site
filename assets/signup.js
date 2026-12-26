/* Email signup. Posts only when assets/config.js has a real https Kit action. */
(function () {
  'use strict';

  function cfg() { return window.LGH_CONFIG || {}; }

  function kitReady(c) {
    if (!c || typeof c.kitFormAction !== 'string') return false;
    var action = c.kitFormAction.trim();
    if (!/^https:\/\/[^\s]+$/.test(action)) return false;
    if (/kit_form_action_url/i.test(action)) return false;
    return true;
  }

  function planHref(c) {
    var u = c && typeof c.planUrl === 'string' ? c.planUrl.trim() : '';
    if (u.charAt(0) === '/' && u.charAt(1) !== '/') return u;
    return '/drill-plan.html';
  }

  function showPlaceholder(form) {
    var root = form.closest('.email') || form.parentElement;
    var msg = root.querySelector('[data-signup-msg]');
    if (!msg) return;
    var plan = planHref(cfg());
    msg.innerHTML = 'Nothing was sent. Your email was not stored. You can open the <a href="' +
      plan + '">free 4-week drill plan</a> and use the <a href="/#calculator">handicap calculator</a> right now.';
    msg.hidden = false;
  }

  function prepareKit(form, c) {
    form.action = c.kitFormAction.trim();
    form.method = 'post';
    if (c.kitFormId && c.kitFormIdField && !form.querySelector('input[data-kit-id]')) {
      var hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = c.kitFormIdField;
      hidden.value = c.kitFormId;
      hidden.setAttribute('data-kit-id', '1');
      form.appendChild(hidden);
    }
  }

  document.querySelectorAll('[data-lessons]').forEach(function (box) {
    var c = cfg();
    box.name = c.lessonsFieldName || 'lessons_waitlist';
    if (c.lessonsFieldValue) box.value = c.lessonsFieldValue;
  });

  if (kitReady(cfg())) {
    document.querySelectorAll('.signup-note').forEach(function (note) { note.hidden = true; });
  }

  document.querySelectorAll('.signup-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.querySelector('input[type="email"]');
      if (input && !input.checkValidity()) { input.reportValidity(); return; }
      var c = cfg();
      if (!kitReady(c)) { showPlaceholder(form); return; }
      prepareKit(form, c);
      HTMLFormElement.prototype.submit.call(form);
    });
  });

  var LEAK = {
    putting: ['putting', 'is'],
    approach: ['approach shots', 'are'],
    tee: ['driving', 'is'],
    penalties: ['penalties', 'are']
  };

  document.addEventListener('lgh:leak', function (e) {
    var words = LEAK[e.detail && e.detail.key];
    if (!words) return;
    var title = document.querySelector('[data-signup-title]');
    var body = document.querySelector('[data-signup-body]');
    var btn = document.querySelector('[data-signup-button]');
    var fine = document.querySelector('[data-signup-fine]');
    if (title) title.textContent = 'Your result says ' + words[0] + ' ' + words[1] + ' costing you strokes?';
    if (body) body.innerHTML = 'Get the free <strong>Lower Your Handicap in 30 Days</strong> putting plan: 15 minutes a day, drills you can do at home, and a tracker to see your progress.';
    if (btn) btn.textContent = 'Send me the plan';
    if (fine) fine.textContent = 'Free, and you can unsubscribe anytime. You\'ll also get my short newsletter about twice a month with drills and gear picks.';
  });
})();

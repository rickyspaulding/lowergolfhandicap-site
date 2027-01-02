(function () {
  'use strict';
  var MAX = 20, MIN = 3, DEF_RATING = 72, DEF_SLOPE = 113;
  var body = document.getElementById('rounds');
  var errEl = document.getElementById('form-error');
  var lastIndex = null;
  var table = document.getElementById('rounds-table');
  var toggle = document.getElementById('toggle-detail');
  var detailed = false;

  // Simple view asks for scores only. Rating and slope are optional and count only while they are showing.
  function setDetailed(on) {
    detailed = on;
    table.classList.toggle('simple', !on);
    toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
    toggle.textContent = on ? 'Use scores only' : 'Know your course rating and slope? Add them for a better number';
    document.getElementById('detail-hint').hidden = !on;
  }
  var STORAGE_KEY = 'lgh-rounds-v1';
  var SAMPLE = [{ score: 92, rating: 71.2, slope: 129 }, { score: 88, rating: 70.4, slope: 125 },
    { score: 90, rating: 71.2, slope: 129 }, { score: 86, rating: 69.8, slope: 122 }, { score: 89, rating: 70.4, slope: 125 }];

  function saveRounds() {
    var rows = Array.prototype.map.call(body.children, function (tr) {
      var out = {};
      ['score', 'rating', 'slope'].forEach(function (key) { out[key] = tr.querySelector('[data-k="' + key + '"]').value; });
      return out;
    });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)); } catch (e) { /* Storage can be disabled or full. */ }
  }

  function addRow(v) {
    if (body.children.length >= MAX) return;
    v = v || {};
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="n"></td>' +
      '<td><label class="field"><span>Score</span><input type="number" inputmode="numeric" data-k="score" aria-label="Score" placeholder="88" min="50" max="160"></label></td>' +
      '<td><label class="field"><span>Rating</span><input type="number" inputmode="decimal" step="0.1" data-k="rating" aria-label="Course rating" placeholder="72" min="55" max="80"></label></td>' +
      '<td><label class="field"><span>Slope</span><input type="number" inputmode="numeric" data-k="slope" aria-label="Slope" placeholder="113" min="55" max="155"></label></td>' +
      '<td class="x"></td>';
    ['score', 'rating', 'slope'].forEach(function (key) {
      if (v[key] !== undefined && v[key] !== null) tr.querySelector('[data-k="' + key + '"]').value = String(v[key]);
    });
    body.appendChild(tr);
    refresh();
  }
  function refresh() {
    Array.prototype.forEach.call(body.children, function (tr, i) {
      tr.querySelector('.n').textContent = i + 1;
      var x = tr.querySelector('.x');
      x.innerHTML = '';
      if (body.children.length > MIN) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'remove'; b.textContent = '×';
        b.setAttribute('aria-label', 'Remove round ' + (i + 1));
        b.addEventListener('click', function () { tr.remove(); refresh(); saveRounds(); });
        x.appendChild(b);
      }
    });
    document.getElementById('add-round').hidden = body.children.length >= MAX;
    saveRounds();
  }
  function read() {
    var rounds = [], errs = [], usedDefault = false;
    Array.prototype.forEach.call(body.children, function (tr, i) {
      var get = function (k) { var s = tr.querySelector('[data-k="' + k + '"]').value.trim(); return s === '' ? null : parseFloat(s); };
      var r = { score: get('score'), rating: get('rating'), slope: get('slope') };
      if (!detailed) { r.rating = null; r.slope = null; }
      if (r.score === null && r.rating === null && r.slope === null) return;
      if (r.score === null) { errs.push('Round ' + (i + 1) + ': add your score.'); return; }
      if (r.rating === null) { r.rating = DEF_RATING; usedDefault = true; }
      if (r.slope === null) { r.slope = DEF_SLOPE; usedDefault = true; }
      var e = LGH.validateRound(r);
      if (e.length) errs.push('Round ' + (i + 1) + ': ' + e[0]); else rounds.push(r);
    });
    return { rounds: rounds, errs: errs, usedDefault: usedDefault };
  }
  function fmt(x) { return (Math.round(x * 10) / 10).toFixed(1); }

  document.getElementById('calc-form').addEventListener('submit', function (e) {
    e.preventDefault();
    errEl.hidden = true;
    var d = read();
    if (d.errs.length) { errEl.textContent = d.errs.join(' '); errEl.hidden = false; return; }
    var hi = LGH.handicapIndex(d.rounds);
    if (!hi.ok) { errEl.textContent = hi.error; errEl.hidden = false; return; }
    lastIndex = hi.index;
    document.getElementById('course-index').value = hi.index;
    document.getElementById('r-index').textContent = hi.index < 0 ? '+' + fmt(-hi.index) : fmt(hi.index);
    var best = hi.used.map(fmt).join(', ');
    document.getElementById('r-how').textContent = !detailed ? 'Based on your ' + (hi.count > 1 ? 'best ' + hi.count : 'best score') + ' out of ' + hi.rounds + (hi.count > 1 ? ' scores' : '') +
      (hi.adjustment ? ', lowered a little because there are only a few rounds' : '') + '.' : 'Based on ' + hi.rounds + ' rounds, using ' +
      (hi.count > 1 ? 'the average of your best ' + hi.count + ' (' + best + ')' : 'your best round (' + best + ')') +
      (hi.adjustment ? ' minus ' + Math.abs(hi.adjustment).toFixed(1) + ' because there are only a few rounds' : '') + '.';
    document.getElementById('r-default').hidden = !d.usedDefault;
    var res = document.getElementById('result');
    res.hidden = false;
    document.getElementById('leak').hidden = false;
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('add-round').addEventListener('click', function () { addRow(); });
  toggle.addEventListener('click', function () { setDetailed(!detailed); });
  body.addEventListener('input', function () { errEl.hidden = true; saveRounds(); });
  document.getElementById('sample-rounds').addEventListener('click', function () {
    body.innerHTML = '';
    SAMPLE.forEach(addRow);
    document.getElementById('rounds-status').textContent = 'Sample rounds loaded. Replace them with your own scores when ready.';
  });
  document.getElementById('clear-rounds').addEventListener('click', function () {
    body.innerHTML = '';
    for (var i = 0; i < MIN; i++) addRow();
    document.getElementById('rounds-status').textContent = 'Rounds cleared. Your saved scores were removed from this browser.';
    document.getElementById('form-error').hidden = true;
    document.getElementById('result').hidden = true;
    document.getElementById('leak').hidden = true;
  });

  document.getElementById('course-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var error = document.getElementById('course-error');
    var result = document.getElementById('course-result');
    var value = function (id) { return parseFloat(document.getElementById(id).value); };
    var calc = LGH.courseHandicap(value('course-index'), value('course-slope'), value('course-rating'), value('course-par'));
    if (!calc.ok) { error.textContent = calc.error; error.hidden = false; result.hidden = true; return; }
    error.hidden = true;
    document.getElementById('course-strokes').textContent = calc.strokes;
    document.getElementById('course-math').textContent = 'Unrounded result: ' + fmt(calc.unrounded) + ' strokes.';
    result.hidden = false;
  });

  var GUIDES = {
    putting: ['/how-to-stop-3-putting-lag-putting-drills/', 'how to stop 3-putting with lag putting drills'],
    approach: ['/drill-plan.html#approach', 'the approach week of the 4-week drill plan'],
    tee: ['/drill-plan.html#driving', 'the driving week of the 4-week drill plan'],
    penalties: ['/drill-plan.html#penalties', 'the penalty week of the 4-week drill plan']
  };
  function showPlan(key) {
    var plan = LGH.PLANS[key];
    document.querySelectorAll('.choice').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.leak === key ? 'true' : 'false'); });
    document.getElementById('p-drill').textContent = plan.drill;
    document.getElementById('p-aids').innerHTML = plan.aids.slice(0, 3).map(function (a) {
      return '<li><a href="' + a.url + '" target="_blank" rel="sponsored noopener">' + a.name + '</a><span>' + a.why + '</span></li>';
    }).join('');
    var guide = GUIDES[key];
    var guideEl = document.getElementById('p-guide');
    if (guide && guideEl) guideEl.innerHTML = 'Read the full guide: <a href="' + guide[0] + '">' + guide[1] + '</a>.';
    document.getElementById('plan').hidden = false;
    document.dispatchEvent(new CustomEvent('lgh:leak', { detail: { key: key } }));
  }
  document.querySelectorAll('.choice').forEach(function (b) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { showPlan(b.dataset.leak); });
  });

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { saved = null; }
  if (Array.isArray(saved) && saved.length) saved.slice(0, MAX).forEach(addRow);
  else for (var i = 0; i < MIN; i++) addRow();
  if (Array.isArray(saved) && saved.some(function (r) { return r && (r.rating || r.slope); })) setDetailed(true);

  // Preview helper for review screenshots: ?demo=1 fills sample rounds, calculates, and picks "putting".
  if (location.search.indexOf('demo=1') !== -1) {
    body.innerHTML = '';
    body.innerHTML = '';
    SAMPLE.forEach(addRow);
    document.getElementById('calc-form').dispatchEvent(new Event('submit', { cancelable: true }));
    showPlan('putting');
  }
})();

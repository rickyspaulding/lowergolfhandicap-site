(function () {
  'use strict';
  var MAX = 20, MIN = 3, DEF_RATING = 72, DEF_SLOPE = 113;
  var body = document.getElementById('rounds');
  var errEl = document.getElementById('form-error');
  var lastIndex = null;

  function addRow(v) {
    if (body.children.length >= MAX) return;
    v = v || {};
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td class="n"></td>' +
      '<td><label class="field"><span>Score</span><input type="number" inputmode="numeric" data-k="score" aria-label="Score" placeholder="88" min="50" max="160" value="' + (v.score || '') + '"></label></td>' +
      '<td><label class="field"><span>Rating</span><input type="number" inputmode="decimal" step="0.1" data-k="rating" aria-label="Course rating" placeholder="72" min="55" max="80" value="' + (v.rating || '') + '"></label></td>' +
      '<td><label class="field"><span>Slope</span><input type="number" inputmode="numeric" data-k="slope" aria-label="Slope" placeholder="113" min="55" max="155" value="' + (v.slope || '') + '"></label></td>' +
      '<td class="x"></td>';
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
        b.addEventListener('click', function () { tr.remove(); refresh(); });
        x.appendChild(b);
      }
    });
    document.getElementById('add-round').hidden = body.children.length >= MAX;
  }
  function read() {
    var rounds = [], errs = [], usedDefault = false;
    Array.prototype.forEach.call(body.children, function (tr, i) {
      var get = function (k) { var s = tr.querySelector('[data-k="' + k + '"]').value.trim(); return s === '' ? null : parseFloat(s); };
      var r = { score: get('score'), rating: get('rating'), slope: get('slope') };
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
    document.getElementById('r-index').textContent = hi.index < 0 ? '+' + fmt(-hi.index) : fmt(hi.index);
    var best = hi.used.map(fmt).join(', ');
    document.getElementById('r-how').textContent = 'Based on ' + hi.rounds + ' rounds, using ' +
      (hi.count > 1 ? 'the average of your best ' + hi.count + ' (' + best + ')' : 'your best round (' + best + ')') +
      (hi.adjustment ? ' minus ' + Math.abs(hi.adjustment).toFixed(1) + ' because there are only a few rounds' : '') + '.';
    document.getElementById('r-default').hidden = !d.usedDefault;
    var res = document.getElementById('result');
    res.hidden = false;
    document.getElementById('leak').hidden = false;
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('add-round').addEventListener('click', function () { addRow(); });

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

  for (var i = 0; i < MIN; i++) addRow();

  // Preview helper for review screenshots: ?demo=1 fills sample rounds, calculates, and picks "putting".
  if (location.search.indexOf('demo=1') !== -1) {
    body.innerHTML = '';
    [{ score: 92, rating: 71.2, slope: 129 }, { score: 88, rating: 70.4, slope: 125 }, { score: 90, rating: 71.2, slope: 129 },
     { score: 86, rating: 69.8, slope: 122 }, { score: 89, rating: 70.4, slope: 125 }].forEach(addRow);
    document.getElementById('calc-form').dispatchEvent(new Event('submit', { cancelable: true }));
    showPlan('putting');
  }
})();

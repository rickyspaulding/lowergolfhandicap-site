/* Lower Golf Handicap: calculator logic (no DOM). Works in the browser and in Node for tests.
 * Handicap math follows the World Handicap System (WHS) Rule 5.2 small-sample table.
 * Result is an ESTIMATE: no Playing Conditions Calculation (PCC = 0), no soft/hard cap,
 * and scores should already be adjusted (net double bogey max per hole). 18-hole rounds only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LGH = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAG = 'lowergolfhandicap-20';

  // Round half away from zero to 1 decimal (WHS rounds differentials and the index to the nearest tenth).
  function round1(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 10 + 1e-9) / 10; }

  // Score Differential = (113 / Slope) x (Adjusted Gross Score - Course Rating - PCC)
  function differential(score, rating, slope, pcc) {
    return round1((113 / slope) * (score - rating - (pcc || 0)));
  }

  // WHS Course Handicap: Handicap Index × (Slope / 113) + (Course Rating − Par).
  // Course Handicap is rounded to the nearest whole stroke.
  function courseHandicap(index, slope, rating, par) {
    if (![index, slope, rating, par].every(function (n) { return typeof n === 'number' && isFinite(n); })) {
      return { ok: false, error: 'Enter a valid handicap index, slope, course rating, and par.' };
    }
    if (index < -10 || index > 54 || slope < 55 || slope > 155 || rating < 55 || rating > 80 || par < 50 || par > 90) {
      return { ok: false, error: 'Check the values: index −10 to 54, slope 55–155, rating 55–80, and par 50–90.' };
    }
    var raw = index * (slope / 113) + (rating - par);
    return { ok: true, strokes: Math.round(raw), unrounded: raw };
  }

  // WHS Rule 5.2a: how many lowest differentials to use, and the adjustment, by number of rounds.
  var TABLE = {
    3: [1, -2.0], 4: [1, -1.0], 5: [1, 0], 6: [2, -1.0], 7: [2, 0], 8: [2, 0],
    9: [3, 0], 10: [3, 0], 11: [3, 0], 12: [4, 0], 13: [4, 0], 14: [4, 0],
    15: [5, 0], 16: [5, 0], 17: [6, 0], 18: [6, 0], 19: [7, 0], 20: [8, 0]
  };

  function validateRound(r) {
    var errs = [];
    if (!(r.score >= 50 && r.score <= 160)) errs.push('Score should be between 50 and 160 (18 holes).');
    if (!(r.rating >= 55 && r.rating <= 80)) errs.push('Course rating is usually 60–78 (it is on the scorecard).');
    if (!(r.slope >= 55 && r.slope <= 155)) errs.push('Slope must be between 55 and 155.');
    return errs;
  }

  function handicapIndex(rounds) {
    var n = rounds.length;
    if (n < 3) return { ok: false, error: 'Enter at least 3 rounds. WHS needs 3 scores to estimate an index.' };
    var diffs = rounds.map(function (r) { return differential(r.score, r.rating, r.slope); });
    var use = rounds.length > 20 ? 20 : n;
    var recent = diffs.slice(-use); // most recent 20
    var rule = TABLE[use];
    var sorted = recent.slice().sort(function (a, b) { return a - b; });
    var best = sorted.slice(0, rule[0]);
    var avg = best.reduce(function (a, b) { return a + b; }, 0) / best.length;
    var idx = round1(avg + rule[1]);
    if (idx > 54) idx = 54.0;
    return { ok: true, index: idx, differentials: recent, used: best, count: rule[0], adjustment: rule[1], rounds: use };
  }

  // Rough benchmarks for a golfer at a given handicap (approximate amateur averages; used only to rank leaks).
  function benchmarks(h) {
    h = Math.max(0, Math.min(36, h));
    return {
      putts: 29.5 + 0.2 * h,            // scratch ~29.5, 10 hcp ~31.5, 20 hcp ~33.5
      gir: Math.max(1.5, 12 - 0.42 * h), // greens in regulation of 18
      fairways: Math.max(4, 8.5 - 0.15 * h), // fairways hit of 14
      penalties: 0.3 + 0.1 * h          // penalty strokes per round
    };
  }
  // Approximate strokes cost of each unit below benchmark.
  var WEIGHT = { putts: 1.0, gir: 0.6, fairways: 0.3, penalties: 1.0 };

  function mean(rounds, key) {
    var v = rounds.map(function (r) { return r[key]; }).filter(function (x) { return typeof x === 'number' && !isNaN(x); });
    return v.length ? { avg: v.reduce(function (a, b) { return a + b; }, 0) / v.length, n: v.length } : null;
  }

  function biggestLeak(rounds, index) {
    var b = benchmarks(index);
    var cats = [];
    var p = mean(rounds, 'putts'); if (p) cats.push({ key: 'putting', label: 'Putting', yours: p.avg, bench: b.putts, cost: (p.avg - b.putts) * WEIGHT.putts, unit: 'putts per round' });
    var g = mean(rounds, 'gir'); if (g) cats.push({ key: 'approach', label: 'Approach shots (greens in regulation)', yours: g.avg, bench: b.gir, cost: (b.gir - g.avg) * WEIGHT.gir, unit: 'greens hit' });
    var f = mean(rounds, 'fairways'); if (f) cats.push({ key: 'tee', label: 'Driving accuracy', yours: f.avg, bench: b.fairways, cost: (b.fairways - f.avg) * WEIGHT.fairways, unit: 'fairways hit (of 14)' });
    var pe = mean(rounds, 'penalties'); if (pe) cats.push({ key: 'penalties', label: 'Penalty strokes', yours: pe.avg, bench: b.penalties, cost: (pe.avg - b.penalties) * WEIGHT.penalties, unit: 'penalty strokes per round' });
    if (!cats.length) return { key: 'none', label: 'Not enough stats', cost: 0, cats: [] };
    cats.sort(function (a, b2) { return b2.cost - a.cost; });
    var top = cats[0];
    top.cats = cats;
    top.relative = top.cost <= 0; // no category worse than benchmark: pick the weakest relative one
    return top;
  }

  function aid(asin, name, why) { return { asin: asin, name: name, why: why, url: 'https://www.amazon.com/dp/' + asin + '?tag=' + TAG }; }

  var PLANS = {
    putting: {
      drill: 'Gate-and-ladder (15 min, 2x a week): set two tees just wider than your putter head 4 ft from the hole and make 10 in a row through the gate. Then lag 3 balls each from 20, 30 and 40 ft. Every ball must finish inside 3 ft (a putter length) or past the hole. Restart the ladder if one comes up short.',
      aids: [aid('B01718IMYY', 'Pelz Golf Putting Tutor', 'Start-line gates and a square face: the 4-ft part of the drill.'),
             aid('B0BL1SSV8X', 'PuttOUT Premium Pressure Putt Trainer', 'Rewards perfect speed, which fixes 3-putts.'),
             aid('B005SI5PWM', 'EyeLine Golf Classic Putting Mirror', 'Checks eyes, shoulders and face at setup in seconds.')]
    },
    approach: {
      drill: '9-ball ladder (20 min): pick targets at 75, 100 and 125 yards. Hit 3 balls to each and score 1 point for every ball on the "green" (a 10-yard circle). Write the score down. Repeat weekly and try to beat it. Hit every shot with your full pre-shot routine.',
      aids: [aid('B000EZYLRY', "Dr. Gary Wiren's Impact Bag", 'Trains hands-ahead, ball-first contact at home.'),
             aid('B00II5RSR2', 'Tour Striker Smart Ball', 'Keeps arms and body connected for solid iron strikes.'),
             aid('B097DWG9MN', 'PRGR HS 130-A Portable Launch Monitor', 'Learn your real carry distances for each club.')]
    },
    tee: {
      drill: 'Fairway gate (15 min at the range): lay two alignment sticks on the ground to set your aim. Pick two targets about 30 yards apart as your "fairway". Hit 10 drivers at 80% speed and count how many finish inside. When you get to 7 out of 10, add speed.',
      aids: [aid('B09YYX7C6R', 'SuperStroke Alignment Sticks (2)', 'Fixes aim and ball position, the root of most misses.'),
             aid('B07HXTFD8D', 'Orange Whip Full-Size Swing Trainer', 'Builds tempo and balance for a repeatable driver swing.'),
             aid('B0053C3WDC', 'SKLZ Gold Flex Swing Trainer', 'Tempo trainer that doubles as a pre-round warm-up.')]
    },
    penalties: {
      drill: 'Safe-side game (next 3 rounds): before every tee shot, name the side where the penalty area is and aim at the opposite side of the fairway. Hit the club that cannot reach the trouble, even if that means less than driver. Track your penalty strokes on the card.',
      aids: [aid('B0BVFP6KXC', 'REDTIGER Golf Rangefinder with Slope', 'Know the exact yardage to the water or OB before you choose a club.'),
             aid('B09YYX7C6R', 'SuperStroke Alignment Sticks (2)', 'Practice aiming away from trouble on the range.'),
             aid('B07HXTFD8D', 'Orange Whip Full-Size Swing Trainer', 'Smoother tempo means fewer big misses.')]
    },
    none: {
      drill: 'Track 4 stats on your next 3 rounds: putts, fairways, greens in regulation and penalty strokes. The one that looks worst is where to practice first. Until then, use the 4-ft gate drill: make 10 in a row from 4 ft before every round.',
      aids: [aid('B09YYX7C6R', 'SuperStroke Alignment Sticks (2)', 'The cheapest aid with the biggest payoff.'),
             aid('B0BL1SSV8X', 'PuttOUT Premium Pressure Putt Trainer', 'Speed control for fewer 3-putts.'),
             aid('B000EZYLRY', "Dr. Gary Wiren's Impact Bag", 'Better contact, at home.')]
    }
  };

  function analyze(rounds) {
    var hi = handicapIndex(rounds);
    if (!hi.ok) return hi;
    var leak = biggestLeak(rounds, hi.index);
    var plan = PLANS[leak.key];
    return { ok: true, handicap: hi, leak: leak, drill: plan.drill, aids: plan.aids };
  }

  return { round1: round1, differential: differential, handicapIndex: handicapIndex, courseHandicap: courseHandicap, benchmarks: benchmarks,
           biggestLeak: biggestLeak, analyze: analyze, validateRound: validateRound, PLANS: PLANS, TAG: TAG };
});

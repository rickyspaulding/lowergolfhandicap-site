// Run: node tests/calc.test.js   (expected values were worked out by hand from the WHS formula)
const L = require('../assets/calc.js');
let pass = 0, fail = 0; const lines = [];
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${JSON.stringify(got)}${ok ? '' : ' want ' + JSON.stringify(want)}`);
}
const R = (score, rating, slope, x) => Object.assign({ score, rating, slope }, x || {});

// Differentials
eq('diff 85 / 71.2 / 129', L.differential(85, 71.2, 129), 12.1);
eq('diff 88 / 70.4 / 125', L.differential(88, 70.4, 125), 15.9);
eq('diff 90 / 72.0 / 131', L.differential(90, 72.0, 131), 15.5);
eq('diff 79 / 69.5 / 120', L.differential(79, 69.5, 120), 8.9);
eq('diff 70 / 72.0 / 135 (under rating)', L.differential(70, 72.0, 135), -1.7);
eq('diff slope 113 = score - rating', L.differential(80, 72.0, 113), 8.0);

// WHS small-sample rules
const A = [R(85, 71.2, 129), R(88, 70.4, 125), R(90, 72.0, 131)];
eq('3 rounds: lowest (12.1) - 2.0', L.handicapIndex(A).index, 10.1);
const B = A.concat([R(79, 69.5, 120)]);
eq('4 rounds: lowest (8.9) - 1.0', L.handicapIndex(B).index, 7.9);
const C = B.concat([R(95, 72.3, 133)]);
eq('5 rounds: lowest (8.9)', L.handicapIndex(C).index, 8.9);
const D = [R(76, 72.1, 131), R(75, 71.4, 128), R(78, 72.1, 131), R(74, 70.8, 126), R(77, 71.4, 128)];
eq('4-handicap golfer, 5 rounds: diffs', L.handicapIndex(D).differentials, [3.4, 3.2, 5.1, 2.9, 4.9]);
eq('4-handicap golfer, 5 rounds: index', L.handicapIndex(D).index, 2.9);
const E = [R(70, 72.0, 135), R(72, 72.0, 135), R(71, 72.0, 135)];
eq('plus golfer, 3 rounds: -1.7 - 2.0', L.handicapIndex(E).index, -3.7);
const six = C.concat([R(84, 70.4, 125)]); // diff 0.904*13.6 = 12.3
eq('6 rounds: avg best 2 (8.9, 12.1) - 1.0', L.handicapIndex(six).index, 9.5);
// 20 rounds: differentials 1..20 (slope 113, rating 72): best 8 = 1..8, avg 4.5
const T = Array.from({ length: 20 }, (_, i) => R(73 + i, 72.0, 113));
eq('20 rounds: average of best 8', L.handicapIndex(T).index, 4.5);
eq('2 rounds rejected', L.handicapIndex(A.slice(0, 2)).ok, false);
eq('cap at 54.0', L.handicapIndex([R(160, 60, 155), R(160, 60, 155), R(160, 60, 155)]).index, 54);
eq('rounding .05 up', L.round1(12.05), 12.1);

// Course Handicap uses Index × Slope / 113 + (Course Rating − Par), rounded to strokes.
eq('course handicap at neutral rating/par', L.courseHandicap(18, 113, 72, 72).strokes, 18);
eq('course handicap applies slope and rating adjustment', L.courseHandicap(12.3, 130, 71.4, 72).strokes, 14);
eq('course handicap rounds a half stroke up', L.courseHandicap(10, 113, 72.5, 72).strokes, 11);
eq('course handicap supports plus index', L.courseHandicap(-2.4, 125, 71, 72).strokes, -4);
eq('course handicap returns raw result', Math.round(L.courseHandicap(10, 120, 70.5, 72).unrounded * 100) / 100, 9.12);
eq('course handicap rejects invalid slope', L.courseHandicap(10, 160, 72, 72).ok, false);
eq('course handicap rejects missing values', L.courseHandicap(NaN, 113, 72, 72).ok, false);

// Validation
eq('slope 160 rejected', L.validateRound(R(85, 71, 160)).length > 0, true);
eq('valid round accepted', L.validateRound(R(85, 71, 128)).length, 0);

// Biggest leak
const S = [R(92, 71.2, 129, { putts: 37, fairways: 6, gir: 4, penalties: 2 }), R(88, 70.4, 125, { putts: 35, fairways: 7, gir: 5, penalties: 1 }),
           R(90, 71.2, 129, { putts: 36, fairways: 5, gir: 5, penalties: 2 }), R(86, 69.8, 122, { putts: 34, fairways: 8, gir: 6, penalties: 1 })];
const s = L.analyze(S);
eq('site sample: index (4 rounds, 15.0 - 1.0)', s.handicap.index, 14.0);
eq('site sample: leak', s.leak.key, 'putting');
eq('site sample: 3 aids, all tagged', s.aids.map(a => a.url.endsWith('?tag=lowergolfhandicap-20')), [true, true, true]);
const ap = L.analyze(S.map(r => Object.assign({}, r, { putts: 31, gir: 2, fairways: 8, penalties: 1 })));
eq('poor greens in regulation -> approach', ap.leak.key, 'approach');
const pe = L.analyze(S.map(r => Object.assign({}, r, { putts: 31, gir: 7, fairways: 8, penalties: 5 })));
eq('lots of penalties -> penalties', pe.leak.key, 'penalties');
const tee = L.analyze(S.map(r => Object.assign({}, r, { putts: 31, gir: 7, fairways: 1, penalties: 1 })));
eq('few fairways -> tee', tee.leak.key, 'tee');
eq('no stats -> none', L.analyze(A).leak.key, 'none');
eq('stats on only one round still work', L.analyze([A[0], A[1], R(90, 72, 131, { putts: 40 })]).leak.key, 'putting');

console.log(lines.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

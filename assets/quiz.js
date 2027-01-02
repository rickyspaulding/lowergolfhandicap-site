/* Golf quiz: scoring and plan building (no DOM). Runs in the browser and in Node for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./calc.js'));
  else root.LGHQuiz = factory(root.LGH);
})(typeof self !== 'undefined' ? self : this, function (LGH) {
  'use strict';
  var KEY = 'lgh-quiz-v1';
  var AREAS = {
    penalties: { name: 'Penalties', noun: 'avoiding penalties', course: 'Mark a "P" on your card for every penalty stroke. Your goal is fewer than last round.' },
    approach: { name: 'Approach shots', noun: 'approach shots', course: 'Take enough club to reach the middle of every green. Count the greens you hit.' },
    tee: { name: 'Driving', noun: 'driving', course: 'On tight holes, hit the longest club that keeps you out of trouble. Count the tee shots you can play your next shot from.' },
    chipping: { name: 'Chipping', noun: 'chipping', course: 'Use one club for every simple chip. Count how often you need only one putt after.' },
    putting: { name: 'Putting', noun: 'putting', course: 'On every long putt, think only about speed. Count your 3-putts.' }
  };
  // Ties go to the area listed first: big numbers and long-game misses usually cost the most.
  var ORDER = ['penalties', 'approach', 'tee', 'chipping', 'putting'];

  // Option order is always good, medium, bad = 0, 1, 2. "why" is said back to the golfer.
  var QUESTIONS = [
    { id: 'penalties', q: 'How many balls do you lose or hit out of play in a round?', options: [
      ['None or 1', ''], ['2 or 3', 'you lose 2 or 3 balls a round'], ['4 or more', 'you lose 4 or more balls a round']] },
    { id: 'tee', q: 'What usually happens with your tee shots?', options: [
      ['In play, ready for the next shot', ''], ['I miss, but I can still advance it', 'your tee shots miss a lot'], ['I often have to punch out', 'your tee shots often leave you punching out']] },
    { id: 'approach', q: 'You have 150 yards left. What usually happens?', options: [
      ['On the green or close to it', ''], ['Decent hit, but it misses', 'your approach shots miss the green'], ['Fat, thin, or way short', 'you often hit approach shots fat, thin, or short']] },
    { id: 'chipping', q: 'You are just off the green. How often do you chip it close enough for one putt?', options: [
      ['About half the time or more', ''], ['Once in a while', 'you only chip it close once in a while'], ['Almost never', 'you almost never chip it close']] },
    { id: 'putting', q: 'How many times do you 3-putt in a round?', options: [
      ['None or 1', ''], ['2 or 3', 'you 3-putt 2 or 3 times a round'], ['4 or more', 'you 3-putt 4 or more times a round']] },
    { id: 'avoid', q: 'Which clubs do you trust the least?', options: [['Driver', 'driver'], ['Fairway woods and hybrids', 'woods'], ['4, 5 and 6 irons', 'irons'], ['Short irons and wedges', 'short'], ['I trust them all', 'none']] },
    { id: 'place', q: 'Where can you practice most often?', options: [['At home', 'home'], ['At the range', 'range'], ['Range and practice green', 'both']] },
    { id: 'time', q: 'How much time can you give it, 4 days a week?', options: [['10 minutes', 10], ['20 minutes', 20], ['30 minutes', 30]] }
  ];
  var RANGES = [['Under 80', 77], ['80s', 85], ['90s', 95], ['100 or more', 105]];

  // goal = [handicap under 10, 10 to 19, 20 or more]
  var DRILLS = {
    gate: { area: 'putting', name: '4-foot gate', at: ['home', 'green'], min: 5, steps: ['Set two tees or coins just wider than your putter head, about 1 foot in front of the ball.', 'Putt through the gate to a hole or cup 4 feet away.', 'Hit a tee or miss the cup and your count goes back to zero.'], track: 'Best streak', goal: ['10 in a row', '7 in a row', '5 in a row'] },
    lag: { area: 'putting', name: 'Lag ladder', at: ['home', 'green'], min: 8, steps: ['Putt 3 balls each from 20, 30 and 40 feet. On carpet, use 10, 15 and 20 feet.', 'Score a point if the ball stops past the hole and within a putter length, or goes in.', 'Short putts score zero.'], track: 'Points out of 9', goal: ['7 of 9', '5 of 9', '4 of 9'] },
    clock: { area: 'putting', name: '3-foot clock', at: ['home', 'green'], min: 5, steps: ['Place 6 balls in a circle 3 feet around the hole.', 'Make all 6 in a row. A miss sends you back to the start.', 'Use your full routine on every putt.'], track: 'Full circles', goal: ['3 circles', '2 circles', '1 circle'] },
    landing: { area: 'chipping', name: 'Landing spot', at: ['home', 'green'], min: 8, steps: ['Lay a towel 3 big steps in front of you. At home, use foam balls.', 'Chip 10 balls and try to land each one on the towel.', 'Keep your weight on your front foot and brush the grass.'], track: 'Towel hits out of 10', goal: ['7 of 10', '5 of 10', '3 of 10'] },
    oneclub: { area: 'chipping', name: 'One club, three flags', at: ['green'], min: 8, steps: ['Take one club, such as a pitching wedge.', 'Chip 3 balls each to a short, middle and far hole.', 'Score a point for every ball that stops within 6 feet.'], track: 'Points out of 9', goal: ['6 of 9', '4 of 9', '2 of 9'] },
    updown: { area: 'chipping', name: 'Up and down game', at: ['green'], min: 12, steps: ['Drop 1 ball in a random spot off the green.', 'Chip it, then putt until it goes in.', 'Do that 9 times from 9 different spots.'], track: 'Times you got in with one chip and one putt, out of 9', goal: ['5 of 9', '3 of 9', '2 of 9'] },
    towel: { area: 'approach', name: 'Towel strike', at: ['home', 'range'], min: 6, steps: ['Lay a folded towel about 4 inches behind the ball. At home, use a mat and foam balls.', 'Hit 10 half swings with a middle iron.', 'If you hit the towel first, the strike was fat.'], track: 'Clean hits out of 10', goal: ['9 of 10', '8 of 10', '6 of 10'] },
    ladder: { area: 'approach', name: '9-ball ladder', at: ['range'], min: 8, steps: ['Pick targets at about 75, 100 and 125 yards.', 'Hit 3 balls to each one with your full routine.', 'Score a point for every ball within about 10 yards of the target.'], track: 'Points out of 9', goal: ['6 of 9', '4 of 9', '3 of 9'] },
    carry: { area: 'approach', name: 'Know your carry numbers', at: ['range'], min: 8, steps: ['Pick 3 clubs, such as a wedge, an 8-iron and a 6-iron.', 'Hit 5 smooth shots with each and note where they land, not where they roll.', 'Throw out the best and worst. Write down the middle number.'], track: 'Middle carry for each club', goal: ['3 clubs written down', '3 clubs written down', '3 clubs written down'] },
    tempo: { area: 'tee', name: '3-count tempo swings', at: ['home', 'range'], min: 5, steps: ['Make slow practice swings with no ball. Check your space first.', 'Count "one-two" going back and "three" as you swing through.', 'Hold your finish until the club stops. Do 20.'], track: 'Balanced finishes out of 20', goal: ['19 of 20', '17 of 20', '15 of 20'] },
    fairway: { area: 'tee', name: 'Fairway gate', at: ['range'], min: 8, steps: ['Pick two targets about 30 yards apart. That is your fairway.', 'Hit 10 tee shots at about 80% speed.', 'Check your aim before every one.'], track: 'Fairways out of 10', goal: ['7 of 10', '6 of 10', '4 of 10'] },
    feet: { area: 'tee', name: 'Feet-together drives', at: ['range'], min: 5, steps: ['Stand with your feet touching.', 'Hit 10 balls at half to three-quarter speed.', 'If you lose your balance, slow down.'], track: 'Solid, balanced hits out of 10', goal: ['8 of 10', '7 of 10', '5 of 10'] },
    map: { area: 'penalties', name: 'Hazard map', at: ['home', 'range'], min: 10, steps: ['Look at the scorecard or a map of the course you play next.', 'For each tee shot, write down the trouble and the safe side.', 'Pick the club that cannot reach the trouble.'], track: 'Holes planned', goal: ['6 holes a day', '6 holes a day', '6 holes a day'] },
    round: { area: 'penalties', name: 'Play a round on the range', at: ['range'], min: 15, steps: ['Play 9 pretend holes. Say your target and your safe side before each shot.', 'Switch clubs the way you would on the course.', 'A shot that ends on the trouble side is a penalty.'], track: 'Penalties in 9 holes (lower is better)', goal: ['1 or fewer', '2 or fewer', '3 or fewer'] }
  };
  // Play to your strengths: how to stay out of spots that need the club they trust least.
  var STRATEGY = {
    driver: { clubs: 'driver', steps: ['Pick the longest club you trust off the tee. Use it on every hole with trouble.', 'Save the driver for wide open holes until your practice scores go up.', 'A shorter shot in play beats a long one you have to punch out from.'] },
    woods: { clubs: 'fairway woods and hybrids', steps: ['On par 5s, split the hole into shots with clubs you like.', 'If you can\'t reach the green with a club you trust, don\'t force it. Lay up.', 'Pick the lay-up spot that leaves your favorite club next.'] },
    irons: { clubs: '4, 5 and 6 irons', steps: ['Before you tee off, find the spot that leaves you a 7-iron or less.', 'If a hole is too long for that, play short of the green with a club you trust, then chip on.', 'On long par 3s, use a hybrid if you like it, or play to the safe front side.'] },
    short: { clubs: 'short irons and wedges', steps: ['Lay up to a distance that gives you a full swing. Skip the half shots.', 'Aim for the middle of the green, not the flag.', 'Close to the green, putt or bump it along the ground when you can.'] },
    none: { clubs: '', steps: ['Pick the club you hit best.', 'Plan as many holes as you can to leave that club into the green.', 'When you\'re between two clubs, take the one you like more.'] }
  };
  var PICKS = { putting: ['lag', 'gate', 'clock'], chipping: ['landing', 'oneclub', 'updown'], approach: ['towel', 'ladder', 'carry'], tee: ['tempo', 'fairway', 'feet'], penalties: ['map', 'round', 'tempo'] };
  // At home some areas have one drill of their own, so these fill the time.
  var HOME_EXTRA = { approach: ['tempo'], tee: ['towel'], chipping: ['gate'], penalties: ['tempo'], putting: [] };

  function usable(area, place) {
    var ok = function (id) {
      var at = DRILLS[id].at;
      if (at.indexOf('home') !== -1) return true;
      if (place === 'home') return false;
      return at.indexOf('range') !== -1 || (place === 'both' && at.indexOf('green') !== -1);
    };
    var list = PICKS[area].filter(ok);
    if (list.length < 2) HOME_EXTRA[area].forEach(function (id) { if (list.indexOf(id) === -1) list.push(id); });
    return list;
  }
  function fit(ids, minutes) {
    var out = [], used = 0;
    ids.forEach(function (id) { if (out.indexOf(id) === -1 && (!out.length || used + DRILLS[id].min <= minutes)) { out.push(id); used += DRILLS[id].min; } });
    return out;
  }

  function diagnose(a) {
    var scores = (a.scores && a.scores.length >= 3) ? a.scores : [a.range, a.range, a.range];
    var hi = LGH.handicapIndex(scores.map(function (s) { return { score: s, rating: 72, slope: 113 }; }));
    if (!hi.ok) return hi;
    var ranked = ORDER.slice().sort(function (x, y) { return a[y] - a[x] || ORDER.indexOf(x) - ORDER.indexOf(y); });
    var even = a[ranked[0]] === 0;
    if (even) ranked = ['approach', 'tee', 'chipping', 'putting', 'penalties'];
    var focus = ranked[0], second = ranked[1];
    var q = QUESTIONS.filter(function (x) { return x.id === focus; })[0];
    var level = hi.index < 10 ? 0 : hi.index < 20 ? 1 : 2;
    return { ok: true, index: hi.index, goal: LGH.round1(hi.index - (level === 0 ? 1 : 2)), level: level, rough: !(a.scores && a.scores.length >= 3),
      focus: focus, second: second, even: even, why: even ? '' : q.options[a[focus]][1], ranked: ranked };
  }

  function buildPlan(a) {
    var d = diagnose(a);
    if (!d.ok) return d;
    var main = usable(d.focus, a.place), other = usable(d.second, a.place);
    var F = AREAS[d.focus], S = AREAS[d.second];
    return { ok: true, result: d, minutes: a.time, place: a.place, strategy: STRATEGY[a.avoid] || STRATEGY.none, weeks: [
      { title: 'Get your starting score', text: 'Learn the drill and write down every score. Do not worry if it is low. This is the number you will beat.', drills: fit(main, a.time) },
      { title: 'Beat your starting score', text: 'Same drills, same order. Try to beat last week\'s best by one.', drills: fit(main, a.time) },
      { title: 'Add ' + S.noun, text: a.time === 10 ? 'Do your main drill on days 1 and 3, and the new one on days 2 and 4.' : 'Keep your main drill going and start on your second weak spot.', drills: fit([main[0], other.filter(function (x) { return x !== main[0]; })[0]], Math.max(a.time, 16)) },
      { title: 'Take it to the course', text: 'Go for the goal number on each drill. Then play a round with your game plan and the on-course job below.', drills: fit(main, a.time), course: F.course }
    ] };
  }
  return { KEY: KEY, AREAS: AREAS, ORDER: ORDER, QUESTIONS: QUESTIONS, RANGES: RANGES, DRILLS: DRILLS, STRATEGY: STRATEGY, diagnose: diagnose, buildPlan: buildPlan };
});

const Q = require('../assets/quiz.js'); const assert = require('assert');
const base = { scores: [92, 88, 95], penalties: 0, tee: 0, approach: 0, chipping: 0, putting: 0, place: 'both', time: 20 };
const mk = o => Object.assign({}, base, o);
let n = 0; const t = (name, f) => { f(); n++; console.log('PASS  ' + name); };
t('index matches the calculator', () => assert.equal(Q.diagnose(base).index, 14));
t('goal is 2 lower in the middle band', () => assert.equal(Q.diagnose(base).goal, 12));
t('worst answer wins', () => { for (const k of Q.ORDER) assert.equal(Q.diagnose(mk({ [k]: 2 })).focus, k); });
t('tie goes to penalties over putting', () => { const d = Q.diagnose(mk({ putting: 2, penalties: 2 })); assert.equal(d.focus, 'penalties'); assert.equal(d.second, 'putting'); });
t('no weak spot is handled', () => { const d = Q.diagnose(base); assert.ok(d.even); assert.equal(d.focus, 'approach'); });
t('range instead of scores works', () => { const d = Q.diagnose(mk({ scores: [], range: 95 })); assert.equal(d.index, 21); assert.ok(d.rough); });
t('every answer mix gives a usable plan', () => {
  let c = 0;
  for (let i = 0; i < 243; i++) for (const place of ['home', 'range', 'both']) for (const time of [10, 20, 30]) for (const range of [77, 85, 95, 105]) {
    const a = { scores: [], range, place, time }; let x = i; Q.ORDER.forEach(k => { a[k] = x % 3; x = Math.floor(x / 3); });
    const p = Q.buildPlan(a); assert.ok(p.ok); assert.equal(p.weeks.length, 4);
    p.weeks.forEach((w, wi) => {
      assert.ok(w.drills.length, 'empty week'); assert.equal(new Set(w.drills).size, w.drills.length);
      assert.ok(w.drills.every(id => Q.DRILLS[id]));
      if (place === 'home') w.drills.forEach(id => assert.ok(Q.DRILLS[id].at.includes('home'), id));
      if (place === 'range') w.drills.forEach(id => assert.ok(Q.DRILLS[id].at.some(z => z !== 'green'), id));
      const m = w.drills.reduce((s, id) => s + Q.DRILLS[id].min, 0);
      assert.ok(m <= Math.max(time, wi === 2 ? 18 : 0, Q.DRILLS[w.drills[0]].min), `${m} min for ${time}`);
    }); c++;
  } console.log('      ' + c + ' plans checked');
});
t('each club answer has its own game plan', () => { const q = Q.QUESTIONS.find(x => x.id === 'avoid'); for (const [, v] of q.options) assert.equal(Q.buildPlan(mk({ avoid: v })).strategy, Q.STRATEGY[v]); });
console.log(n + ' passed');

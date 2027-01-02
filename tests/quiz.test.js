const Q = require('../assets/quiz.js'); const assert = require('assert');
const opt = id => Q.QUESTIONS.find(q => q.id === id).options.map(o => o[1]); let n = 0;
for (const score of opt('score')) for (const weak of opt('weak')) for (const club of opt('club')) { assert.ok(Q.valid({ score, weak, club })); n++; }
for (const p of Object.values(Q.PLANS)) { assert.equal(p.drills.length, 4); p.drills.forEach(d => { assert.equal(d.steps.length, 3); assert.ok(d.count && d.steps.join(' ').match(/10/)); }); }
assert.ok(!Q.valid(null) && !Q.valid({ weak: 'x' }));
console.log(n + ' answer mixes passed');

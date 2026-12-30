// Writes tests/pipdelve-daily-steps.json: the step each Daily (Easy) and Hard Daily (Normal) deal of 2027 takes
// (logic/solve.js D.dailyCode). tests/logic-pipdelve.test.js checks each listed deal is won by a replayed solve,
// and checks a few dates step by step. Run after a change to the solver, the rules or D.DAILY:
// node tools/pipdelve-daily-steps.js
'use strict';
const fs = require('fs');
const path = require('path');
const D = require('../games/pipdelve/logic/solve.js');
const out = { from: '2027-01-01', days: 365, easy: [], normal: [] };
for (const mode of ['easy', 'normal']) {
  for (let i = 0; i < out.days; i++) out[mode].push(D.dailyStep(new Date(2027, 0, 1 + i), mode));
}
fs.writeFileSync(path.join(__dirname, '..', 'tests', 'pipdelve-daily-steps.json'), JSON.stringify(out) + '\n');
console.log('easy max step', Math.max(...out.easy), 'normal max step', Math.max(...out.normal));

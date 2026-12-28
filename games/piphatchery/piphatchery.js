// Pip Hatchery node entry: loads the rule parts in page order, for tests and tools (the page loads logic/*.js itself).
'use strict';
const PARTS = ['logic/core.js', 'logic/sheet.js', 'logic/tour.js', 'logic/park.js', 'logic/score.js', 'logic/game.js', 'logic/table.js'];
let H = null;
for (const p of PARTS) H = require('./' + p);
H.PARTS = PARTS;
module.exports = H;

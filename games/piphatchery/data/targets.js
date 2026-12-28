// Pip Hatchery data: solo targets (the casual bot's 25th percentile), written by tools/piphatch-sim.js --write.
(function (root) {
  'use strict';
  var D = root.HatchData = root.HatchData || {};
  D.TARGETS = { A: 54, B: 53, starter: 50 };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);

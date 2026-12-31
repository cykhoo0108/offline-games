// Pip Star Crew data: Job Board side jobs and the shops (town and trader stock). Owner: jobs job.
// need: { flag } (a found thing) or { won: place } (a fight place won). Every job pays; none costs money.
(function (root) {
  'use strict';
  var T = {
    file: 'jobs.js',
    jobs: {
      lostgoggles: { name: 'Lost Goggles', client: 'Pell, a wind-farm boy', text: 'I lost my goggles near the windmills. Please find them!',
        need: { flag: 'goggles' }, reward: { gold: 60, exp: 40, items: ['grease'] }, thanks: 'My goggles! Just like yours, Kip.' },
      nightlights: { name: 'Night Lights', client: 'Moll, the lamp keeper', text: 'Dust Moths crowd my old lamp post. Shoo them off?',
        need: { won: 'p6' }, reward: { gold: 80, exp: 30, items: ['lampcharm'] }, thanks: 'The lamp shines again. Take this charm.' }
    },
    shops: {
      ember: { name: 'Ember Dome shop', stock: ['mendgel', 'grease', 'dunecoat', 'heavywrench'] },
      trader1: { name: 'Rova the trader', stock: ['mendgel', 'grease', 'brass', 'dunecoat'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);

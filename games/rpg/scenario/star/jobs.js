// Pip Star Crew data: Job Board side jobs and the shops (town and trader stock). Owner: jobs job.
// need: { flag } (a found thing) or { won: place } (a fight place won). Every job pays; none costs money.
(function (root) {
  'use strict';
  var T = {
    file: 'jobs.js',
    jobs: {
      lostgoggles: { name: 'Lost Goggles', client: 'Pell, a wind-farm boy', text: 'I lost my goggles near the windmills. Please find them!',
        need: { flag: 'goggles' }, reward: { gold: 60, exp: 40, items: ['grease'] }, thanks: 'My goggles! Just like yours, Kip.',
        wait: 'I think I lost them by the windmills.', after: 'I wear my goggles every day now!' },
      nightlights: { name: 'Night Lights', client: 'Moll, the lamp keeper', text: 'Dust Moths crowd my old lamp post. Shoo them off?',
        need: { won: 'p6' }, reward: { gold: 80, exp: 30, items: ['lampcharm'] }, thanks: 'The lamp shines again. Take this charm.',
        wait: 'The lamp post is on the far right path.', after: 'My lamp shines all night now.' },
      tamcrate: { name: "Tam's Crate", client: 'Tam the carter', text: 'My crate sank in the Loose Sand. Can you dig it out?',
        need: { flag: 'tamcrate' }, reward: { gold: 70, exp: 30, items: ['mendgel', 'mendgel'] }, thanks: 'My crate! Here, take some Mend Gel.',
        wait: 'The Loose Sand is past the Wind break camp.', after: 'My cart rolls again. Thank you!' },
      riddle: { name: 'The Wind-Farm Riddle', client: 'Old Fenn', text: 'Answer my three questions. The answers are in town talk!',
        need: { asks: [
          { q: 'How many suns are in our sky?', opts: ['One', 'Two', 'Three'], right: 1 },
          { q: 'What never misses, says Coach Bo?', opts: ['Hits', 'Techs', 'Guard'], right: 1 },
          { q: 'Where do all the pipes lead?', opts: ['The dry well', 'The wind farm', 'The Old Pump Works'], right: 2 }
        ] }, reward: { gold: 120, exp: 40, items: ['windcharm'] }, thanks: 'All right! Take my old Wind Charm.',
        wait: 'Ready for my questions?', wrong: 'Not quite. Ask around town, then come back.', after: 'You listen well, young ones.' }
    },
    shops: {
      ember: { name: 'Ember Dome shop', stock: ['mendgel', 'grease', 'dunecoat', 'heavywrench'] },
      trader1: { name: 'Rova the trader', stock: ['mendgel', 'grease', 'brass', 'dunecoat'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);

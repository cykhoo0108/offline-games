// Pip Star Crew: every shared id, in one place. Each job's file defines only the ids listed here for its tables,
// and refers to others only by these ids. tools/rpg-check.js (and tests/logic-rpg-star.test.js) fail on an id that is
// defined but not listed, listed but not defined, or used but unknown. Add an id here first, then define it.
(function (root) {
  'use strict';
  var IDS = {
    heroes: ['kip', 'oda'],
    techs: ['frost', 'snap', 'qshot', 'mend', 'ward', 'clang', 'clear'],
    combos: ['freezelock'],
    status: ['daze', 'burn', 'frozen'],
    foes: ['nibbler', 'moth', 'crab', 'beetle', 'bigcrab', 'golembody', 'valvearm', 'steampuff'],
    groups: ['g_nib2', 'g_moth2', 'g_moth3', 'g_crabnib', 'g_beetcrab', 'g_bigcrab', 'g_mothnib', 'g_crab2', 'g_beetmoth', 'g_crab2nib', 'g_golem'],
    bosses: ['pumpgolem'],
    items: ['mendgel', 'grease', 'grit', 'dust', 'shard', 'scrap', 'goggles', 'tamcrate'],
    gear: ['pea', 'brass', 'coil', 'wrench', 'heavywrench', 'vest', 'coat', 'dunecoat', 'rustplate', 'lampcharm', 'pumpgear', 'frostlens', 'windcharm'],
    maps: ['ch1'],
    dungeons: ['pumpworks'],
    scenes: ['intro', 'goggles', 'roots', 'hush', 'dunes', 'shade'],
    jobs: ['lostgoggles', 'nightlights', 'tamcrate', 'riddle'],
    shops: ['ember', 'trader1'],
    towns: ['ember'],
    people: ['bo', 'wren', 'tess', 'nan', 'pell', 'moll', 'tam', 'fenn', 'board']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else root.RPGStarIds = IDS;
})(typeof window !== 'undefined' ? window : globalThis);

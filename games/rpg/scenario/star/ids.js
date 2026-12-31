// Pip Star Crew: every shared id, in one place. Each job's file defines only the ids listed here for its tables,
// and refers to others only by these ids. tools/rpg-check.js (and tests/logic-rpg-star.test.js) fail on an id that is
// defined but not listed, listed but not defined, or used but unknown. Add an id here first, then define it.
// Ids a later chapter adds follow a /* chN */ mark in each list.
(function (root) {
  'use strict';
  var IDS = {
    heroes: ['kip', 'oda',
      /* ch2 */ 'bex', 'mara'],
    techs: ['frost', 'snap', 'qshot', 'mend', 'ward', 'clang', 'clear',
      /* ch2 */ 'charge', 'wildswing', 'roar', 'stepin', 'rally', 'towline', 'frost2'],
    combos: ['freezelock',
      /* ch2 */ 'arcrush'],
    status: ['daze', 'burn', 'frozen'],
    foes: ['nibbler', 'moth', 'crab', 'beetle', 'bigcrab', 'golembody', 'valvearm', 'steampuff',
      /* ch2 */ 'hopper', 'gustmoth', 'scorp', 'wisp', 'kitehawk', 'grub', 'cavemoth', 'mothguard', 'burrower', 'queen', 'stormwing', 'veilwing'],
    groups: ['g_nib2', 'g_moth2', 'g_moth3', 'g_crabnib', 'g_beetcrab', 'g_bigcrab', 'g_mothnib', 'g_crab2', 'g_beetmoth', 'g_crab2nib', 'g_golem',
      /* ch2 */ 'g2_hop3', 'g2_mothhop', 'g2_scorp2', 'g2_kitejob', 'g2_wisp2scorp', 'g2_burrower', 'g2_kite2', 'g2_mothguard', 'g2_cavehop', 'g2_scorpwisp', 'g2_grubmoth', 'g2_cave3', 'g2_grubscorp', 'g2_kitecave', 'g2_queen'],
    bosses: ['pumpgolem',
      /* ch2 */ 'dustqueen'],
    items: ['mendgel', 'grease', 'grit', 'dust', 'shard', 'scrap', 'goggles', 'tamcrate',
      /* ch2 */ 'cookgel', 'wingdust', 'scorpglass', 'kitefeather', 'grubshell', 'waterjug'],
    gear: ['pea', 'brass', 'coil', 'wrench', 'heavywrench', 'vest', 'coat', 'dunecoat', 'rustplate', 'lampcharm', 'pumpgear', 'frostlens', 'windcharm',
      /* ch2 */ 'knuckles', 'ironfists', 'kitegaunt', 'arcblaster', 'pipewrench', 'hookwrench', 'ridervest', 'dunemail', 'mothcloak', 'captaincoat', 'kiteribbon', 'burrowboots'],
    maps: ['ch1',
      /* ch2 */ 'ch2'],
    dungeons: ['pumpworks',
      /* ch2 */ 'mothcave'],
    scenes: ['intro', 'goggles', 'roots', 'hush', 'dunes', 'shade',
      /* ch2 */ 'ch2intro', 'wagon', 'sayit', 'sandslide', 'queen', 'horn'],
    jobs: ['lostgoggles', 'nightlights', 'tamcrate', 'riddle',
      /* ch2 */ 'water', 'ranch', 'kite'],
    shops: ['ember', 'trader1',
      /* ch2 */ 'wellspring', 'tinker2'],
    towns: ['ember',
      /* ch2 */ 'wellspring'],
    people: ['bo', 'ivy', 'tess', 'nan', 'pell', 'moll', 'tam', 'fenn', 'board',
      /* ch2 */ 'nell', 'dov', 'pia', 'tavi', 'oll', 'board2', 'kitecrew']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else root.RPGStarIds = IDS;
})(typeof window !== 'undefined' ? window : globalThis);

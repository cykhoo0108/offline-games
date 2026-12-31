// Pip Star Crew chapter 2 (Wind Road): every new id this chapter adds, by table. Loaded right after ids.js:
// in the page it adds these to RPGStarIds; in node index.js merges them. Add an id here first, then define it.
(function (root) {
  'use strict';
  var IDS2 = {
    heroes: ['bex', 'mara'],
    techs: ['charge', 'wildswing', 'roar', 'cover', 'rally', 'towline', 'frost2'],
    combos: ['arcrush'],
    foes: ['hopper', 'gustmoth', 'scorp', 'wisp', 'kitehawk', 'grub', 'cavemoth', 'mothguard', 'burrower',
      'queen', 'stormwing', 'veilwing'],
    groups: ['g2_hop3', 'g2_mothhop', 'g2_scorp2', 'g2_kitejob', 'g2_wisp2scorp', 'g2_burrower', 'g2_kite2', 'g2_mothguard',
      'g2_cavehop', 'g2_scorpwisp', 'g2_grubmoth', 'g2_cave3', 'g2_grubscorp', 'g2_kitecave', 'g2_queen'],
    bosses: ['dustqueen'],
    items: ['cookgel', 'wingdust', 'scorpglass', 'kitefeather', 'grubshell', 'waterjug'],
    gear: ['knuckles', 'ironfists', 'kitegaunt', 'arcblaster', 'pipewrench', 'hookwrench', 'ridervest', 'dunemail',
      'mothcloak', 'captaincoat', 'kiteribbon', 'burrowboots'],
    maps: ['ch2'],
    dungeons: ['mothcave'],
    scenes: ['ch2intro', 'wagon', 'sayit', 'slide', 'queen', 'horn'],
    jobs: ['water', 'ranch', 'kite'],
    shops: ['wellspring', 'tinker2'],
    towns: ['wellspring'],
    people: ['nan', 'dov', 'pia', 'tam', 'oll', 'board2', 'kitecrew']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS2;
  else if (root.RPGStarIds) Object.keys(IDS2).forEach(function (t) { root.RPGStarIds[t] = (root.RPGStarIds[t] || []).concat(IDS2[t]); });
})(typeof window !== 'undefined' ? window : globalThis);

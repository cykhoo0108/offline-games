// Pip Star Crew chapter 3: every id chapter 3 defines (same shape as ids.js, these ids only). The integrator merges
// each list into ids.js after a /* ch3 */ mark (or index.js concats it). Bare ids are the frozen shared ones
// (REVIEW B: hero lumo, Lumo's techs, the ch3 learnAdd techs, the ch3 combos, status chill, map ch3); every
// chapter-local id has the c3_ prefix.
(function (root) {
  'use strict';
  var IDS = {
    heroes: ['lumo'],
    techs: ['gust', 'gust2', 'spark', 'spark2', 'lull', 'sap', 'song', 'gust3', 'spark3', 'oldwords',
      'wayback', 'haste', 'mark', 'snap2', 'mendall', 'revive', 'ward2', 'charge2'],
    combos: ['heathammer', 'icegale', 'sunlance', 'thunderdrop'],
    status: ['chill'],
    foes: ['c3_imp', 'c3_crab', 'c3_jelly', 'c3_gull', 'c3_eel', 'c3_snail', 'c3_rat', 'c3_anchorcrab', 'c3_barnacle',
      'c3_wyrmhead', 'c3_wyrmtail', 'c3_wyrmcrust'],
    groups: ['c3_g_crab2', 'c3_g_gullimp', 'c3_g_imp3', 'c3_g_jelly3', 'c3_g_gull2', 'c3_g_eelsnail', 'c3_g_eel2', 'c3_g_anchor',
      'c3_g_rat3', 'c3_g_ratsnail', 'c3_g_jellyeel', 'c3_g_snail2', 'c3_g_barnacle', 'c3_g_deck', 'c3_g_wyrm'],
    bosses: ['c3_saltwyrm'],
    items: ['c3_seagel', 'c3_tonic', 'c3_saltrock', 'c3_pearl', 'c3_eelskin', 'c3_reefshell', 'c3_jellydrop',
      'c3_note1', 'c3_note2', 'c3_note3', 'c3_lancescroll', 'c3_hammerscroll', 'c3_dropscroll', 'c3_skiffkey'],
    gear: ['c3_reedstaff', 'c3_coralstaff', 'c3_brinestaff', 'c3_harpoon', 'c3_anchorwrench', 'c3_tidefists', 'c3_robe',
      'c3_saltmail', 'c3_sailcoat', 'c3_brineboots', 'c3_impcharm', 'c3_pearlcharm'],
    maps: ['ch3'],
    dungeons: ['c3_wreck'],
    scenes: ['c3intro', 'c3_market', 'c3_reader', 'c3_drawing', 'c3_stars', 'c3_tidepool', 'c3_wyrm', 'c3_iknew', 'c3_booksdone'],
    jobs: ['c3_books', 'c3_thieves', 'c3_parrot'],
    shops: ['c3_market', 'c3_tinker', 'c3_trader'],
    towns: ['c3_saltmarket'],
    people: ['c3_tibb', 'c3_marn', 'c3_squawk', 'c3_neri', 'c3_hob', 'c3_dot', 'c3_gill', 'c3_board', 'c3_shelf', 'c3_dock']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = IDS;
  else root.RPGStarIds3 = IDS;
})(typeof window !== 'undefined' ? window : globalThis);

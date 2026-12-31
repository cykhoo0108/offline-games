// Pip Star Crew chapter 3: its data files in page order (after the chapter 2 files) and its art files.
// The integrator adds FILES to index.js, the page's script tags (same order) and sw.js; ids from ch3/ids.js go into
// ids.js; learnAdd in ch3/heroes.js goes into the hero learn lists (HANDOVER.md, ENGINE NEEDS 1).
'use strict';
module.exports = {
  FILES: ['ch3/heroes.js', 'ch3/skills.js', 'ch3/items.js', 'ch3/foes.js', 'bosses/saltwyrm.js', 'ch3/people.js',
    'towns/saltmarket.js', 'maps/ch3.js', 'dungeons/wreck.js', 'scenes/ch3.js', 'ch3/jobs.js'],
  ART: ['art/ch3/heroes.js', 'art/ch3/people.js', 'art/ch3/foes.js', 'art/bosses/saltwyrm.js', 'art/ch3/places.js']
};

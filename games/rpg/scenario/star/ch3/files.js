// Pip Star Crew chapter 3: its data files in page order (after the chapter 2 files) and its art files.
// index.js adds FILES to the node list; the page loads them after the chapter 2 data, then star.js. Its ids are in
// ids.js after the /* ch3 */ marks; star.js merges learnAdd in ch3/heroes.js into the hero learn lists.
'use strict';
module.exports = {
  FILES: ['ch3/heroes.js', 'ch3/skills.js', 'ch3/items.js', 'ch3/foes.js', 'bosses/saltwyrm.js', 'ch3/people.js',
    'towns/saltmarket.js', 'maps/ch3.js', 'dungeons/wreck.js', 'scenes/ch3.js', 'ch3/jobs.js'],
  ART: ['art/ch3/heroes.js', 'art/ch3/people.js', 'art/ch3/foes.js', 'art/bosses/saltwyrm.js', 'art/ch3/places.js']
};

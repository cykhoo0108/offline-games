// Pip Star Crew data: UI words for this scenario (title, help, the end of the try-out). Owner: story job.
(function (root) {
  'use strict';
  var T = {
    file: 'text.js',
    text: {
      title: 'Pip Star Crew', tag: 'Try-out', sub: 'Chapter 1: Dry Wells',
      blurb: 'A small sci-fi party RPG. Kip and Oda go down the Old Pump Works to save the wells.',
      help: [
        'Tap a place on the map to walk there. White circles show what they hold when you arrive.',
        'In Ember Dome, walk up to people and press A. They teach the basics and give jobs.',
        'In a fight, pick a move for each hero, then GO. Heroes act left to right.',
        'Hits can miss or crit. Techs never miss. Techs cost EN; EN refills at camp and town, and +2 a win.',
        'The battle log under a fight says what every foe did. Tap it to read the whole fight.',
        'Put two combo techs side by side for a combo. Frost + Ward = Freeze Lock.',
        'Won fights can be fought again for full EXP and the same drops.'
      ],
      endTitle: 'Thanks for trying!', endText: 'That is the end of chapter 1. More chapters are coming.'
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);

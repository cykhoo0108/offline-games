// Pip Delve card art, drawn in code (SVG strings). Looks only: reads a card's suit and value, never the rules.
// Monsters (spades, clubs) get a face that grows with the value: a slime (2-6), an imp (7-10), a horned brute (J, Q)
// and a crowned one (K, A). Weapons (diamonds): a dagger (2-4), a sword (5-7), a great sword (8-10). Potions
// (hearts): a flask filled to its value. Colours come from the theme: ink for monsters, pencil blue for weapons,
// the red for potions. The suit symbols are the page's shared #su0-#su3.
(function (root) {
  'use strict';
  var A = {};
  var RANKS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  function kind(c) { var s = c >> 4; return s === 2 ? 'weapon' : s === 1 ? 'potion' : 'monster'; }
  A.kind = kind;

  var EYE = function (x, y, r, mean) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="ey"/>' +
      (mean ? '<path d="M' + (x - r - 1.5) + ' ' + (y - r - 2) + 'l' + (r * 2 + 3) + ' ' + (mean > 0 ? 2.2 : -2.2) + '" class="ln"/>' : '');
  };
  function monster(v) {
    if (v <= 6) {   // slime: a drop with two eyes and a small grin
      var h = 13 - (v - 2);
      return '<path class="bd" d="M6 33 Q6 ' + h + ' 20 ' + (h - 2) + ' Q34 ' + h + ' 34 33 Q30 30 27 33 Q23 30 20 33 Q16 30 13 33 Q9 30 6 33z"/>' +
        EYE(15, 23, 2, 0) + EYE(25, 23, 2, 0) + '<path class="ln" d="M17 28q3 2 6 0"/>';
    }
    if (v <= 10) {  // imp: a round head, pointed ears, a frown, two fangs
      return '<path class="bd" d="M5 9 L12 16 Q20 10 28 16 L35 9 L33 22 Q33 34 20 34 Q7 34 7 22z"/>' +
        EYE(15, 22, 2.2, 1) + EYE(25, 22, 2.2, -1) +
        '<path class="ln" d="M14 29q6-3 12 0"/><path class="tt" d="M16 28.3l1.4 3 1.2-2.6zM24 28.3l-1.4 3-1.2-2.6z"/>';
    }
    var crown = v >= 13;
    var s = '<path class="hn" d="M9 17 Q3 8 6 2 Q10 9 14 12zM31 17 Q37 8 34 2 Q30 9 26 12z"/>' +
      '<path class="bd" d="M8 18 Q8 10 20 10 Q32 10 32 18 L32 26 Q32 36 20 36 Q8 36 8 26z"/>' +
      EYE(15, 21, 2.4, 1) + EYE(25, 21, 2.4, -1) +
      '<path class="ln" d="M13 29h14"/><path class="tt" d="M14 29l1.5 3.4 1.5-3.4zM19.2 29l.8 3 .8-3zM23 29l1.5 3.4 1.5-3.4z"/>';
    if (crown) s += '<path class="cr" d="M12 11 L12 4 L16 8 L20 2 L24 8 L28 4 L28 11z"/>';
    if (v === 14) s += '<circle cx="15" cy="21" r="1" class="gl"/><circle cx="25" cy="21" r="1" class="gl"/>';
    if (v === 12) s += '<path class="ln" d="M11 14q9-5 18 0"/>';
    return s;
  }
  function weapon(v) {
    if (v <= 4) {   // dagger, on a slant
      return '<g transform="rotate(-40 20 20)"><path class="bl" d="M18.5 4 L21.5 4 L22 23 L18 23z"/><path class="gd" d="M13 23h14v3H13z"/>' +
        '<path class="hd" d="M18.6 26h2.8v7h-2.8z"/><circle class="gd" cx="20" cy="35" r="2"/></g>';
    }
    if (v <= 7) {   // sword
      return '<g transform="rotate(-40 20 20)"><path class="bl" d="M18 1 L22 1 L22.5 25 L20 28 L17.5 25z" transform="translate(0 -2)"/>' +
        '<path class="gd" d="M11 24h18v3.4H11z"/><path class="hd" d="M18.5 27.4h3v7h-3z"/><circle class="gd" cx="20" cy="36" r="2.2"/></g>';
    }
    return '<g transform="rotate(-40 20 20)"><path class="bl" d="M17 -2 L23 -2 L24 24 L20 28 L16 24z"/><path class="ln" d="M20 0v23"/>' +   // great sword
      '<path class="gd" d="M9 24 Q20 21 31 24 L31 28 Q20 25.5 9 28z"/><path class="hd" d="M18.3 27h3.4v8h-3.4z"/>' +
      '<path class="gm" d="M20 33.5l2.4 2.5-2.4 2.5-2.4-2.5z"/></g>';
  }
  function potion(v) {   // a round flask, filled to v / 10
    var top = 33 - Math.round(17 * v / 10);
    return '<defs><clipPath id="pf' + v + '"><circle cx="20" cy="25" r="10.4"/></clipPath></defs>' +
      '<rect class="lq" x="8" y="' + top + '" width="24" height="' + (40 - top) + '" clip-path="url(#pf' + v + ')"/>' +
      '<path class="gs" d="M16.5 6h7v8.2a11 11 0 1 1-7 0z"/><path class="ck" d="M15.5 3h9v4h-9z"/>' +
      '<circle class="bb" cx="17" cy="' + (top + 4) + '" r="1.2"/><circle class="bb" cx="23" cy="' + (top + 7) + '" r="0.9"/>' +
      '<path class="sh" d="M13.5 22q1-4 4-5.5"/>';
  }
  A.role = function (c) {
    var v = c & 15, k = kind(c);
    return '<svg class="mk" viewBox="0 0 40 40" aria-hidden="true">' +
      (k === 'monster' ? monster(v) : k === 'weapon' ? weapon(v) : potion(v)) + '</svg>';
  };
  A.rank = function (c) { var v = c & 15; return RANKS[v] || String(v); };
  A.label = function (c) {
    var v = c & 15, k = kind(c), suit = ['spades', 'hearts', 'diamonds', 'clubs'][c >> 4];
    var r = RANKS[v] ? { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' }[v] : String(v);
    return (k === 'monster' ? 'Monster ' : k === 'weapon' ? 'Weapon ' : 'Potion ') + v + ', ' + r + ' of ' + suit;
  };
  // The inside of a card: corner rank and suit, the role picture, and the value for J-A.
  A.face = function (c) {
    var v = c & 15;
    return '<span class="rk">' + A.rank(c) + '</span><svg class="su" aria-hidden="true"><use href="#su' + (c >> 4) + '"/></svg>' +
      A.role(c) + (v > 10 ? '<span class="vl">' + v + '</span>' : '');
  };
  A.cls = function (c) {
    var k = kind(c);
    return 'dc ' + (k === 'monster' ? 'mon' : k === 'weapon' ? 'wpn' : 'pot') + ((c >> 4) === 1 || (c >> 4) === 2 ? ' red' : '');
  };
  // One whole card element as a string (for mocks and simple redraws).
  A.card = function (c, extra) {
    return '<div class="' + A.cls(c) + (extra ? ' ' + extra : '') + '" data-c="' + c + '">' + A.face(c) + '</div>';
  };
  // A small torch for the board's top corners.
  A.TORCH = '<svg class="torch" viewBox="0 0 24 48" aria-hidden="true"><path class="fl" d="M12 2 Q19 11 15.5 17 Q14 20 12 20 Q9 20 8 17 Q5 11 12 2z"/>' +
    '<path class="fi" d="M12 9 Q15.5 14 13.6 17.4 Q12 18.6 10.6 17.4 Q8.8 14 12 9z"/><path class="tc" d="M7 20h10l-2.4 6H9.4z"/><path class="tc" d="M10.6 26h2.8l-.6 19h-1.6z"/></svg>';

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.DelveArt = A;
})(typeof window !== 'undefined' ? window : globalThis);

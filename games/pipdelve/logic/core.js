// Pip Delve rules. Pure logic (no DOM), loaded by the page, tests/logic-pipdelve.test.js and tools/pipdelve-sim.js.
// The rules are those of Scoundrel by Zach Gage and Kurt Bieg (credited on the credits page); every name and word is ours.
// A card is a number: suit * 16 + value. Suits match the shared card symbols #su0-#su3: 0 spade, 1 heart, 2 diamond,
// 3 club. Spades and clubs are monsters (2-14), diamonds weapons (2-10), hearts potions (2-10). 44 cards.
// A game is its deal code and its moves. Moves: 'r' (run past the room) or 'p<i>' (pick room slot i; a monster adds
// 'w' for the weapon or 'b' for bare hands). The state is a plain object; apply() changes it in place.
(function (root) {
  'use strict';
  var D = {};
  var MAX_SEED = 100000;
  var RANKS = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

  D.suit = function (c) { return c >> 4; };
  D.val = function (c) { return c & 15; };
  D.kind = function (c) { var s = c >> 4; return s === 2 ? 'weapon' : s === 1 ? 'potion' : 'monster'; };
  D.red = function (c) { var s = c >> 4; return s === 1 || s === 2; };
  D.rank = function (c) { var v = c & 15; return RANKS[v] || String(v); };
  D.name = function (c) {
    var k = D.kind(c), v = c & 15;
    if (k === 'weapon') return 'Weapon ' + v;
    if (k === 'potion') return 'Potion ' + v;
    return 'Monster ' + (RANKS[v] ? RANKS[v] + ' (' + v + ')' : v);
  };

  // The 44 cards, in a fixed order.
  D.deck = function () {
    var d = [], v;
    for (v = 2; v <= 14; v++) { d.push(v); d.push(3 * 16 + v); }          // spades and clubs, 2-A
    for (v = 2; v <= 10; v++) { d.push(2 * 16 + v); d.push(16 + v); }     // diamonds and hearts, 2-10
    return d;
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  D.mulberry32 = mulberry32;
  D.shuffled = function (seed) {
    var rng = mulberry32((seed * 2654435761 + 41) >>> 0), d = D.deck();
    for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  };

  // ---- codes: D-01234 ----
  function formatCode(seed) { var s = String(seed); while (s.length < 5) s = '0' + s; return 'D-' + s; }
  D.parseCode = function (text) {
    var m = /^\s*(?:D\s*[-\s#]?|#)?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: formatCode(seed) };
  };
  D.randomCode = function (rnd) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED)); };
  D.dateKey = function (date) {
    var d = date || new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  };
  // Same for everyone on that local date, no network (FNV hash). n: the step; logic/solve.js D.dailyCode steps n
  // until the deal can be won (n = 0 is the daily code from before v1.276.0).
  D.dailyHash = function (date, n) {
    var s = D.dateKey(date) + 'DELVE' + (n ? n : ''), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(h % MAX_SEED);
  };

  // ---- modes ----
  // Normal is the real rules. Easy: 28 health, and the monster Kings and Aces stay out (40 cards). tools/pipdelve-sim.js
  // picked it (v1.272.0): the casual bot wins about half of Easy deals, about 1 in 250 on Normal (see the game README).
  D.MODES = { normal: { hp: 20 }, easy: { hp: 28, drop: 13 } };

  // ---- a new game ----
  D.newGame = function (code, mode) {
    var c = D.parseCode(code);
    if (!c) return null;
    var m = D.MODES[mode] ? mode : 'normal', hp = D.MODES[m].hp;
    var s = {
      code: c.code, mode: m, max: hp, hp: hp, 
      deck: D.shuffled(c.seed).filter(function (x) { return !(D.MODES[m].drop && D.kind(x) === 'monster' && D.val(x) >= D.MODES[m].drop); }),
      room: [], kept: -1,
      picks: 0, potion: false, ran: false,
      weapon: -1, slain: [], gone: 0,
      last: -1, moves: [], over: false, won: false, rooms: 0
    };
    deal(s);
    return s;
  };
  function deal(s) {
    var room = s.room.filter(function (c) { return c >= 0; });
    s.kept = room.length ? 0 : -1;
    while (room.length < 4 && s.deck.length) room.push(s.deck.shift());
    s.room = room;
    s.picks = 0;
    s.potion = false;
    s.rooms++;
  }

  // ---- what can be done ----
  D.left = function (s) { return s.room.filter(function (c) { return c >= 0; }).length; };
  // Why you cannot run past this room, or '' when you can.
  D.runWhy = function (s) {
    if (s.over) return 'over';
    if (s.ran) return 'twice';
    if (s.picks > 0) return 'started';
    if (!s.deck.length) return 'last';
    return '';
  };
  D.canRun = function (s) { return D.runWhy(s) === ''; };
  // The weapon can fight monster c: a fresh weapon fights any; after a kill, only lower than the last one slain.
  D.limit = function (s) { return s.weapon < 0 ? 0 : s.slain.length ? D.val(s.slain[s.slain.length - 1]) : 15; };
  D.canWeapon = function (s, c) { return s.weapon >= 0 && D.kind(c) === 'monster' && D.val(c) < D.limit(s); };
  D.damage = function (s, c, how) {
    var v = D.val(c);
    return how === 'w' ? Math.max(0, v - D.val(s.weapon)) : v;
  };
  // A potion picked now heals this much (0 when it is the second of the room, or health is full).
  D.heal = function (s, c) { return s.potion ? 0 : Math.min(s.max, s.hp + D.val(c)) - s.hp; };

  // Check a move; returns '' when it is legal, or why not.
  D.check = function (s, mv) {
    if (s.over) return 'over';
    if (mv === 'r') return D.runWhy(s);
    var m = /^p([0-3])([wb]?)$/.exec(mv || '');
    if (!m) return 'bad';
    var c = s.room[+m[1]];
    if (c == null || c < 0) return 'empty';
    var k = D.kind(c);
    if (k === 'monster') {
      if (!m[2]) return 'how';
      if (m[2] === 'w' && !D.canWeapon(s, c)) return 'weapon';
    } else if (m[2]) return 'bad';
    return '';
  };

  // Apply a legal move. Returns what happened, for the screen and the effects:
  // { kind, card, dmg, heal, wasted, old (weapon dropped), slainBy, next (a new room was dealt), end }
  D.apply = function (s, mv) {
    var why = D.check(s, mv);
    if (why) return { error: why };
    s.moves.push(mv);
    if (mv === 'r') {
      var back = s.room.slice();
      s.room = [];
      s.deck = s.deck.concat(back);
      deal(s);
      s.ran = true;
      return { kind: 'run', cards: back, next: true };
    }
    var i = +mv[1], how = mv[2] || '', c = s.room[i], k = D.kind(c), r = { kind: k, card: c, slot: i };
    s.room[i] = -1;
    if (s.kept === i) s.kept = -1;
    s.picks++;
    s.last = c;
    if (k === 'weapon') {
      if (s.weapon >= 0) { r.old = s.weapon; r.oldSlain = s.slain.slice(); s.gone += 1 + s.slain.length; }
      s.weapon = c; s.slain = [];
    } else if (k === 'potion') {
      r.heal = D.heal(s, c);
      r.wasted = s.potion;
      s.potion = true;
      s.hp += r.heal;
      s.gone++;
    } else {
      r.how = how;
      r.dmg = D.damage(s, c, how);
      s.hp -= r.dmg;
      if (how === 'w') s.slain.push(c); else s.gone++;
    }
    if (s.hp <= 0) { s.over = true; s.won = false; r.end = 'lost'; return r; }
    var n = D.left(s);
    if (n === 0 && !s.deck.length) { s.over = true; s.won = true; r.end = 'won'; return r; }
    if ((n <= 1 && s.deck.length) || n === 0) { deal(s); s.ran = false; r.next = true; }
    return r;
  };

  // Every monster not yet slain: the room's and the deck's.
  D.monstersLeft = function (s) {
    return s.room.concat(s.deck).filter(function (c) { return c >= 0 && D.kind(c) === 'monster'; });
  };
  // Win: health left, plus the last potion's value when health is full and the last card was a potion.
  // Loss: health (0 or less) minus every monster not yet slain.
  D.score = function (s) {
    if (s.won) return s.hp + (s.hp === s.max && s.last >= 0 && D.kind(s.last) === 'potion' ? D.val(s.last) : 0);
    return Math.min(s.hp, 0) - D.monstersLeft(s).reduce(function (a, c) { return a + D.val(c); }, 0);
  };
  D.bonus = function (s) { return s.won && s.hp === s.max && s.last >= 0 && D.kind(s.last) === 'potion' ? D.val(s.last) : 0; };

  // Every legal move now (monsters both ways when the weapon can fight).
  D.moves = function (s) {
    var out = [];
    if (s.over) return out;
    if (D.canRun(s)) out.push('r');
    s.room.forEach(function (c, i) {
      if (c < 0) return;
      if (D.kind(c) !== 'monster') out.push('p' + i);
      else { if (D.canWeapon(s, c)) out.push('p' + i + 'w'); out.push('p' + i + 'b'); }
    });
    return out;
  };

  // Rebuild a game from its code, mode and moves. Stops at the first bad move.
  D.replay = function (code, mode, moves) {
    var s = D.newGame(code, mode);
    if (!s) return null;
    (moves || []).every(function (m) { return !D.apply(s, m).error; });
    return s;
  };
  D.clone = function (s) {
    return {
      code: s.code, mode: s.mode, max: s.max, hp: s.hp, deck: s.deck.slice(), room: s.room.slice(), kept: s.kept,
      picks: s.picks, potion: s.potion, ran: s.ran, weapon: s.weapon, slain: s.slain.slice(), gone: s.gone,
      last: s.last, moves: s.moves.slice(), over: s.over, won: s.won, rooms: s.rooms
    };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.Delve = D;
})(typeof window !== 'undefined' ? window : globalThis);

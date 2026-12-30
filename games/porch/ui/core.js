// Pip Porch screens, part 1: the shared state (window.PorchUI), saves, views and small helpers.
// Saves: og.porch.v1 (settings and the open talk) and og.porch.journal.v1 (journal notes: never sent anywhere,
// no share button, cleared by Delete all notes). Rules are in porch.js; this file only reads and writes them.
(function (root) {
  'use strict';
  var P = root.Porch, doc = root.document;
  var KEY = 'og.porch.v1', JKEY = 'og.porch.journal.v1';
  var ui = root.PorchUI = { P: P, KEY: KEY, JKEY: JKEY, S: null, J: null, set: null, view: '' };
  ui.SEAT = ['#c0563a', '#24548a', '#2f6b4a', '#8a3b5c', '#a86b00', '#5a4fa0', '#2a7a80', '#7a5a3a'];
  ui.$ = function (id) { return doc.getElementById(id); };
  ui.esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  ui.today = function () { return root.Stats ? root.Stats.dayKey() : new Date().toISOString().slice(0, 10); };

  // style: '' until the players pick one (then Group for 3+, Pairs for 2). off: the categories turned off (opt-in ones start off); seen: the opt-in ones this save knows.
  function defaults() { return { mode: 'pass', style: '', deck: 'family', soft: true, order: true, timer: false, off: P.OFF_AT_FIRST.slice(), seen: P.OFF_AT_FIRST.slice(), names: ['Player 1', 'Player 2'], lamp: 0, back: 'plain' }; }
  function cleanSet(o) {
    var d = defaults();
    if (!o || typeof o !== 'object') return d;
    if (o.mode === 'pass' || o.mode === 'face' || o.mode === 'solo') d.mode = o.mode;
    if (o.style === 'group' || o.style === 'pairs') d.style = o.style;
    if (o.deck === 'adults') d.deck = 'adults';
    var f = P.firstOff(o.off, o.seen);   // opt-in categories (Faith) start off; a player's own pick is kept
    d.off = f.off; d.seen = f.seen;
    if (o.soft === false) d.soft = false;
    if (o.order === false) d.order = false;
    if (o.timer === true) d.timer = true;
    if (Array.isArray(o.names)) {
      var n = o.names.filter(function (x) { return typeof x === 'string' && x.trim(); }).map(function (x) { return x.trim().slice(0, P.NAME_LEN); }).slice(0, P.MAX_NAMES);
      if (n.length) d.names = n;
    }
    d.lamp = o.lamp ? 1 : 0;
    d.back = o.back === 'lamp' && d.lamp ? 'lamp' : 'plain';
    return d;
  }
  function read(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  ui.load = function () {
    var o = read(KEY) || {};
    ui.set = cleanSet(o.set);
    ui.S = o.talk ? P.clean(o.talk) : null;
    if (ui.S && ui.S.done) ui.S = null;
    ui.J = P.cleanJournal(read(JKEY));
  };
  // The play style this setup gets: the one picked, or Group for 3+ names and Pairs for 2.
  ui.style = function () { return ui.set.style || P.autoStyle(ui.set.names.length); };
  ui.save = function () { write(KEY, { v: 1, set: ui.set, talk: ui.S }); };
  ui.saveJ = function () { return write(JKEY, ui.J); };

  // The Porch Lamp back: opened by the stamp (here, or already in the Passport).
  ui.lampOpen = function () {
    if (ui.set.lamp) return true;
    var L = root.OGLink;
    try { if (L && L.read(root.localStorage).stamps.porch) { ui.set.lamp = 1; ui.save(); return true; } } catch (e) { /* no Passport */ }
    return false;
  };
  ui.backArt = function () { var A = root.PorchArt.icon; return ui.set.back === 'lamp' && ui.lampOpen() ? A.cardback : A.cardplain; };

  // One finished talk or journal day for Stats (and so the Passport: js/link.js gives Pip Porch a stamp only).
  ui.record = function (level, extra, days) {
    if (!root.Stats) return null;
    var r = { result: 'end', level: level, extra: extra };
    if (days) r.days = days;
    try { return root.Stats.record('porch', r); } catch (e) { return null; }
  };

  var VIEWS = ['setup', 'talk', 'level', 'end', 'journal', 'how'];
  ui.show = function (v) {
    ui.view = v;
    VIEWS.forEach(function (x) { ui.$('v-' + x).hidden = x !== v; });
    ui.$('title').textContent = v === 'journal' ? 'Journal' : v === 'how' ? 'How to play' : 'Pip Porch';
    ui.$('b-how').hidden = v === 'how';
    var B = root.OGBack;
    if (B) { if (v !== 'setup') B.set(function () { ui.back(); }); else B.clear(); }
    root.scrollTo(0, 0);
  };
  // One level back from a deep screen: How to play goes to where it came from, a journal day's end to the journal,
  // the rest to setup (a talk is saved first, as on Exit; setup's Go on opens it again).
  ui.back = function () {
    if (ui.view === 'how' && ui.howFrom && ui.howFrom !== 'how') { var f = ui.howFrom; ui.howFrom = ''; ui.go(f); return; }
    if (ui.view === 'end' && ui.endKind === 'journal') { ui.go('journal'); return; }
    ui.$('pass').classList.remove('show'); ui.closeAsk();
    ui.save();
    ui.go('setup');
  };
  ui.go = function (v) { if (ui.render[v]) ui.render[v](); ui.show(v); };
  ui.render = {};

  var tt = 0;
  ui.toast = function (msg) {
    var el = ui.$('toast'); el.textContent = msg;
    clearTimeout(tt); tt = setTimeout(function () { el.textContent = ''; }, 3200);
  };
  ui.ask = function (title, text, yes, fn) {
    ui.$('cf-t').textContent = title; ui.$('cf-p').textContent = text; ui.$('cf-yes').textContent = yes;
    ui.$('confirm').classList.add('show'); ui._cf = fn; ui.$('cf-no').focus();
  };
  ui.closeAsk = function () { ui.$('confirm').classList.remove('show'); ui._cf = null; };
})(typeof window !== 'undefined' ? window : globalThis);

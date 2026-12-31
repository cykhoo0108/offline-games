// RPG UI: fight effects. Takes a round's events and plays them one at a time: a log line, a number that pops over
// the target, a flash on a hit, a "miss" puff, a combo banner, a shake for a boss's big move. Effects only: it reads
// no rules. Reduced motion or Effects off: no motion, the log shows the round at once.
(function (root) {
  'use strict';
  var ui = root.RPGUI, doc = root.document;
  ui.fx = {};
  function nm(id) { return ui.name(id); }
  function foeName(b, uid) { var f = root.RPG.foeByUid(b, uid); return f ? ui.D.foes[f.id].name : 'foe'; }
  // One line of words for an event (or '' for none).
  ui.fx.text = function (e, b) {
    var D = ui.D;
    switch (e.t) {
      case 'hit': return e.miss ? nm(e.hero) + (e.tech ? ' (' + nm(e.tech) + ')' : '') + ' misses ' + foeName(b, e.foe) + '.' : nm(e.hero) + (e.tech ? ' ' + nm(e.tech) : ' hits') + ' ' + foeName(b, e.foe) + ': ' + e.dmg + (e.crit ? ' CRIT!' : '') + '.';
      case 'tech': return nm(e.hero) + ' casts ' + nm(e.tech) + ' on ' + foeName(b, e.foe) + ': ' + e.dmg + '.';
      case 'combo': return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + '! ' + e.dmg + ' on ' + foeName(b, e.foe) + '.';
      case 'heal': return nm(e.hero) + ' heals ' + nm(e.target) + ' +' + e.n + ' HP.';
      case 'en': return nm(e.target) + ' gets +' + e.n + ' EN.';
      case 'cure': return nm(e.hero) + ' is free of ' + D.status[e.status].name + '.';
      case 'buff': return nm(e.hero) + ' Wards ' + nm(e.target) + '.';
      case 'guard': return nm(e.hero) + ' guards.';
      case 'skip': return e.hero ? nm(e.hero) + (e.why === 'daze' ? ' is Dazed and skips.' : ' cannot do that.') : foeName(b, e.foe) + (e.why === 'frozen' ? ' is frozen solid.' : e.why === 'wait' ? ' uses ' + e.move + '.' : ' is Dazed.');
      case 'fhit': return e.boss ? e.move + ' hits ' + nm(e.hero) + ': ' + e.dmg + '!' : foeName(b, e.foe) + ' ' + e.move + (e.miss ? ': ' + nm(e.hero) + ' dodges.' : ' on ' + nm(e.hero) + ': ' + e.dmg + (e.crit ? ' CRIT!' : '') + '.');
      case 'status': return (e.hero ? nm(e.hero) : foeName(b, e.foe)) + ' is ' + D.status[e.status].name + '!';
      case 'burn': return nm(e.hero) + ' burns: ' + e.dmg + '.';
      case 'thaw': return foeName(b, e.foe) + ' thaws out.';
      case 'ko': return foeName(b, e.foe) + ' falls.';
      case 'break': return foeName(b, e.foe) + ' breaks off!';
      case 'down': return nm(e.hero) + ' is down!';
      case 'big': return e.name + '!';
      case 'spawn': return 'A ' + D.foes[e.id].name + ' puffs out!';
      case 'run': return 'The crew runs off.';
      case 'win': return 'Victory!';
      case 'lose': return 'The crew is down...';
    }
    return '';
  };
  function target(e) {
    var s = e.foe != null && (e.t === 'hit' || e.t === 'tech' || e.t === 'combo' || e.t === 'ko' || e.t === 'break' || e.t === 'status' || e.t === 'thaw') ? '[data-foe="' + e.foe + '"]' :
      e.hero && (e.t === 'fhit' || e.t === 'burn' || e.t === 'down') ? '[data-hero="' + e.hero + '"]' : e.target ? '[data-hero="' + e.target + '"]' : null;
    return s ? doc.querySelector('#fg-stage ' + s) : null;
  }
  function pop(e) {
    var t = target(e), layer = ui.$('fg-fx'), stage = ui.$('fg-stage');
    if (!t || !layer) return;
    var r = t.getBoundingClientRect(), R = stage.getBoundingClientRect(), p = doc.createElement('span');
    var txt = e.miss ? 'miss' : e.t === 'heal' ? '+' + e.n : e.dmg != null ? String(e.dmg) : e.t === 'break' ? 'BREAK' : '';
    if (!txt) return;
    p.className = 'fx-pop' + (e.crit ? ' crit' : '') + (e.t === 'heal' ? ' heal' : '') + (e.miss ? ' miss' : '') + (e.t === 'fhit' ? ' ouch' : '');
    p.textContent = txt;
    p.style.left = (r.left - R.left + r.width / 2) + 'px';
    p.style.top = (r.top - R.top + r.height * 0.35) + 'px';
    layer.appendChild(p);
    if (!e.miss) { t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }
    setTimeout(function () { p.remove(); }, 900);
  }
  function banner(text) {
    var layer = ui.$('fg-fx'); if (!layer) return;
    var d = doc.createElement('div'); d.className = 'fx-ban'; d.textContent = text; layer.appendChild(d);
    setTimeout(function () { d.remove(); }, 1100);
  }
  ui.fx.play = function (ev, b) {
    var log = ui.$('fg-log'), lines = ev.map(function (e) { return ui.fx.text(e, b); }).filter(Boolean);
    if (ui.calm()) { if (log) log.textContent = lines.join(' '); return Promise.resolve(); }
    var i = 0;
    return new Promise(function (done) {
      (function step() {
        if (i >= ev.length) return setTimeout(done, 250);
        var e = ev[i++], t = ui.fx.text(e, b);
        if (!t) return step();
        if (log) log.textContent = t;
        if (e.t === 'combo') banner(ui.D.combos[e.id].name + '!');
        if (e.t === 'big') { banner(e.name + '!'); var st = ui.$('fg-stage'); if (st) { st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); } }
        pop(e);
        setTimeout(step, e.t === 'combo' || e.t === 'big' ? 900 : 480);
      })();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

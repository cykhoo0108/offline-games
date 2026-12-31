// RPG engine part 11: words and looks for the fight screen, as pure functions the ui and tests share.
// The battle log line for each fight event, foe labels (two of a kind get A / B), the HP colour band,
// which animation an action gets, and the Gear page's card for a tech or skill. Names come from the data only.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  function nm(D, id) { var x = D.heroes[id] || (D.people && D.people[id]) || D.techs[id] || D.items[id] || D.gear[id] || D.foes[id]; return x ? x.name : String(id); }
  // A foe's name for the log and its bar: "Sand Crab", or "Sand Crab A" / "Sand Crab B" when the fight has two.
  RPG.foeLabel = function (D, b, uid) {
    var f = RPG.foeByUid(b, uid);
    if (!f) return 'foe';
    var same = b.foes.filter(function (o) { return o.id === f.id; });
    return D.foes[f.id].name + (same.length > 1 ? ' ' + 'ABCDEFGH'.charAt(same.indexOf(f)) : '');
  };
  function dmg(n, crit) { return n + ' damage' + (crit ? ' (crit!)' : '') + '.'; }
  // One log line for a fight event, or '' (events with no words, like an EN spend).
  RPG.logLine = function (D, b, e) {
    var H = function (id) { return nm(D, id); }, F = function (uid) { return RPG.foeLabel(D, b, uid); };
    switch (e.t) {
      case 'hit':
        if (e.miss) return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' swings at ') + F(e.foe) + ': miss.';
        return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' hits ') + F(e.foe) + ': ' + dmg(e.dmg, e.crit);
      case 'tech': return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + F(e.foe) + ': ' + dmg(e.dmg);
      case 'combo': return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + ' on ' + F(e.foe) + ': ' + dmg(e.dmg);
      case 'heal': return H(e.hero) + ' uses ' + H(e.tech || e.item) + ' on ' + H(e.target) + ': +' + e.n + ' HP.';
      case 'en': return H(e.target) + ' gets +' + e.n + ' EN.';
      case 'cure': return H(e.hero) + ' is free of ' + D.status[e.status].name + '.';
      case 'buff': return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + H(e.target) + (e.buff === 'cover' ? ': ' + H(e.hero) + ' takes the hits.' : ': half damage this round.');
      case 'cover': return H(e.hero) + ' steps in front of ' + H(e.ally) + '!';
      case 'guard': return H(e.hero) + ' guards.';
      case 'skip':
        if (e.hero) return H(e.hero) + (e.why === 'daze' ? ' is Dazed and skips.' : e.why === 'en' ? ' is out of EN.' : e.why === 'self' ? ' can only cover a friend.' : ' cannot do that.');
        return F(e.foe) + (e.why === 'frozen' ? ' is frozen solid.' : e.why === 'wait' ? ' uses ' + e.move + '.' : ' is Dazed and skips.');
      case 'fhit':
        if (e.boss) return e.move + ' hits ' + H(e.hero) + ': ' + dmg(e.dmg);
        return F(e.foe) + ' uses ' + e.move + ' on ' + H(e.hero) + ': ' + (e.miss ? H(e.hero) + ' dodges.' : dmg(e.dmg, e.crit));
      case 'status': return (e.hero ? H(e.hero) : F(e.foe)) + ' is ' + D.status[e.status].name + '!';
      case 'burn': return H(e.hero) + ' burns: ' + dmg(e.dmg);
      case 'thaw': return F(e.foe) + ' thaws out.';
      case 'ko': return F(e.foe) + ' is beaten.';
      case 'break': return F(e.foe) + ' breaks off!';
      case 'ground': return e.text || F(e.foe) + ' is grounded!';
      case 'down': return H(e.hero) + ' is down!';
      case 'big': return e.name + '!';
      case 'spawn': return 'A ' + D.foes[e.id].name + ' puffs out!';
      case 'run': return 'The crew runs off.';
      case 'win': return 'Victory!';
      case 'lose': return 'The crew is down...';
    }
    return '';
  };
  // HP colour band by % left: 'g' over 50, 'y' over 25, 'o' over 10, else 'r' (0 HP is 'r').
  RPG.hpBand = function (hp, max) {
    var p = max ? hp * 100 / max : 0;
    return p > 50 ? 'g' : p > 25 ? 'y' : p > 10 ? 'o' : 'r';
  };
  // Which animation an event gets: slash (Hits, foe moves), shot (multi-hit skills), bonk (one-hit skills),
  // burst (techs that hurt), heal, shield, combo, or '' (none). A tech or foe move may set its own `look`.
  RPG.LOOKS = ['slash', 'bite', 'shot', 'bonk', 'beam', 'burst', 'heal', 'shield', 'combo'];
  RPG.actLook = function (D, e) {
    var T = e.tech && D.techs[e.tech];
    if (e.t === 'combo') return 'combo';
    if (e.t === 'big') return 'beam';
    if (e.t === 'fhit') return e.boss ? '' : e.look || 'slash';
    if (e.t === 'heal') return 'heal';
    if (e.t === 'buff') return 'shield';
    if (e.t === 'tech') return (T && T.look) || 'burst';
    if (e.t === 'hit') return T ? T.look || ((T.hits || 1) > 1 ? 'shot' : 'bonk') : 'slash';
    return '';
  };
  // The Gear page card for a tech or skill: { name, kind, text, rows: [[label, value]] }.
  RPG.techInfo = function (D, st, hero, id) {
    var T = D.techs[id], rows = [], H = st && st.heroes[hero];
    if (!T) return null;
    rows.push(['Cost', T.cost ? T.cost + ' EN' : T.uses ? T.uses + ' uses a rest' + (H ? ' (' + (H.uses[id] || 0) + ' left)' : '') : 'free']);
    rows.push(['Target', T.target === 'hero' ? 'one hero' : T.target === 'foes' ? 'every foe' : 'one foe']);
    if (T.power) rows.push(['Power', String(T.power)]);
    if (T.hits) rows.push(['Hits', T.hits + (T.mult && T.mult !== 1 ? ' x ' + Math.round(T.mult * 100) + '% of a Hit' : ' Hit')]);
    if (T.heal) rows.push(['Heals', RPG.healAmount(T.heal, H ? H.lv : 1) + ' HP']);
    if (T.buff === 'cover') rows.push(['Effect', 'takes the hits meant for one ally, ' + (T.rounds || 1) + ' round' + ((T.rounds || 1) > 1 ? 's' : '')]);
    if (T.buff === 'half') rows.push(['Effect', 'half damage for ' + (T.rounds || 1) + ' round' + ((T.rounds || 1) > 1 ? 's' : '')]);
    if (T.cure) rows.push(['Cures', 'Daze and Burn']);
    if (T.el) rows.push(['Element', T.el.charAt(0).toUpperCase() + T.el.slice(1)]);
    if (T.status) rows.push(['May cause', D.status[T.status].name + ' (' + T.base + '% base)']);
    rows.push(['Can miss', T.kind === 'tech' || T.sure ? 'never misses' : T.hit ? 'yes: ' + T.hit + '% to hit, always' : 'yes, each hit']);
    var parts = RPG.keys(D.combos).filter(function (c) { return D.combos[c].parts.indexOf(id) >= 0; });
    parts.forEach(function (c) {
      var known = st && st.book[c];
      rows.push(['Combo', known ? D.combos[c].name + ' (' + D.combos[c].parts.map(function (p) { return nm(D, p); }).join(' + ') + ')' : 'part of a combo you have not found']);
    });
    return { name: T.name, kind: T.kind === 'skill' ? 'Skill' : 'Tech', text: T.info || T.text || '', rows: rows };
  };
  // The cards for the two moves every hero has.
  RPG.BASIC = {
    hit: { name: 'Hit', kind: 'Move', text: 'A plain attack with your weapon.', rows: [['Cost', 'free'], ['Target', 'one foe'], ['Can miss', 'yes; can crit (AIM helps)'], ['Frozen foe', 'double damage, no DEF']] },
    guard: { name: 'Guard', kind: 'Move', text: 'Brace for this round.', rows: [['Cost', 'free'], ['Effect', 'half damage this round'], ['Note', 'some big boss moves go through']] }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);

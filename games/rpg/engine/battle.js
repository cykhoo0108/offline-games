// RPG engine part 5: a fight. Start, the order strip (with fast-foe pins), one round of actions, statuses,
// boss parts (core part, big move with a countdown that a set part makes, helpers spawned under an HP%),
// win / lose / run, and the fixed rewards. The fight object is plain JSON so it saves mid-fight.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  var clamp = RPG.clamp;

  function foeOf(D, id, uid) {
    var F = D.foes[id];
    return { uid: uid, id: id, hp: F.hp, max: F.hp, st: {}, down: false };
  }
  // opts: { boss: id } for a boss fight. Hero HP and EN live in the save; per-fight state lives here.
  RPG.startFight = function (D, st, groupId, opts) {
    opts = opts || {};
    st.fightNo = (st.fightNo || 0) + 1;
    var G = D.groups[groupId], b = { group: groupId, boss: G.boss || null, round: 1, no: st.fightNo, uid: 0, foes: [], hs: {}, over: null, log: [], last: null };
    G.foes.forEach(function (f) { b.foes.push(foeOf(D, f, ++b.uid)); });
    st.party.forEach(function (h) { b.hs[h] = {}; });
    b.canRun = !b.boss && !opts.noRun;
    return b;
  };
  RPG.liveFoes = function (b) { return b.foes.filter(function (f) { return !f.down; }); };
  RPG.liveHeroes = function (st) { return st.party.filter(function (h) { return !st.heroes[h].down; }); };
  RPG.foeByUid = function (b, uid) { for (var i = 0; i < b.foes.length; i++) if (b.foes[i].uid === uid) return b.foes[i]; return null; };
  // Can a hero act this round (combo check)? Down or Dazed heroes cannot.
  RPG.canAct = function (st, b, h) { return !st.heroes[h].down && !(b.hs[h] && b.hs[h].daze > 0); };
  // Foe stats (with Rust etc. later): from data.
  function fs(D, f) { var F = D.foes[f.id]; return { atk: F.atk, def: F.def, aim: F.aim, dodge: F.dodge, will: F.will || 0 }; }

  // The strip for a round: the heroes in the order picked, with each fast foe's pin after its set slot.
  // orders: [{ hero, act }] in strip order.
  RPG.fightStrip = function (D, b, orders) {
    var strip = orders.map(function (o) { return { hero: o.hero, act: o.act }; });
    var pins = RPG.liveFoes(b).filter(function (f) { return D.foes[f.id].fast && !(f.st.frozen > 0); });
    pins.slice().reverse().forEach(function (f) { strip.splice(Math.min(D.foes[f.id].fast, strip.length), 0, { pin: f.uid }); });
    return strip;
  };
  // Rounds until the boss's big move (shown as a badge when it is <= warn), or null.
  RPG.bigCountdown = function (D, b) {
    var B = b.boss && D.bosses[b.boss];
    if (!B || !B.big || b.over) return null;
    // needs: a part id or a list; the move stops once any listed part is broken
    if ([].concat(B.big.needs || []).some(function (n) { return b.foes.some(function (f) { return f.id === n && f.down; }); })) return null;
    var at = B.big.at, r = b.round;
    while (r > at) at += B.big.every || 1e9;
    var left = at - r;
    return left <= B.big.warn ? left : null;
  };

  // The picked foe, or the first one still up when it fell.
  function alive(b, uid) { var f = RPG.foeByUid(b, uid); return f && !f.down ? f : RPG.liveFoes(b)[0] || null; }
  function heroTarget(st, h) { return st.heroes[h] && !st.heroes[h].down ? h : RPG.liveHeroes(st)[0]; }

  function hurtFoe(D, st, b, f, dmg, ev, by) {
    if (f.down || dmg <= 0) return;
    f.hp = Math.max(0, f.hp - dmg);
    if (f.hp === 0) {
      f.down = true;
      var F = D.foes[f.id];
      ev.push({ t: F.part ? 'break' : 'ko', foe: f.uid, by: by });
      if (F.core) b.foes.forEach(function (o) { if (!o.down) { o.down = true; o.hp = 0; ev.push({ t: 'ko', foe: o.uid, by: by }); } });
    }
    ground(D, b, f, ev);
  }
  // A boss `ground: { part, below (%), parts: [ids], text }`: once that part is at or under `below`% HP, the listed
  // parts drop off at once (broken), e.g. the Dust Queen is grounded at 30% and her Wings fall.
  function ground(D, b, f, ev) {
    var G = b.boss && D.bosses[b.boss] && D.bosses[b.boss].ground;
    if (!G || b.grounded || f.down || f.id !== G.part || f.hp * 100 > f.max * G.below) return;
    b.grounded = true;
    ev.push({ t: 'ground', foe: f.uid, text: G.text || '' });
    b.foes.forEach(function (o) { if (!o.down && G.parts.indexOf(o.id) >= 0) { o.down = true; o.hp = 0; ev.push({ t: 'break', foe: o.uid }); } });
  }
  function hurtHero(D, st, b, h, dmg, ev, pierce) {
    var H = st.heroes[h], s = b.hs[h];
    if (H.down) return 0;
    if (s.half > 0) dmg = Math.ceil(dmg / 2);
    if (s.guard && !pierce) dmg = Math.ceil(dmg / 2);
    H.hp = Math.max(0, H.hp - dmg);
    if (H.hp === 0) { H.down = true; s.daze = 0; ev.push({ t: 'down', hero: h }); }
    return dmg;
  }
  function tryStatus(D, r, st, b, h, S, ev, src) {
    var hs = b.hs[h], sd = D.status[S.status];
    if (!sd || st.heroes[h].down) return;
    var will = RPG.heroStats(D, st, h).will;
    if (r() * 100 < RPG.landPct(S.base, will)) { hs[S.status] = sd.rounds; ev.push({ t: 'status', hero: h, status: S.status, from: src }); }
  }

  // A hero's one action. Returns nothing; pushes events.
  function heroAct(D, st, b, r, h, act, ev) {
    var H = st.heroes[h], hs = b.hs[h], me = RPG.heroStats(D, st, h);
    if (H.down) return;
    if (hs.daze > 0) { hs.daze--; ev.push({ t: 'skip', hero: h, why: 'daze' }); return; }
    var T = act.tech && D.techs[act.tech], f, d;
    if (act.type === 'guard') { ev.push({ t: 'guard', hero: h }); return; }
    if (act.type === 'run') { b.over = 'run'; ev.push({ t: 'run', hero: h }); return; }
    if (act.type === 'item') {
      var I = D.items[act.item], tg = act.target && st.heroes[act.target] ? act.target : h;
      if (!I || !(st.items[act.item] > 0)) { ev.push({ t: 'skip', hero: h, why: 'none' }); return; }
      st.items[act.item]--;
      var tH = st.heroes[tg];
      if (tH.down && !I.revive) { ev.push({ t: 'skip', hero: h, why: 'down' }); st.items[act.item]++; return; }
      if (I.revive && tH.down) { tH.down = false; tH.hp = 1; }
      if (I.heal) { var mx = RPG.heroStats(D, st, tg).hp, before = tH.hp; tH.hp = Math.min(mx, tH.hp + I.heal); ev.push({ t: 'heal', hero: h, target: tg, n: tH.hp - before, item: act.item, hp: tH.hp }); }
      if (I.en) { var me2 = RPG.heroStats(D, st, tg).en, e0 = tH.en; tH.en = Math.min(me2, tH.en + I.en); ev.push({ t: 'en', hero: h, target: tg, n: tH.en - e0, item: act.item, en: tH.en }); }
      if (I.cure) { var t2 = b.hs[tg]; ['daze', 'burn'].forEach(function (k) { if (t2[k]) { t2[k] = 0; ev.push({ t: 'cure', hero: tg, status: k }); } }); }
      return;
    }
    if ((act.type === 'tech' || act.type === 'skill') && T) {
      if (T.cost && H.en < T.cost) { ev.push({ t: 'skip', hero: h, why: 'en' }); return; }
      if (T.uses && !(H.uses[act.tech] > 0)) { ev.push({ t: 'skip', hero: h, why: 'uses' }); return; }
      if (T.cost) { H.en -= T.cost; ev.push({ t: 'spend', hero: h, en: H.en }); }
      if (T.uses) H.uses[act.tech]--;
      if (T.heal || T.cure) {
        var th = heroTarget(st, act.target || h);
        if (T.heal) { var hm = RPG.heroStats(D, st, th).hp, h0 = st.heroes[th].hp; st.heroes[th].hp = Math.min(hm, h0 + RPG.healAmount(T.heal, me.lv)); ev.push({ t: 'heal', hero: h, target: th, n: st.heroes[th].hp - h0, tech: act.tech, hp: st.heroes[th].hp }); }
        if (T.cure) ['daze', 'burn'].forEach(function (k) { if (b.hs[th][k]) { b.hs[th][k] = 0; ev.push({ t: 'cure', hero: th, status: k }); } });
        return;
      }
      if (T.buff) {
        var tb = heroTarget(st, act.target || h);
        if (T.buff === 'cover') { if (tb === h) { ev.push({ t: 'skip', hero: h, why: 'self' }); return; } b.hs[tb].coverBy = h; }   // h takes the hits meant for tb
        b.hs[tb][T.buff] = T.rounds || 1; ev.push({ t: 'buff', hero: h, target: tb, buff: T.buff, tech: act.tech }); return;
      }
      f = alive(b, act.target);
      if (!f) return;
      if (act.type === 'tech') {
        d = RPG.techDamage(T.power, me.lv, RPG.elemMult(D.foes[f.id].el, T.el));
        var te = { t: 'tech', hero: h, foe: f.uid, tech: act.tech, dmg: d, el: T.el };
        ev.push(te);
        hurtFoe(D, st, b, f, d, ev, h);
        te.hp = f.hp;
        return;
      }
      // a skill that hits: `hits` plain hits at `mult`, each can miss unless T.sure; target 'foes' hits every foe up
      var all = T.target === 'foes' ? RPG.liveFoes(b).slice() : null;
      for (var k = 0; k < (all ? all.length : T.hits || 1); k++) {
        f = all ? all[k] : alive(b, act.target);
        if (!f) return;
        if (f.down) continue;
        plainHit(D, st, b, r, h, me, f, T.mult || 1, ev, act.tech, T.sure);
        if (T.status && !f.down && r() * 100 < RPG.landPct(T.base, fs(D, f).will)) {
          f.st[T.status] = D.status[T.status].rounds; ev.push({ t: 'status', foe: f.uid, status: T.status, from: h });
        }
      }
      return;
    }
    f = alive(b, act.target);
    if (f) plainHit(D, st, b, r, h, me, f, 1, ev, null);
  }
  function plainHit(D, st, b, r, h, me, f, mult, ev, tech, sure) {
    var F = D.foes[f.id], ft = fs(D, f), res;
    if (f.st.frozen > 0) { mult *= 2; ft.def = 0; }   // frozen: Hits do double and ignore DEF
    else if (F.hard) mult *= F.hard;                // a hard part (a shell): Hits do less until it is frozen
    res = sure ? { hit: true, crit: false, dmg: Math.max(1, Math.round(RPG.hitDamage(me.atk, ft.def, false) * mult)) } : RPG.rollHit(r, me, ft, mult, tech && D.techs[tech] && D.techs[tech].hit);
    if (F.hitMult != null && res.hit) res.dmg = Math.max(1, Math.round(res.dmg * F.hitMult));
    var he = { t: 'hit', hero: h, foe: f.uid, dmg: res.dmg, crit: res.crit, miss: !res.hit, tech: tech };
    ev.push(he);
    if (res.hit) hurtFoe(D, st, b, f, res.dmg, ev, h);
    he.hp = f.hp;
  }
  function comboAct(D, st, b, r, run, C, cid, ev) {
    var lead = run[0], T0 = null, tgt = null, power = 0, lv = 1, el = null;
    run.forEach(function (s) {
      var T = D.techs[s.act.tech], H = st.heroes[s.hero];
      if (T.cost) { H.en -= T.cost; ev.push({ t: 'spend', hero: s.hero, en: H.en }); }
      if (T.uses) H.uses[s.act.tech]--;
      if (T.power) { power += T.power; lv = Math.max(lv, st.heroes[s.hero].lv); el = el || T.el; if (s.act.target != null && tgt == null) tgt = s.act.target; }
      T0 = T0 || T;
    });
    if (tgt == null) tgt = lead.act.target;
    var f = alive(b, tgt), first = !st.book[cid];
    st.book[cid] = true;
    if (!f) return;
    var d = Math.round(RPG.techDamage(power, lv, RPG.elemMult(D.foes[f.id].el, el)) * (C.mult || 1));
    var ce = { t: 'combo', id: cid, heroes: run.map(function (s) { return s.hero; }), foe: f.uid, dmg: d, first: first };
    ev.push(ce);
    hurtFoe(D, st, b, f, d, ev, lead.hero);
    ce.hp = f.hp;
    // frozen for the rest of this round and the next C.rounds rounds
    if (C.effect === 'freeze' && !f.down) { f.st.frozen = (C.rounds || 2) + 1; ev.push({ t: 'status', foe: f.uid, status: 'frozen', from: lead.hero }); }
  }
  function foeAct(D, st, b, r, f, ev) {
    if (f.down || b.over) return;
    var F = D.foes[f.id];
    if (f.st.frozen > 0) { ev.push({ t: 'skip', foe: f.uid, why: 'frozen' }); return; }
    if (f.st.daze > 0) { f.st.daze--; ev.push({ t: 'skip', foe: f.uid, why: 'daze' }); return; }
    if (!F.moves || !F.moves.length) return;
    var M = F.moves[(b.round - 1) % F.moves.length];
    if (M.wait) { ev.push({ t: 'skip', foe: f.uid, why: 'wait', move: M.name }); return; }
    var live = RPG.liveHeroes(st);
    if (!live.length) return;
    var tg;
    if (M.target === 'all') tg = live;
    else if (M.target === 'lowest') tg = [live.slice().sort(function (a, c) { return st.heroes[a].hp - st.heroes[c].hp; })[0]];
    else if (M.target === 'last') tg = [live[live.length - 1]];
    else tg = [live[0]];
    // Cover: a hit meant for a covered hero goes to the one covering them (when that hero is still up).
    if (M.target !== 'all') tg = tg.map(function (h) {
      var c = b.hs[h].cover > 0 && b.hs[h].coverBy;
      if (c && c !== h && !st.heroes[c].down && st.party.indexOf(c) >= 0) { ev.push({ t: 'cover', hero: c, ally: h }); return c; }
      return h;
    });
    var ft = fs(D, f);
    tg.forEach(function (h) {
      var hs = RPG.heroStats(D, st, h), res = RPG.rollHit(r, ft, hs, M.power || 1);
      if (!res.hit) { ev.push({ t: 'fhit', foe: f.uid, hero: h, move: M.name, look: M.look, miss: true, dmg: 0 }); return; }
      var dealt = hurtHero(D, st, b, h, res.dmg, ev);
      ev.push({ t: 'fhit', foe: f.uid, hero: h, move: M.name, look: M.look, dmg: dealt, crit: res.crit, hp: st.heroes[h].hp });
      if (M.status) tryStatus(D, r, st, b, h, M, ev, f.uid);
    });
  }
  function bossPhase(D, st, b, r, ev) {
    var B = b.boss && D.bosses[b.boss];
    if (!B || b.over) return;
    if (B.big && RPG.bigCountdown(D, b) === 0) {
      ev.push({ t: 'big', name: B.big.name });
      RPG.liveHeroes(st).forEach(function (h) {
        var mx = RPG.heroStats(D, st, h).hp, dealt = hurtHero(D, st, b, h, Math.round(mx * B.big.pct / 100), ev, B.big.pierce);
        ev.push({ t: 'fhit', boss: true, hero: h, move: B.big.name, dmg: dealt, hp: st.heroes[h].hp });
        if (B.big.status) tryStatus(D, r, st, b, h, B.big, ev, 'boss');
      });
    }
    var S = B.spawn;
    if (S) {
      var core = b.foes.filter(function (f) { return f.id === S.part; })[0];
      var helpers = b.foes.filter(function (f) { return f.id === S.foe && !f.down; }).length;
      if (core && !core.down && core.hp * 100 <= core.max * S.below && helpers < S.max) {
        var nf = foeOf(D, S.foe, ++b.uid);
        b.foes.push(nf);
        ev.push({ t: 'spawn', foe: nf.uid, id: S.foe });
      }
    }
  }
  function endRound(D, st, b, ev) {
    st.party.forEach(function (h) {
      var s = b.hs[h], H = st.heroes[h];
      if (s.burn > 0 && !H.down) { var n = Math.max(1, Math.round(RPG.heroStats(D, st, h).hp * D.status.burn.pct / 100)); hurtHero(D, st, b, h, n, ev); ev.push({ t: 'burn', hero: h, dmg: n, hp: H.hp }); s.burn--; }
      if (s.half > 0) s.half--;
      if (s.cover > 0) s.cover--;
      s.guard = false;
    });
    b.foes.forEach(function (f) { if (f.st.frozen > 0) { f.st.frozen--; if (!f.st.frozen && !f.down) ev.push({ t: 'thaw', foe: f.uid }); } });
    if (!b.over) {
      if (!RPG.liveFoes(b).length) b.over = 'win';
      else if (!RPG.liveHeroes(st).length) b.over = 'lose';
    }
    if (b.over) ev.push({ t: b.over });
    else b.round++;
  }

  // Play one round. orders: [{ hero, act: { type: 'hit'|'tech'|'skill'|'item'|'guard'|'run', tech, item, target } }]
  // in strip order. Returns the round's events. A fight that is over does nothing.
  RPG.playRound = function (D, st, b, orders) {
    var ev = [];
    if (b.over) return ev;
    var r = RPG.roundRng(st.seed, b.no, b.round);
    b.last = RPG.copy(orders);
    orders.forEach(function (o) { if (o.act.type === 'guard') b.hs[o.hero].guard = true; });
    var strip = RPG.fightStrip(D, b, orders);
    var combos = RPG.findCombos(D, strip, function (h) { return RPG.canAct(st, b, h) && !RPG.isGuest(st, h); }).filter(function (c) { return c.state === 'yes'; });
    var acted = {};
    for (var i = 0; i < strip.length && !b.over; i++) {
      var s = strip[i];
      if (s.pin) { var pf = RPG.foeByUid(b, s.pin); if (pf) { foeAct(D, st, b, r, pf, ev); acted[pf.uid] = 1; } if (!RPG.liveHeroes(st).length) break; continue; }
      var c = combos.filter(function (x) { return x.at === i; })[0];
      if (c) {
        var run = strip.slice(i, i + c.len);
        if (run.every(function (x) { return RPG.canAct(st, b, x.hero); })) { comboAct(D, st, b, r, run, D.combos[c.id], c.id, ev); i += c.len - 1; continue; }
      }
      heroAct(D, st, b, r, s.hero, s.act, ev);
      if (!RPG.liveFoes(b).length) break;
    }
    if (!b.over && RPG.liveFoes(b).length) {
      b.foes.slice().forEach(function (f) { if (!acted[f.uid]) foeAct(D, st, b, r, f, ev); });
      bossPhase(D, st, b, r, ev);
    }
    endRound(D, st, b, ev);
    b.log = ev;
    return ev;
  };

  // The fixed rewards of a won fight: gold, EXP and every drop of every foe beaten.
  RPG.fightRewards = function (D, b) {
    var out = { gold: 0, exp: 0, items: [] };
    b.foes.forEach(function (f) {
      var F = D.foes[f.id];
      if (!f.down) return;
      out.gold += F.gold || 0;
      out.exp += F.exp != null ? F.exp : RPG.foeExp(D, F.lv, F.boss);
      (F.drop || []).forEach(function (d) { out.items.push(d); });
    });
    return out;
  };
  // Apply a won fight: rewards, EN +2 each, fallen heroes up at 1 HP. Returns { gold, exp, items, ups }.
  RPG.finishFight = function (D, st, b) {
    var w = RPG.fightRewards(D, b);
    st.gold += w.gold;
    w.items.forEach(function (it) { RPG.gain(D, st, it); });
    st.party.forEach(function (h) {
      var H = st.heroes[h], s = RPG.heroStats(D, st, h);
      if (H.down) { H.down = false; H.hp = 1; }
      H.en = Math.min(s.en, H.en + (D.rules && D.rules.enPerWin != null ? D.rules.enPerWin : 2));
    });
    w.ups = RPG.addExp(D, st, w.exp);
    return w;
  };
  RPG._p.clamp = clamp;

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);

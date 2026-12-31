// RPG UI: the fight screen. Heroes seen from behind at the bottom, foes (or a boss's layered parts) facing them,
// party cards, the order strip with fast-foe pins and a swap button, "Combo ready", Hit / Tech / Skill / Item / Guard
// (/ Run), target picks, Repeat and GO. A round plays its events one by one (fight-fx.js draws the pops).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var picks = {}, order = [], active = null, menu = null, need = null, busy = false;

  ui.fight = function (group, ctx, bg) {
    var S = ui.S;
    S.fight = { b: RPG.startFight(ui.D, S, group), ctx: ctx, bg: bg || 'sand', log: [] };
    ui.fx.logReset();
    picks = {}; order = S.party.slice(); active = null; menu = null; need = null;
    ui.save();
    ui.show('fight');
  };
  function F() { return ui.S.fight; }
  function live() { return RPG.liveHeroes(ui.S); }
  function nextActive() {
    var b = F().b;
    active = order.filter(function (h) { return !ui.S.heroes[h].down && !picks[h]; })[0] || null;
    if (active && b.hs[active] && b.hs[active].daze > 0) { picks[active] = { type: 'hit', target: RPG.liveFoes(b)[0].uid }; return nextActive(); }
  }
  function orders() { return order.filter(function (h) { return picks[h] && !ui.S.heroes[h].down; }).map(function (h) { return { hero: h, act: picks[h] }; }); }
  function ready() { return live().every(function (h) { return picks[h]; }); }
  function can(h, t) { var T = ui.D.techs[t], H = ui.S.heroes[h]; return T.cost ? H.en >= T.cost : (H.uses[t] || 0) > 0; }

  function foeHtml(f, big) {
    var D = ui.D, Fd = D.foes[f.id], tg = need === 'foe';
    return '<button class="fg-foe' + (big ? ' big' + (Fd.core ? ' core' : '') : '') + (f.down ? ' down' : '') + (tg && !f.down ? ' tgt' : '') + (Fd.part && !Fd.core ? ' weak' : '') + '" data-foe="' + f.uid + '" type="button"' + (f.down ? ' disabled' : '') +
      ' aria-label="' + ui.esc(Fd.name + ', ' + f.hp + ' of ' + f.max + ' HP' + (f.st.frozen > 0 ? ', frozen' : '')) + '">' +
      ui.art.foe[f.id]({ frozen: f.st.frozen > 0 }) +
      '<span class="fg-hp"><span class="fg-nm">' + ui.esc(RPG.foeLabel(D, F().b, f.uid)) + '</span>' + (Fd.part ? '<span class="fg-php">' + f.hp + '/' + f.max + '</span>' : '') + ui.bar(f.hp, f.max, 'hp') + '</span>' +
      (f.st.frozen > 0 ? '<span class="fg-st ice">Frozen</span>' : f.st.daze > 0 ? '<span class="fg-st">Daze</span>' : '') + '</button>';
  }
  function stage() {
    var D = ui.D, S = ui.S, b = F().b, cd = RPG.bigCountdown(D, b), B = b.boss && D.bosses[b.boss];
    var foes = b.foes.filter(function (f) { return !f.down || D.foes[f.id].part; });
    var bg = F().bg || 'sand', art = ui.art.bg['fight' + bg.charAt(0).toUpperCase() + bg.slice(1)] || ui.art.bg.fightSand;
    var h = '<div class="fg-bg">' + art() + '</div>';
    if (cd != null) h += '<div class="fg-cd" id="fg-cd"><b>' + (cd === 0 ? '!' : cd) + '</b><span>' + ui.esc(B.big.name) + (cd === 0 ? ' this round!' : ' in ' + cd) + ' · ' + ui.esc(B.big.hint || '') + '</span></div>';
    var nParts = b.foes.filter(function (f) { return D.foes[f.id].part; }).length;
    h += '<div class="fg-foes' + (b.boss ? ' boss' + (nParts > 2 ? ' parts3' : '') : '') + '">' + foes.map(function (f) { return foeHtml(f, b.boss && D.foes[f.id].part); }).join('') + '</div>';
    h += '<div class="fg-heroes">' + S.party.map(function (id) { return '<div class="fg-hero' + (id === active ? ' act' : '') + (S.heroes[id].down ? ' down' : '') + '" data-hero="' + id + '">' + ui.art.hero[id]() + '</div>'; }).join('') + '</div>';
    return h;
  }
  function party() {
    var D = ui.D, S = ui.S, b = F().b;
    return S.party.map(function (id) {
      var H = S.heroes[id], st = RPG.heroStats(D, S, id), hs = b.hs[id] || {}, tags = [];
      if (H.down) tags.push('Down');
      RPG.keys(hs).forEach(function (k) { if (hs[k] > 0 && D.status[k]) tags.push(D.status[k].name); });
      if (hs.half > 0) tags.push('Shielded');
      return '<button class="fg-pc' + (id === active ? ' on' : '') + (need === 'hero' ? ' tgt' : '') + '" data-pc="' + id + '" type="button"><b>' + ui.esc(ui.name(id)) + ' · Lv ' + H.lv + '</b>' +
        ui.bar(H.hp, st.hp, 'hp') + ui.bar(H.en, st.en, 'en') + '<small>' + H.hp + ' HP · ' + H.en + ' EN' + (tags.length ? ' · ' + tags.join(', ') : '') + '</small></button>';
    }).join('');
  }
  function actLabel(a) {
    if (!a) return '...';
    if (a.type === 'tech' || a.type === 'skill') return ui.name(a.tech);
    if (a.type === 'item') return ui.name(a.item);
    return { hit: 'Hit', guard: 'Guard', run: 'Run' }[a.type];
  }
  function swapBtn(i) { return '<button class="fg-swap" data-swap="' + i + '" type="button" aria-label="Swap ' + ui.esc(ui.name(order[i])) + ' and ' + ui.esc(ui.name(order[i + 1])) + '">&#8646;</button>'; }
  function strip() {
    var D = ui.D, b = F().b, s = RPG.fightStrip(D, b, order.map(function (h) { return { hero: h, act: picks[h] }; }));
    var combos = RPG.findCombos(D, s.map(function (x) { return x.pin ? x : { hero: x.hero, act: x.act || { type: 'none' } }; }), function (h) { return RPG.canAct(ui.S, b, h) && !RPG.isGuest(ui.S, h); });
    var inC = {};
    combos.forEach(function (c) { if (c.state === 'yes') for (var j = 0; j < c.len; j++) inC[c.at + j] = 1; });
    var out = '', n = 0;
    s.forEach(function (x, i) {
      // a pin sits between two heroes: the swap button goes after it, so every two heroes next in order can swap
      if (x.pin) { var pf = RPG.foeByUid(b, x.pin); out += '<div class="fg-pin" title="A fast foe acts here"><i></i>' + ui.esc(D.foes[pf.id].name.split(' ').pop()) + '</div>' + (n > 0 && n < order.length && i < s.length - 1 && !s[i + 1].pin ? swapBtn(n - 1) : ''); return; }
      n++;
      out += '<button class="fg-slot' + (inC[i] ? ' c' : '') + (x.hero === active ? ' on' : '') + '" data-slot="' + x.hero + '" type="button"><span class="n">' + n + '</span><span class="who">' + ui.esc(ui.name(x.hero)) + '</span><span class="a">' + ui.esc(actLabel(picks[x.hero])) + '</span></button>';
      if (i < s.length - 1 && !s[i + 1].pin && n < order.length) out += swapBtn(n - 1);
    });
    var banner = '';
    combos.forEach(function (c) {
      var C = D.combos[c.id];
      if (c.state === 'yes') banner = ui.S.book[c.id] ? '<div class="fg-combo" id="fg-combo"><span class="k">Combo ready</span><b>' + ui.esc(C.name) + '</b><small>' + ui.esc(C.parts.map(ui.name).join(' + ')) + '</small></div>' :
        '<div class="fg-combo q" id="fg-combo"><span class="k">?</span><b>Something may happen...</b></div>';
      else if (!banner) banner = '<div class="fg-combo off" id="fg-combo"><span class="k">Wrong order</span><b>' + ui.esc(C.name) + '</b></div>';
    });
    return banner + '<div class="fg-strip' + (order.length > 3 ? ' many' : '') + '" id="fg-strip">' + out + '<span class="fg-then">then foes</span></div>';
  }
  function actions() {
    var D = ui.D, S = ui.S, b = F().b;
    if (!active) return '';
    var known = RPG.known(D, S, active), techs = known.filter(function (t) { return D.techs[t].kind === 'tech'; }), skills = known.filter(function (t) { return D.techs[t].kind === 'skill'; });
    var items = RPG.keys(S.items).filter(function (i) { return S.items[i] > 0 && D.items[i].use; });
    var h = '<div class="rp-row fg-acts"><button class="rp-btn" data-act="hit" type="button">Hit</button><button class="rp-btn' + (menu === 'tech' ? ' sel' : '') + '" data-act="tech" type="button"' + (techs.length ? '' : ' disabled') + '>Tech</button>' +
      '<button class="rp-btn' + (menu === 'skill' ? ' sel' : '') + '" data-act="skill" type="button"' + (skills.length ? '' : ' disabled') + '>Skill</button><button class="rp-btn' + (menu === 'item' ? ' sel' : '') + '" data-act="item" type="button"' + (items.length ? '' : ' disabled') + '>Item</button>' +
      '<button class="rp-btn" data-act="guard" type="button">Guard</button>' + (b.canRun ? '<button class="rp-btn" data-act="run" type="button">Run</button>' : '') + '</div>';
    if (menu === 'tech' || menu === 'skill') h += '<div class="fg-menu">' + (menu === 'tech' ? techs : skills).map(function (t) {
      var T = D.techs[t];
      return '<button class="rp-btn sm" data-tech="' + t + '" type="button"' + (can(active, t) ? '' : ' disabled') + '><b>' + ui.esc(T.name) + '</b><small>' + (T.cost ? T.cost + ' EN' : (S.heroes[active].uses[t] || 0) + ' left') + '</small></button>';
    }).join('') + '</div>';
    if (menu === 'item') h += '<div class="fg-menu">' + items.map(function (i) { return '<button class="rp-btn sm" data-item="' + i + '" type="button"><b>' + ui.esc(D.items[i].name) + '</b><small>x' + S.items[i] + '</small></button>'; }).join('') + '</div>';
    return h;
  }
  function render() {
    var D = ui.D, S = ui.S, f = F(), b = f.b, el = doc.querySelector('[data-scr="fight"]');
    if (!active && !ready()) nextActive();
    var title = b.boss ? D.bosses[b.boss].name : f.ctx.kind === 'place' ? RPG.curMap(D, S).places[f.ctx.place].name : (RPG.dgDef(D, S) ? RPG.dgDef(D, S).name : 'Fight');
    var prompt = need === 'foe' ? 'Tap a foe.' : need === 'hero' ? 'Tap a hero card.' : active ? ui.name(active) + ': pick a move.' : 'Ready. Press GO.';
    el.innerHTML = ui.top(title, b.boss ? 'Boss · ' + b.foes.filter(function (x) { return D.foes[x.id].part; }).length + ' parts' : RPG.liveFoes(b).map(function (x) { return D.foes[x.id].name; }).join(', '), 'Round ' + b.round) +
      '<div class="fg-stage' + (b.boss ? ' boss' : '') + '" id="fg-stage">' + stage() + '<div class="fg-fx" id="fg-fx" aria-hidden="true"></div></div>' +
      '<div class="fg-party">' + party() + '</div>' + strip() +
      '<p class="fg-prompt" id="fg-prompt">' + ui.esc(prompt) + '</p>' + actions() +
      '<div class="rp-row fg-go"><button class="rp-btn" id="fg-repeat" type="button"' + (b.last ? '' : ' disabled') + '>Repeat</button><button class="rp-btn" id="fg-reset" type="button">Clear</button>' +
      '<button class="rp-btn go" id="fg-go" type="button"' + (ready() && !busy ? '' : ' disabled') + '>GO</button></div>' +
      ui.fx.logHtml();
    el.setAttribute('data-busy', busy ? '1' : '0');
    wire(el);
    ui.fx.logWire();
    ui.$('fg-stage').onclick = function () { if (busy) ui.anim.skip(); };
  }
  function choose(act) {
    var D = ui.D, b = F().b, T = act.tech && D.techs[act.tech];
    var tgtKind = act.type === 'item' ? 'hero' : T ? (T.target === 'hero' ? 'hero' : T.target === 'foes' ? null : 'foe') : act.type === 'hit' ? 'foe' : null;
    menu = null;
    if (tgtKind === 'foe' && RPG.liveFoes(b).length === 1) { act.target = RPG.liveFoes(b)[0].uid; tgtKind = null; }
    if (tgtKind === 'hero' && live().length === 1) { act.target = live()[0]; tgtKind = null; }
    if (tgtKind) { need = tgtKind; picks._pending = act; render(); return; }
    set(act);
  }
  function set(act) { picks[active] = act; delete picks._pending; need = null; active = null; nextActive(); render(); }
  function wire(el) {
    var D = ui.D, S = ui.S;
    var on = function (sel, fn) { Array.prototype.forEach.call(el.querySelectorAll(sel), function (x) { x.onclick = function (e) { e.stopPropagation(); if (!busy) fn(x); }; }); };
    on('[data-act]', function (x) {
      var a = x.getAttribute('data-act');
      if (a === 'tech' || a === 'skill' || a === 'item') { menu = menu === a ? null : a; need = null; render(); return; }
      choose({ type: a });
    });
    on('[data-tech]', function (x) { var t = x.getAttribute('data-tech'); choose({ type: D.techs[t].kind === 'skill' ? 'skill' : 'tech', tech: t }); });
    on('[data-item]', function (x) { choose({ type: 'item', item: x.getAttribute('data-item') }); });
    on('[data-foe]', function (x) { if (need === 'foe') { var a = picks._pending; a.target = +x.getAttribute('data-foe'); set(a); } });
    on('[data-pc]', function (x) {
      var h = x.getAttribute('data-pc');
      if (need === 'hero') { var a = picks._pending; a.target = h; set(a); return; }
      if (!S.heroes[h].down) { delete picks[h]; active = h; menu = null; need = null; render(); }
    });
    on('[data-slot]', function (x) { var h = x.getAttribute('data-slot'); if (!S.heroes[h].down) { delete picks[h]; active = h; menu = null; need = null; render(); } });
    on('[data-swap]', function (x) { var i = +x.getAttribute('data-swap'), t = order[i]; order[i] = order[i + 1]; order[i + 1] = t; render(); });
    on('#fg-reset', function () { picks = {}; active = null; menu = null; need = null; render(); });
    on('#fg-repeat', function () {
      var b = F().b; picks = {}; order = b.last.map(function (o) { return o.hero; }).concat(S.party.filter(function (h) { return !b.last.some(function (o) { return o.hero === h; }); }));
      b.last.forEach(function (o) { var a = o.act; if ((a.type === 'tech' || a.type === 'skill') && !can(o.hero, a.tech)) return; if (a.type === 'item' && !(S.items[a.item] > 0)) return; if (!S.heroes[o.hero].down) picks[o.hero] = RPG.copy(a); });
      active = null; menu = null; need = null; render();
    });
    on('#fg-go', go);
  }
  function go() {
    if (!ready() || busy) return;
    var D = ui.D, S = ui.S, f = F(), b = f.b, round = b.round, ev = RPG.playRound(D, S, b, orders());
    ev.round = round;
    ui.save();
    busy = true;
    doc.querySelector('[data-scr="fight"]').setAttribute('data-busy', '1');
    var gb = ui.$('fg-go'); if (gb) gb.disabled = true;
    ui.fx.play(ev, b).then(function () {
      busy = false; picks = {}; active = null; menu = null; need = null;
      if (b.over) return over(b.over);
      render();
    });
  }
  function over(r) {
    var D = ui.D, S = ui.S, f = F(), b = f.b, ctx = f.ctx;
    if (r === 'win') {
      var w = RPG.finishFight(D, S, b);
      S.fight = null;
      var then = 'route';
      if (ctx.kind === 'place') S.map.won[ctx.place] = (S.map.won[ctx.place] || 0) + 1;
      if (ctx.kind === 'dg') { RPG.dgBeat(D, S, ctx.fid); then = 'dungeon'; }
      if (ctx.kind === 'boss') {
        S.dgs[S.dg.id].boss = true;
        var after = ctx.after;
        then = function () { ui.play(after, 'end'); };
        if (ui.onChapterEnd) ui.onChapterEnd(S);   // the page's hook (games/<id>/hooks.js): Stats and such
      }
      ui.save();
      return ui.loot({ title: 'Victory!', loot: w, exp: w.exp, ups: w.ups, then: then });
    }
    if (r === 'run') {
      S.fight = null;
      if (ctx.kind === 'place') { RPG.walkBack(D, S); ui.save(); ui.toast('The crew got away.'); return ui.show('route'); }
      var R = RPG.dgRoom(D, S); S.dg.x = R.start[0]; S.dg.y = R.start[1]; ui.save(); ui.toast('The crew got away.');
      return ui.show('dungeon');
    }
    RPG.lose(D, S);
    if (ctx.kind === 'place') RPG.walkBack(D, S);
    ui.save();
    ui.toast('The crew fell back to the last safe spot. Gold -20%.');
    ui.show(S.dg ? 'dungeon' : 'route');
  }
  ui.screens.fight = { show: function () {
    if (!F()) return ui.show('route');
    picks = {}; order = ui.S.party.slice(); active = null; menu = null; need = null; busy = false;
    render();
  } };
})(typeof window !== 'undefined' ? window : globalThis);

// Pip Hatchery UI, part 3: the Dice panel. The draft (solo with Pip, pass the phone, a table), gaining the dice,
// the job row for each die, Undo and End round. Park day steps sit here too (ui/day.js draws them).
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;

  function dieBtn(die, i, o) {
    o = o || {};
    return '<button type="button" class="dbtn' + (o.cls ? ' ' + o.cls : '') + '" data-die="' + i + '"' + (o.off ? ' disabled' : '') +
      ' aria-pressed="' + !!o.on + '" aria-label="' + U.esc(U.dieLabel(die) + (o.say ? ', ' + o.say : '')) + '">' + Art.die(die.d, H.DIE[die.d].faces[die.f]) +
      (o.tag ? '<small>' + o.tag + '</small>' : '') + '</button>';
  }
  U.dieBtn = dieBtn;
  function names(G) { return G.mode === 'pass' ? G.sheets.map(function (s) { return s.name; }) : null; }

  function draftHTML() {
    var G = U.G, d = G.draft, h = '';
    if (G.mode === 'solo') {
      var mine = d.by.filter(function (x) { return x === 0; }).length;
      h += '<p class="say">' + Art.ic('pip', 22) + ' <b>Pip</b> takes die ' + (d.pip.at[0] + 1) + ' &rarr; ' + jobName(d.pip.jobs[0]) + ', die ' + (d.pip.at[1] + 1) + ' &rarr; ' + jobName(d.pip.jobs[1]) + '</p>';
      h += '<div class="pool">' + d.pool.map(function (die, i) {
        if (d.by[i] === 'pip') return dieBtn(die, i, { off: true, cls: 'pip', tag: 'Pip: ' + jobName(d.pip.jobs[d.pip.at.indexOf(i)]), say: 'Pip\u2019s' });
        return dieBtn(die, i, { on: d.by[i] === 0, tag: d.by[i] === 0 ? 'Mine' : String(i + 1) });
      }).join('') + '</div>';
      if (mine < 2) h += '<p class="hint">Take 2 of the 4 dice Pip left.</p>';
      else {
        var rest = []; d.by.forEach(function (x, k) { if (x === -1) rest.push(k); });
        h += '<p class="hint">Of the last 2: take one&rsquo;s goods. The other&rsquo;s danger comes to you.</p><div class="split">' + rest.map(function (i, k) {
          var o = rest[1 - k], f = H.face(d.pool[o]);
          return '<button class="btn" type="button" data-split="' + i + '">Goods of ' + H.DIE[d.pool[i].d].name + '<span class="sub">' + U.goodsHTML(H.face(d.pool[i]).g || {}, 14) + ' &middot; ' + f.d + ' danger from ' + H.DIE[d.pool[o].d].name + '</span></button>';
        }).join('') + '</div>';
      }
    } else if (G.mode === 'pass') {
      var who = H.drafter(G), nm = names(G), order = d.order.slice(d.k);
      h += '<p class="say"><b>' + U.esc(nm[who]) + '</b> picks' + (order.length > 1 ? ' &middot; then ' + U.esc(nm[order[1]]) : '') + '</p>';
      h += '<div class="pool">' + d.pool.map(function (die, i) {
        return dieBtn(die, i, { off: d.by[i] !== -1, tag: d.by[i] !== -1 ? U.esc(nm[d.by[i]]) : String(i + 1) });
      }).join('') + '</div><p class="hint">The last die is for everyone. Its danger comes too.</p>';
    } else if (G.mode === 'hostplay') {
      h += U.hostBoard(true);
    } else {
      var p = U.sel.picks || [];
      h += '<p class="say">Tap the 2 dice you took, then the left-over die.</p><div class="pool">' + d.pool.map(function (die, i) {
        var k = p.indexOf(i);
        return dieBtn(die, i, { on: k >= 0, tag: k < 0 ? String(i + 1) : k < 2 ? 'Mine' : 'Left over' });
      }).join('') + '</div>';
      h += '<div class="row"><button class="btn" type="button" id="dk-clear"' + (p.length ? '' : ' disabled') + '>Clear</button><button class="btn primary grow" type="button" id="dk-mine"' + (p.length === 3 ? '' : ' disabled') + '>These are mine</button></div>';
    }
    return h;
  }
  function jobName(id) { return D.JOBS.filter(function (j) { return j.id === id; })[0].name; }
  U.jobName = jobName;

  function turnHTML() {
    var s = U.me(), rs = s.rs, h = '';
    h += '<div class="mine">' + rs.dice.map(function (die, i) { return dieBtn(die, 'm' + i, { tag: 'Die ' + (i + 1), off: true }); }).join('') +
      (rs.left ? dieBtn(rs.left, 'left', { cls: 'left', tag: rs.lose ? 'Goods' : 'Left over', off: true }) : '') +
      (rs.lose ? dieBtn(rs.lose, 'lose', { cls: 'lose', tag: 'Danger', off: true }) : '') + '</div>';
    if (!rs.gained) {
      var needs = H.gainNeeds(s), picks = U.sel.gain || {};
      needs.forEach(function (n) {
        var f = n.face, opts = f.or ? [0, 1] : D.ANY;
        h += '<div class="gpick" role="group" aria-label="' + (n.key === 'left' ? 'Left-over die' : 'Die ' + (n.key + 1)) + ': pick">' +
          '<span>' + (n.key === 'left' ? 'Left over' : 'Die ' + (n.key + 1)) + '</span>' + opts.map(function (v) {
            var g = f.or ? f.or[v] : (function () { var o = {}; o[v] = 1; return o; })();
            return '<button type="button" class="btn sm" data-gk="' + n.key + '" data-gv="' + v + '" aria-pressed="' + (picks[n.key] === v) + '" aria-label="' + U.esc(U.goodsText(g)) + '">' + U.goodsHTML(g, 16) + '</button>';
          }).join('') + '</div>';
      });
      var ready = needs.every(function (n) { return picks[n.key] != null; });
      h += '<button class="btn primary confirm" type="button" id="dk-gain"' + (ready ? '' : ' disabled') + '>Gain the dice</button>';
      return h;
    }
    h += '<div class="jobs">' + rs.dice.map(function (die, i) {
      var done = rs.jobs[i];
      return '<div class="jobrow"><span class="jl">Die ' + (i + 1) + '</span>' + D.JOBS.map(function (j) {
        var cost = H.jobCost(s, i, j.id), pip = rs.pip && rs.pip.jobs.indexOf(j.id) >= 0;
        return '<button type="button" class="job' + (done === j.id ? ' did' : '') + (pip ? ' pipjob' : '') + '" data-job="' + j.id + '" data-di="' + i + '"' +
          (done || rs.hatch > 0 ? ' disabled' : '') + ' aria-label="' + j.name + ': ' + j.does + (cost ? ', ' + cost + ' danger' : '') + (done === j.id ? ', done' : '') + '">' +
          Art.ic(j.id, 20) + '<span>' + j.name + '</span>' + (cost && !done ? '<em>+' + cost + Art.ic('D', 10) + '</em>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    var w = H.waiting(s);
    var say = { hatch: 'Hatch beasts on Lab, then Done hatching.', place: 'Place ' + (s.place[0] ? H.nameOf(s.place[0]) : '') + ' on Park.', job: 'Pick a job for each die.' }[w] ||
      (s.P ? 'Lay your ' + s.P + ' paths on Park, or keep up to 5. Pay coins on Crew.' : 'Pay coins on Crew, then end your round.');
    h += '<p class="hint" aria-live="polite">' + say + '</p>';
    h += '<button class="btn primary confirm" type="button" id="dk-end"' + (w ? ' disabled' : '') + '>End my round</button>';
    return h;
  }

  U.renderDice = function () {
    var G = U.G, el = $('pn-dice'), h = '<h2 class="ph-h">Dice</h2>';
    if (G.phase === 'draft') h += draftHTML();
    else if (G.phase === 'turns') h += turnHTML();
    else if (G.phase === 'park') h = '<h2 class="ph-h">Park day</h2>' + U.dayHTML();
    h += '<div class="row under"><button class="btn" type="button" id="dk-undo"' + (U.undo.length ? '' : ' disabled') + '>Undo</button></div>';
    el.innerHTML = h;
  };

  function doJob(i, job) {
    var s = U.me(), f = H.face(s.rs.dice[i]);
    function go(opt) {
      U.act(function () { return H.doJob(s, i, job, opt); });
      if (job === 'hatch') U.jump('lab', 'Hatch: up to 4 beasts');
      else if (s.place.length) U.jump('park', 'Place: ' + H.nameOf(s.place[0]));
      if (root.HatchFx) HatchFx.job(job);
    }
    if (job === 'forage') U.choose('Forage', 'Take one.', [{ html: U.goodsHTML({ L: 2 }, 20) + ' 2 Leaf', v: 'L' }, { html: U.goodsHTML({ F: 1 }, 20) + ' 1 Fang', v: 'F' }], go);
    else if (job === 'stash') U.choose('Stash', 'Take one.', [{ html: U.goodsHTML({ C: 2 }, 20) + ' 2 Coins', v: 'C' }, { html: U.goodsHTML({ S: 2 }, 20) + ' 2 Shields', v: 'S' }], go);
    else if (job === 'craft') {
      U.choose('Craft', 'Take one.', [{ html: U.goodsHTML({ P: 3 }, 20) + ' 3 Paths', v: 'P' }].concat(['h', 'w', 't'].map(function (k) {
        var full = H.attrCount(s, k) + s.place.filter(function (p) { return p === k; }).length >= D.ATTR[k].max;
        return { html: Art.ic(k, 20) + ' ' + D.ATTR[k].name + ' <span class="sub">' + D.ATTR[k].pays + '</span>', v: k, off: full };
      })), go);
    } else if (job === 'echo' && H.needsPick(f)) {
      var opts = f.or ? [0, 1].map(function (v) { return { html: U.goodsHTML(f.or[v], 20), v: v }; }) : D.ANY.map(function (k) { var o = {}; o[k] = 1; return { html: U.goodsHTML(o, 20) + ' ' + D.GOODS[k].name, v: k }; });
      U.choose('Echo', 'This die\u2019s goods once more.', opts, go);
    } else go();
  }

  U.wireDice = function () {
    $('pn-dice').addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t || t.disabled) return;
      var G = U.G, d = G && G.draft;
      if (t.id === 'dk-undo') { U.back(); return; }
      if (t.dataset.die != null && G.phase === 'draft' && !isNaN(+t.dataset.die)) {
        var i = +t.dataset.die;
        if (G.mode === 'solo') U.act(function () { return d.by[i] === 0 ? H.soloUnpick(G, i) : H.soloPick(G, i); });
        else if (G.mode === 'pass') { U.act(function () { return H.pick(G, i); }); if (root.HatchFx) HatchFx.pick(); }
        else if (G.mode === 'player') {
          var p = U.sel.picks = U.sel.picks || [], k = p.indexOf(i);
          if (k >= 0) p.splice(k, 1); else if (p.length < 3) p.push(i);
          U.renderDice();
        }
        return;
      }
      if (t.dataset.split != null) { U.act(function () { return H.soloSplit(G, +t.dataset.split); }); U.sel = {}; return; }
      if (t.id === 'dk-clear') { U.sel.picks = []; U.renderDice(); return; }
      if (t.id === 'dk-mine') { var pk = U.sel.picks; U.act(function () { return H.tablePick(G, pk.slice(0, 2), pk[2]); }); U.sel = {}; return; }
      if (t.dataset.gk != null) {
        U.sel.gain = U.sel.gain || {};
        var key = t.dataset.gk === 'left' ? 'left' : +t.dataset.gk, v = /^\d$/.test(t.dataset.gv) ? +t.dataset.gv : t.dataset.gv;
        U.sel.gain[key] = v; U.renderDice(); return;
      }
      if (t.id === 'dk-gain') {
        var s = U.me(), pk2 = U.sel.gain || {};
        U.act(function () { return H.gain(s, pk2); });
        U.sel = {};
        if (root.HatchFx) HatchFx.gain(s);
        if (s.place.length) U.jump('park', 'Place: ' + H.nameOf(s.place[0]));
        return;
      }
      if (t.dataset.job) { doJob(+t.dataset.di, t.dataset.job); return; }
      if (t.id === 'dk-end') {
        if (!H.sheetDone(G)) return;
        U.undo = []; U.sel = {}; U.flash(''); U.pane = 0;
        U.go();
        return;
      }
      if (U.dayClick) U.dayClick(t);
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

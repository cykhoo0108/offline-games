// Pip Hatchery rules, part 6: one game on this phone. Modes: solo (Pip blocks 2 dice and 2 jobs), pass (2-4 on one
// phone, snake draft), player / hostplay (at a table: one sheet, the draft taps come from the host phone).
// Phases: goals (solo) -> draft -> turns -> (park) -> draft ... -> over. A game is plain JSON. Pure.
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;
  var D = H.D;

  // o: { mode, code, map, names: [..], size (table), seat (table), starter, daily, extra: [[...] per seat] }
  H.newGame = function (o) {
    var code = H.codeOk(o.code) ? o.code : H.randomCode(), mode = o.mode || 'solo';
    var table = mode === 'player' || mode === 'hostplay';
    var size = mode === 'solo' ? 1 : table ? Math.max(2, Math.min(4, o.size || 2)) : Math.max(2, Math.min(4, (o.names || []).length));
    var deal = H.deal(code, !!o.starter && mode === 'solo'), names = o.names || [];
    var seats = table ? [Math.max(0, Math.min(size - 1, o.seat || 0))] : mode === 'solo' ? [0] : names.map(function (n, i) { return i; });
    var g = {
      v: 1, code: code, seed: H.seedOf(code), map: o.map === 'B' ? 'B' : 'A', mode: mode, size: size, deal: deal,
      starter: !!o.starter && mode === 'solo', daily: !!o.daily, r: 0, phase: mode === 'solo' ? 'goals' : 'draft',
      sheets: seats.map(function (seat, i) {
        var ex = (o.extra && o.extra[i]) || [];
        for (var k = ex.length; k < H.seatExtra(seat, size); k++) ex.push(k % 2 ? 'L' : 'F');
        return H.newSheet({ seat: seat, name: names[i] || (mode === 'solo' ? 'You' : 'Seat ' + (seat + 1)), map: o.map, deal: deal, extra: ex });
      }),
      draft: null, cur: 0, over: false
    };
    if (mode !== 'solo') H.openDraft(g);
    return g;
  };
  H.sheetOfSeat = function (g, seat) { for (var i = 0; i < g.sheets.length; i++) if (g.sheets[i].seat === seat) return g.sheets[i]; return null; };

  // Solo goals: pick 3 of the 5 dealt.
  H.pickGoals = function (g, ids) {
    if (g.phase !== 'goals' || !ids || ids.length !== 3) return false;
    if (!ids.every(function (id) { return g.deal.goals.indexOf(id) >= 0; }) || ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) return false;
    g.sheets[0].goals = ids.slice();
    g.phase = 'draft';
    H.openDraft(g);
    return true;
  };

  // ---- the draft ----
  H.openDraft = function (g) {
    var pool = H.pool(g.seed, g.r, g.size);
    g.draft = { pool: pool, by: pool.map(function () { return -1; }), k: 0, order: g.size > 1 ? H.order(g.r, g.size) : [], left: -1, lose: -1 };
    if (g.mode === 'solo') {
      var pip = H.pipCard(g.seed, g.r);
      g.draft.pip = pip;
      pip.at.forEach(function (i) { g.draft.by[i] = 'pip'; });
    }
    g.phase = 'draft';
  };
  // Whose pick it is (pass): a seat; null when the draft is done.
  H.drafter = function (g) { var d = g.draft; return d && d.k < d.order.length ? d.order[d.k] : null; };
  // Pass the phone: the drafter takes die i.
  H.pick = function (g, i) {
    var d = g.draft, who = H.drafter(g);
    if (g.mode !== 'pass' || g.phase !== 'draft' || who === null || d.by[i] !== -1) return false;
    d.by[i] = who; d.k++;
    if (d.k === d.order.length) { d.left = d.by.indexOf(-1); H.startTurns(g); }
    return true;
  };
  // Solo: take 2 of the 4 dice Pip left, then H.soloSplit.
  H.soloPick = function (g, i) {
    var d = g.draft;
    if (g.mode !== 'solo' || g.phase !== 'draft' || d.by[i] !== -1 || d.by.filter(function (x) { return x === 0; }).length >= 2) return false;
    d.by[i] = 0;
    return true;
  };
  H.soloUnpick = function (g, i) { var d = g.draft; if (g.phase !== 'draft' || d.by[i] !== 0) return false; d.by[i] = -1; return true; };
  // Of the last 2: die i gives its goods, the other its danger.
  H.soloSplit = function (g, i) {
    var d = g.draft, rest = [];
    d.by.forEach(function (x, k) { if (x === -1) rest.push(k); });
    if (g.mode !== 'solo' || rest.length !== 2 || rest.indexOf(i) < 0) return false;
    d.left = i; d.lose = rest[0] === i ? rest[1] : rest[0];
    H.startTurns(g);
    return true;
  };
  // At a table: the 2 dice I took and the left-over die, as tapped from the host phone.
  H.tablePick = function (g, mine, left) {
    var d = g.draft;
    if ((g.mode !== 'player' && g.mode !== 'hostplay') || g.phase !== 'draft' || !mine || mine.length !== 2) return false;
    var all = [mine[0], mine[1], left];
    if (all.some(function (i) { return !(i >= 0 && i < d.pool.length); }) || mine[0] === mine[1] || left === mine[0] || left === mine[1]) return false;
    d.by = d.pool.map(function () { return -2; });   // -2: someone else at the table
    d.by[mine[0]] = d.by[mine[1]] = g.sheets[0].seat; d.by[left] = -1; d.left = left;
    H.startTurns(g);
    return true;
  };

  // ---- turns: every sheet does its 2 dice ----
  H.startTurns = function (g) {
    var d = g.draft;
    g.sheets.forEach(function (s) {
      var mine = [];
      d.by.forEach(function (x, i) { if (x === s.seat) mine.push(d.pool[i]); });
      var pip = d.pip ? { jobs: d.pip.jobs.slice(), dice: d.pip.at.map(function (i) { return d.pool[i]; }) } : null;
      H.startRound(s, g.r, mine, d.left >= 0 ? d.pool[d.left] : null, d.lose >= 0 ? d.pool[d.lose] : null, pip);
    });
    g.phase = 'turns'; g.cur = 0;
  };
  H.curSheet = function (g) { return g.sheets[g.cur]; };
  // The current sheet ends its round; the next sheet goes, then park day or the next draft.
  H.sheetDone = function (g) {
    if (g.phase !== 'turns' || !H.endRound(H.curSheet(g))) return false;
    if (g.cur < g.sheets.length - 1) { g.cur++; return true; }
    if (H.isParkDay(g.r)) { g.phase = 'park'; g.cur = 0; H.parkOpen(g); }
    else H.nextRound(g);
    return true;
  };
  H.nextRound = function (g) {
    g.r++;
    if (g.r >= H.ROUNDS) { g.phase = 'over'; g.over = true; g.draft = null; return; }
    H.openDraft(g);
  };

  // ---- park day, one sheet at a time: income -> tour -> finish -> Mishaps ----
  H.parkOpen = function (g) { var s = H.curSheet(g); s.park = { step: 'tour', got: H.parkIncome(s, g.seed, H.season(g.r)) }; };
  H.parkTour = function (g, route) {
    var s = H.curSheet(g);
    if (g.phase !== 'park' || s.park.step !== 'tour') return false;
    if (route && !H.applyTour(s, route)) return false;
    s.park.tour = route ? s.lastTour : null;
    s.park.fin = H.parkFinish(s);
    s.park.step = s.mishNeed ? 'mishap' : 'done';
    return true;
  };
  H.parkMishap = function (g, id, arg) {
    var s = H.curSheet(g);
    if (g.phase !== 'park' || s.park.step !== 'mishap' || !H.mishap(s, id, arg)) return false;
    if (!s.mishNeed) s.park.step = 'done';
    return true;
  };
  H.parkDone = function (g) {
    var s = H.curSheet(g);
    if (g.phase !== 'park' || s.park.step !== 'done') return false;
    s.park = null;
    if (g.cur < g.sheets.length - 1) { g.cur++; H.parkOpen(g); return true; }
    H.nextRound(g);
    return true;
  };

  // ---- the end ----
  H.results = function (g) {
    var list = g.sheets.map(function (s, i) { var sc = H.score(s); return { i: i, name: s.name, total: sc.total, parts: sc.parts, beasts: H.beastCount(s) }; });
    list.sort(function (a, b) { return b.total - a.total || b.beasts - a.beasts; });
    return list;
  };
  H.target = function (g) { return g.starter ? D.TARGETS.starter : D.TARGETS[g.map]; };
  // A saved game looks right (shape only).
  H.valid = function (g) {
    return !!(g && g.v === 1 && H.codeOk(g.code) && Array.isArray(g.sheets) && g.sheets.length >= 1 &&
      ['goals', 'draft', 'turns', 'park', 'over'].indexOf(g.phase) >= 0 && g.r >= 0 && g.r <= H.ROUNDS &&
      g.sheets.every(function (s) { return Array.isArray(s.g) && s.g.length === H.N * H.N && Array.isArray(s.b); }));
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);

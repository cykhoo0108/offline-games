// Browser test for Pip Delve (a solo dungeon in one deck). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipdelve.js [outDir]
// Plays whole dungeons by tapping like a person (the careful bot of tools/pipdelve-bot.js picks), at 390 and 320,
// light and dark; checks the fight choice, the weapon limit, the potion ask, run past, save and reload, Daily, Easy,
// the end panel and stats, reduced motion, the menu card, offline play and 0 outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const D = require('../games/pipdelve/logic/solve.js');
const B = require('../tools/pipdelve-bot.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipdelve');
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/pipdelve/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer(path.dirname(ROOT), PORT);
  process.on('exit', () => { if (server) server.kill(); });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], requested = new Set();
  async function ctx(width, opts) {
    const c = await browser.newContext(Object.assign({ viewport: { width, height: width === 320 ? 568 : 664 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    c.on('request', (r) => requested.add(r.url()));
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    return { c, p };
  }
  const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('og.pipdelve.v1')));
  const shot = (p, name) => p.screenshot({ path: path.join(OUT, name + '.png') });
  const theme = (p, t) => p.evaluate((t) => { localStorage.setItem('og.theme.v1', t); document.documentElement.setAttribute('data-theme', t); }, t);
  // The first deal ever asks Easy or Normal (review DELVE-2).
  const pick = async (p, which) => { await p.waitForSelector('#mode-ov.show', { timeout: 4000 }); await p.click('#mode-' + which); };
  const state = async (p) => { const s = await save(p); return D.replay(s.code, s.mode, s.moves); };

  // One move by taps. Returns the move made.
  const seen = { limit: 0, ask: 0, both: 0, run: 0 };
  async function step(p, mv) {
    const G = await state(p);
    if (mv === 'r') { await p.click('#run'); seen.run++; return; }
    const i = +mv[1], c = G.room[i];
    await p.click(`#room [data-slot="${i}"]`);
    if (D.kind(c) === 'monster') {
      const wOff = await p.isDisabled('#fight-w');
      if (G.weapon >= 0 && !D.canWeapon(G, c)) { seen.limit++; if (seen.limit === 1) check(wOff && /below/.test(await p.textContent('#fight-w')), 'a dull weapon: the Weapon button is off and says "only fights below"'); }
      if (D.canWeapon(G, c)) { seen.both++; if (seen.both === 1) check(!wOff && (await p.textContent('#fight-w')).includes('lose ' + D.damage(G, c, 'w')), 'both ways: Weapon shows the loss'); }
      await p.click(mv[2] === 'w' ? '#fight-w' : '#fight-b');
    } else if (D.kind(c) === 'potion' && G.potion) {
      seen.ask++;
      check(await p.isVisible('#potion-yes'), 'a second potion in a room asks first');
      await p.click('#potion-yes');
    }
  }
  async function playOut(p, rnd) {
    for (let guard = 0; guard < 200; guard++) {
      const G = await state(p);
      if (G.over) return G;
      const mv = rnd ? B.casual(G, rnd, {}) : B.careful(G);
      const n = G.moves.length;
      await step(p, mv);
      const after = await save(p);
      if (after.moves.length !== n + 1) { check(false, 'move ' + mv + ' was made by taps (' + after.moves.length + ')'); return G; }
    }
    return null;
  }

  // ---- 390 and 320, light and dark: look, fit, play a whole dungeon ----
  for (const w of [390, 320]) {
    for (const t of ['light', 'dark']) {
      const tag = w + ' ' + t;
      const { c, p } = await ctx(w);
      await p.goto(GAME + '?p=D-0' + (w === 390 ? 1 : 2) + (t === 'light' ? 34 : 56));
      await theme(p, t);
      await p.waitForSelector('#mode-ov.show');
      check(!(await p.$('#room .dc')), tag + ': no deal before the mode is picked');
      const mfit = await p.evaluate(() => ['mode-easy', 'mode-normal'].every((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
      check(mfit && (await p.textContent('#mode-easy')).includes('New players'), tag + ': the mode ask fits, Easy says New players');
      await shot(p, `mode-${w}-${t}`);
      await pick(p, 'normal');
      await p.waitForSelector('#room .dc');
      check((await p.$$('#room button.dc')).length === 4, tag + ': a room of 4 cards');
      check((await p.textContent('#hp-text')).trim() === '20 / 20', tag + ': 20 / 20 health');
      const fit = await p.evaluate(() => ({ sx: document.documentElement.scrollWidth <= innerWidth, run: document.getElementById('run').getBoundingClientRect().bottom <= innerHeight + 1,
        cards: [...document.querySelectorAll('#room .dc')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }) }));
      check(fit.sx && fit.cards, tag + ': no sideways scroll, every card on screen');
      check(fit.run, tag + ': Run past room is on screen with no scroll');
      await shot(p, `play-${w}-${t}`);
      // pick a monster: the choice shows
      const G0 = await state(p), mi = G0.room.findIndex((x) => D.kind(x) === 'monster');
      if (mi >= 0) {
        await p.click(`#room [data-slot="${mi}"]`);
        check(await p.isVisible('#fight-b') && await p.isVisible('#fight-x'), tag + ': a monster shows Bare hands and Cancel');
        await shot(p, `choice-${w}-${t}`);
        await p.click('#fight-x');
        check(!(await p.isVisible('#fight-b')), tag + ': Cancel closes the choice');
      }
      const G = await playOut(p, t === 'dark' ? D.mulberry32(w) : null);
      check(G && G.over, tag + ': the dungeon ends by taps (' + (G && (G.won ? 'won' : 'lost')) + ', score ' + (G && D.score(G)) + ')');
      await p.waitForSelector('#overlay.show', { timeout: 4000 }).catch(() => {});
      check(await p.isVisible('#overlay.show'), tag + ': the end panel shows');
      check((await p.textContent('#ov-score')).trim() === String(D.score(G)), tag + ': its score is the rules\u2019 score');
      check((await p.textContent('#ov-title')).includes(G.won ? 'made it out' : 'Slain'), tag + ': its title says won or slain');
      await p.waitForTimeout(2200);
      await shot(p, `end-${w}-${t}`);
      const st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1') || '{}'));
      const gs = st.games && st.games.pipdelve;
      check(gs && gs.played === 1 && (G.won ? gs.best.normal.score === D.score(G) : !(gs.best && gs.best.normal)), tag + ': stats: 1 played, best score is a win score only');
      if (!G.won) check((await p.textContent('#ov-best')).trim() === 'No win yet', tag + ': a loss shows No win yet, not a minus best');
      const mb = await p.evaluate(() => { const b = document.getElementById('opt-easy'), r = b.getBoundingClientRect(), a = getComputedStyle(b, '::after');
        return r.height + 2 * -parseFloat(a.top) >= 44 && r.width >= 44 && r.right <= innerWidth; });
      check(mb && (await p.textContent('#opt-easy')).trim() === 'Normal', tag + ': the Mode switch is on screen, 44 px, says Normal');
      await c.close();
    }
  }

  // ---- run past, save and reload, Daily, Easy ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME + '?p=D-00777');
    await pick(p, 'normal');
    await p.waitForSelector('#room .dc');
    check(!(await p.isDisabled('#run')), 'Run past is on at the start of a room');
    const before = (await state(p)).room.slice();
    await p.click('#run');
    let G = await state(p);
    check(JSON.stringify(G.deck.slice(-4)) === JSON.stringify(before), 'run past puts the 4 cards at the bottom of the deck');
    check(await p.isDisabled('#run') && (await p.textContent('#run-why')).includes('two rooms'), 'then Run past is off: not two rooms in a row');
    const k = G.room.findIndex((x) => D.kind(x) !== 'monster');
    const mv = k >= 0 ? 'p' + k : 'p0b';
    await step(p, mv);
    G = await state(p);
    if (!G.over && G.picks > 0) check(await p.isDisabled('#run') && /two rooms|started/i.test(await p.textContent('#run-why')), 'after a pick Run past stays off');
    const n = (await save(p)).moves.length;
    await p.reload();
    await p.waitForSelector('#room .dc');
    check((await save(p)).moves.length === n && (await p.textContent('#code')).trim() === 'D-00777', 'reload keeps the dungeon');
    // menu Continue
    await p.goto(BASE + '#categories');
    const card = await p.$('a.card[href="games/pipdelve/"], a[href="games/pipdelve/"]');
    check(!!card, 'the menu lists Pip Delve in Categories');
    // Daily
    await p.goto(GAME + '?daily');
    await p.waitForSelector('#room .dc');
    await p.waitForFunction(() => document.getElementById('code').textContent.trim() !== 'D-00777', null, { timeout: 15000 });
    await p.waitForTimeout(300);
    let G2 = await state(p);
    check((await p.textContent('#code')).trim() === D.dailyCode(new Date(), 'easy') && await p.isVisible('#daily-tag') && (await p.textContent('#daily-tag')).trim() === 'Daily',
      '?daily opens today\u2019s deal with the Daily tag');
    check(G2.mode === 'easy' && G2.max === 28 && (await p.textContent('#opt-easy')).trim() === 'Easy' && /Easy rules/.test(await p.textContent('#status')), 'Daily plays Easy rules (28 health) and says so');
    const sol = D.solve(G2.code, 'easy', D.DAILY.easy);
    check(sol.won, 'today\u2019s Daily can be won (solver)');
    // Win it by taps with the solver's moves: the win counts as a Daily in Stats, apart from Easy
    for (const mv of sol.moves) { if ((await state(p)).over) break; await step(p, mv); }
    G2 = await state(p);
    await p.waitForTimeout(800);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('og.stats.v1') || '{}').games.pipdelve);
    check(G2.won && st.best.daily && st.best.daily.score === D.score(G2) && !st.best.easy, 'the solver\u2019s moves win the Daily by taps; Stats keep it as Daily, not Easy');
    check((await p.textContent('#ov-code')).includes('Daily'), 'the end panel says Daily');
    // Hard Daily, from More
    await p.click('#ov-close');
    await p.click('#more-btn');
    await p.click('#daily-hard');
    await p.waitForFunction((c) => document.getElementById('code').textContent.trim() !== c || document.getElementById('daily-tag').textContent === 'Hard Daily', G2.code, { timeout: 20000 });
    await p.waitForTimeout(300);
    G2 = await state(p);
    check(G2.code === D.dailyCode(new Date(), 'normal') && G2.mode === 'normal' && G2.max === 20 && (await p.textContent('#daily-tag')).trim() === 'Hard Daily', 'Hard Daily: its own deal on Normal rules, tagged Hard Daily');
    check(D.solve(G2.code, 'normal', D.DAILY.normal).won, 'today\u2019s Hard Daily can be won (solver)');
    const sv = await save(p);
    check(sv.daily === D.dateKey(new Date()) && sv.mode === 'normal', 'the save keeps Hard Daily');
    await p.reload();
    await p.waitForSelector('#room .dc');
    check((await p.textContent('#daily-tag')).trim() === 'Hard Daily' && (await p.isVisible('#daily-tag')), 'reload keeps the Hard Daily tag');
    await c.close();
  }
  // ---- Easy: the first-ever ask, remembered, and the Mode switch (a new phone: pagehide would save the old deal) ----
  {
    const { c, p } = await ctx(390);
    let G;
    await p.goto(GAME + '?p=D-00999');
    await pick(p, 'easy');
    await p.waitForSelector('#room .dc');
    await p.waitForTimeout(200);
    G = await state(p);
    check(G.code === 'D-00999' && G.mode === 'easy' && G.max === 28 && (await p.textContent('#hp-text')).trim() === '28 / 28' && (await p.textContent('#opt-easy')).trim() === 'Easy', 'first ask Easy: the linked deal at 28 health, Mode says Easy');
    check(!G.deck.concat(G.room).some((x) => D.kind(x) === 'monster' && D.val(x) >= 13), 'Easy: no monster Kings or Aces');
    await p.click('#new');
    await p.waitForTimeout(200);
    check(!(await p.isVisible('#mode-ov.show')) && (await state(p)).mode === 'easy', 'the next deal remembers Easy, no ask');
    await p.reload();
    await p.waitForSelector('#room .dc');
    check(!(await p.isVisible('#mode-ov.show')) && (await state(p)).mode === 'easy', 'a reload remembers Easy, no ask');
    await p.click('#opt-easy');
    await p.waitForTimeout(200);
    G = await state(p);
    check(G.mode === 'normal' && G.max === 20 && (await p.textContent('#opt-easy')).trim() === 'Normal', 'Mode switches back to Normal on a fresh deal');
    await step(p, G.room.findIndex((x) => D.kind(x) !== 'monster') >= 0 ? 'p' + G.room.findIndex((x) => D.kind(x) !== 'monster') : 'p0b');
    if (!(await state(p)).over) {
      await p.click('#opt-easy');
      check((await state(p)).mode === 'normal' && (await p.textContent('#mode-next')).trim() === 'Easy next', 'mid-deal: Mode says Easy next, this deal stays Normal');
    }
    await c.close();
  }

  // ---- keys, reduced motion ----
  {
    const { c, p } = await ctx(390, { reducedMotion: 'reduce' });
    await p.goto(GAME + '?p=D-04242');
    await pick(p, 'normal');
    await p.waitForSelector('#room .dc');
    const G = await state(p), i = G.room.findIndex((x) => D.kind(x) === 'monster');
    if (i >= 0) {
      await p.keyboard.press(String(i + 1));
      check(await p.isVisible('#fight-b'), 'key ' + (i + 1) + ' picks that card');
      await p.keyboard.press('b');
      const s = await save(p);
      check(s.moves[0] === 'p' + i + 'b', 'B fights bare-handed');
      check((await p.textContent('#live')).includes('Bare hands') && (await p.textContent('#live-sr')).includes('Bare hands'), 'the live line says what happened');
    }
    const G2 = await playOut(p, null);
    check(G2 && G2.over, 'reduced motion: a whole dungeon still plays');
    await c.close();
  }

  check(seen.limit > 0 && seen.both > 0 && seen.ask > 0 && seen.run > 0, `seen in play: dull weapon ${seen.limit}, both ways ${seen.both}, potion asks ${seen.ask}, runs ${seen.run}`);

  // ---- offline ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await pick(p, 'normal');
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await p.reload();
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await p.waitForTimeout(1500);
    await c.setOffline(true);
    await p.reload();
    await p.waitForSelector('#room .dc', { timeout: 8000 }).catch(() => {});
    check((await p.$$('#room .dc')).length > 0, 'plays offline');
    await c.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill(); server = null;
  console.log(`e2e-pipdelve: ${failures ? failures + ' FAIL' : 'all pass'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

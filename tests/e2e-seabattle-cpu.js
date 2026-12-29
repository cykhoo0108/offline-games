// Browser test for Sea Battle vs computer (v1.256.0). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-seabattle-cpu.js [outDir] [shotsDir]
// Covers the New game screen (Play against, the 3 levels, Special greyed out), setup to battle with no
// cover, the computer's think and its shot on your fleet, pause + one-tap resume, a reload in the
// computer's turn, a win and a loss with the Stats lines per level, the 2-player game unchanged, 320 px,
// light and dark, no outside requests and offline.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const SB = require('../games/seabattle/seabattle.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-seabattle-cpu');
const SHOTS = process.argv[3] || path.join(OUT, 'shots');
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.seabattle.v1';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A 5 x 5 game vs the computer in battle, Player 1's turn. comp: the computer's shots so far.
function tinyState(level, comp) {
  const st = SB.create({ fleet: 'tiny', cpu: level, seed: 7 });
  SB.setFleet(st, 0, SB.random(st.cfg, SB.rng(1)));
  SB.setFleet(st, 1, SB.random(st.cfg, SB.rng(2)));
  st.shots[1] = comp(st);
  return st;
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = freePortSync();
  const server = await startServer(path.dirname(ROOT), PORT);
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const GAME = BASE + 'games/seabattle/';
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [], requested = new Set();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => requested.add(r.url()));
  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const band = () => page.textContent('#band-text');
  const tap = async (i) => { await page.click(`.sea-target .cell[data-i="${i}"]`); await page.click(`.sea-target .cell[data-i="${i}"]`); };
  // A saved game, set from another page (leaving the game saves its own game over it).
  const inject = async (st) => {
    await page.goto(BASE + 'credits.html');
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(st)]);
    await page.goto(GAME);
    await page.waitForSelector('#cover', { state: 'visible' });
  };
  // The lifting finger must not tap a square: the game ignores taps for 300 ms after a reveal.
  const reveal = async () => { await page.click('#reveal'); await sleep(350); };
  const yourTurn = () => page.waitForFunction(() => /Your turn/.test(document.getElementById('band-text').textContent), null, { timeout: 8000 });

  try {
    await page.goto(GAME);
    await page.evaluate(() => { localStorage.clear(); });
    await page.goto(GAME);
    await page.waitForSelector('#chooser');
    check(await page.isVisible('#oppset') && !(await page.isVisible('#cpuset')), 'New game: Play against shows; the levels hide for a friend');
    check(await page.isChecked('#o-two'), 'a first game is against a friend (the 2-player game stays the default)');
    await page.click('label:has(#o-cpu)');
    check(await page.isVisible('#cpuset') && await page.isChecked('#c-easy'), 'The computer: the 3 levels show, Easy first');
    check(await page.isDisabled('#m-special') && await page.isChecked('#m-classic'), 'Special weapons greyed out; Classic picked');
    check(/Classic and 5 × 5/.test(await page.textContent('#cpuline')), 'a line says which modes the computer plays');
    const h = await page.evaluate(() => ['o-cpu', 'c-easy', 'c-fair', 'c-sharp'].map((id) => document.getElementById(id).closest('label').getBoundingClientRect().height));
    check(h.every((x) => x >= 44), 'level and opponent rows are 44 px or taller: ' + h.map(Math.round));
    await page.click('label:has(#c-fair)');
    await page.screenshot({ path: path.join(SHOTS, 'cpu-chooser-390-light.png'), fullPage: true });
    await page.click('#start');
    await page.waitForSelector('#ready');
    check(/^Place your ships/.test(await band()), 'setup band: Place your ships');
    check(/start the battle/.test(await page.textContent('#ready')), 'Ready button: Ready: start the battle');
    check(/Vs computer, Fair/.test(await page.textContent('.rules-line')), 'rules line names the level');
    await page.click('#random');
    await page.click('#ready');
    await page.waitForSelector('.sea-target');
    check(!(await page.isVisible('#cover')), 'Ready goes straight to the battle: no cover');
    let s = await save();
    check(s.phase === 'battle' && s.cfg.cpu === 'fair' && SB.validFleet(s.fleets[1], SB.config(s.cfg)), 'the computer hid a legal fleet');
    check(/computer hid its ships/.test(await page.textContent('#msg')) && /Your turn/.test(await band()), 'You fire first');
    check(/Computer’s sea/.test(await page.textContent('.sea-cap')), 'target sea: Computer’s sea');
    check(await page.isHidden('#pass'), 'no pass button');
    await page.screenshot({ path: path.join(SHOTS, 'cpu-battle-390-light.png'), fullPage: true });
    // A shot: the computer thinks, then fires on your fleet.
    const water = [...Array(100).keys()].find((i) => !SB.shipAt(s.fleets[1], i, 10));
    await tap(water);
    await page.waitForFunction(() => /Computer’s turn/.test(document.getElementById('band-text').textContent), null, { timeout: 3000 });
    check(/thinking/.test(await page.textContent('#msg')), 'Computer’s turn: it is thinking');
    const t0 = Date.now();
    await page.screenshot({ path: path.join(SHOTS, 'cpu-thinking-390-light.png'), fullPage: true });
    await yourTurn();
    const took = Date.now() - t0;
    s = await save();
    check(s.shots[1].length === 1 && took > 300, `the computer fired once after a think (${took} ms)`);
    check(/Computer fired at/.test(await page.textContent('#msg')), 'your turn says where the computer fired');
    check(await page.$$eval('.sea-view .cell.hit, .sea-view .cell.miss', (e) => e.length) === 1, 'its shot shows on your fleet');
    // Pause: a cover with one tap to go on.
    await page.click('#pause');
    check(await page.isVisible('#cover') && /Show my board/.test(await page.textContent('#rv-label')), 'pause: cover, Show my board');
    await reveal();
    check(await page.isVisible('.sea-target') && /Your turn/.test(await band()), 'one tap goes back to the battle');
    // A reload in the computer's turn: the cover, then it goes on.
    const w2 = [...Array(100).keys()].find((i) => !SB.shipAt(s.fleets[1], i, 10) && !s.shots[0].includes(i));
    await tap(w2);
    await page.reload();
    await page.waitForSelector('#cover', { state: 'visible' });
    await reveal();
    await yourTurn();
    check((await save()).shots[1].length === 2, 'after a reload in its turn, the computer goes on and fires');

    // A win, on 5 x 5: fire at every computer ship square.
    let st = tinyState('fair', () => []);
    await inject(st);
    await reveal();
    for (const sh of st.fleets[1]) for (const i of SB.cells(sh, 5)) {
      if ((await save()).phase !== 'battle') break;
      await yourTurn();
      await tap(i);
    }
    await page.waitForSelector('#win', { timeout: 8000 });
    check(/You win/.test(await page.textContent('#win h2')), 'a win: You win');
    check(/Vs computer, Fair\s*1 of 1 won/.test(await page.textContent('.record')), 'end screen: Vs computer, Fair 1 of 1 won');
    await page.screenshot({ path: path.join(SHOTS, 'cpu-win-390-light.png'), fullPage: true });
    // A loss: the computer has one square of your fleet left and nothing else open.
    st = tinyState('fair', (x) => { const last = SB.cells(x.fleets[0][0], 5)[0]; return [...Array(25).keys()].filter((i) => i !== last); });
    await inject(st);
    await reveal();
    await tap([...Array(25).keys()].find((i) => !SB.shipAt(st.fleets[1], i, 5)));
    await page.waitForSelector('#win', { timeout: 8000 });
    check(/Computer wins/.test(await page.textContent('#win h2')), 'a loss: Computer wins');
    const sum = await page.evaluate(() => Stats.summary('seabattle').sums);
    check(sum.cpuFair === 2 && sum.cpuFairWin === 1 && !sum.p1 && !sum.p2 && sum.sinkWins === 1, 'Stats: 2 games and 1 win vs Fair; no Player 1 / 2 wins; only your win counts');
    await page.click('#show-both');
    check(/Your fleet/.test(await page.textContent('#both')), 'reveal: Your fleet');
    await page.goto(BASE);
    await page.waitForFunction(() => window.StatsView && window.Stats);
    const statsText = await page.evaluate(() => StatsView.section(document, Stats.get('seabattle'), {}).textContent);
    check(/Wins vs computer, Fair\s*1/.test(statsText) && /Games vs computer, Fair\s*2/.test(statsText), 'Stats list: lines per level (Games / Wins vs computer, Fair: 2 / 1)');

    // The 2-player game is unchanged.
    await page.goto(BASE + 'credits.html');
    await page.evaluate(() => { localStorage.removeItem('og.seabattle.v1'); });
    await page.goto(GAME);
    await page.waitForSelector('#chooser');
    await page.click('label:has(#o-two)');
    check(!(await page.isDisabled('#m-special')), 'a friend: Special weapons can be picked again');
    await page.click('label:has(#m-classic)');
    await page.click('#start');
    check(/Player 1, place your ships/.test(await band()), '2 players: Player 1, place your ships');
    await page.click('#random'); await page.click('#ready');
    check(await page.isVisible('#cover') && /Pass the phone to Player 2/.test(await page.textContent('#cv-title')), '2 players: the pass cover as before');

    // 320 x 568, light and dark.
    await page.goto(BASE + 'credits.html');
    await page.evaluate(() => { localStorage.removeItem('og.seabattle.v1'); localStorage.setItem('og.seabattle.settings', JSON.stringify({ mode: 'classic', opp: 'cpu', cpu: 'sharp' })); });
    await page.setViewportSize({ width: 320, height: 568 });
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(GAME);
      await page.waitForSelector('#chooser');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      check(wide <= 320, `320 ${scheme}: chooser fits (${wide} px)`);
      await page.screenshot({ path: path.join(SHOTS, `cpu-chooser-320-${scheme}.png`) });
      await page.click('#start'); await page.click('#random'); await page.click('#ready');
      await page.waitForSelector('.sea-target');
      const w3 = await page.evaluate(() => document.documentElement.scrollWidth);
      check(w3 <= 320, `320 ${scheme}: battle fits (${w3} px)`);
      const cell = await page.$eval('.sea-target .cell', (e) => e.getBoundingClientRect().width);
      check(cell >= 24, `320 ${scheme}: target squares ${Math.round(cell)} px`);
      await page.screenshot({ path: path.join(SHOTS, `cpu-battle-320-${scheme}.png`), fullPage: true });
      await page.goto(BASE + 'credits.html');
      await page.evaluate(() => localStorage.removeItem('og.seabattle.v1'));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto(GAME);
    await page.click('#start'); await page.click('#random'); await page.click('#ready');
    await page.waitForSelector('.sea-target');
    await page.screenshot({ path: path.join(SHOTS, 'cpu-battle-390-dark.png'), fullPage: true });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });

    // No outside requests; offline once the service worker has the game.
    const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:'));
    check(outside.length === 0, 'no outside requests' + (outside.length ? ': ' + outside.slice(0, 3) : ''));
    await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    let ok = false;
    try {
      await page.goto(GAME);
      await page.waitForSelector('#cover', { state: 'visible', timeout: 6000 });
      ok = await page.evaluate(() => !!window.SeaBattleBot && !!window.SeaBattleUI.cpuTurn);
    } catch (e) { /* reported */ }
    check(ok, 'offline: the game and the computer player load');
    if (ok) {
      await reveal();
      s = await save();
      await tap([...Array(100).keys()].find((i) => !s.shots[0].includes(i)));
      await yourTurn();
      check((await save()).shots[1].length === s.shots[1].length + 1, 'offline: the computer fires');
    }
    await context.setOffline(false);
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    check(false, 'run: ' + e.stack);
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(failures ? failures + ' FAILED' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})();

// Browser test for Pip Atlas (flip-and-draw map game). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipatlas.js [outDir]
// Plays whole games by tapping like a person: pick the land, tap the map, Turn / Flip, tap the spot, Draw it here.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const A = require('../games/pipatlas/logic/game.js');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipatlas');
const PORT = freePortSync();
const SUB = '/' + path.basename(ROOT) + '/';
const BASE = `http://127.0.0.1:${PORT}${SUB}`;
const GAME = BASE + 'games/pipatlas/';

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
    const c = await browser.newContext(Object.assign({ viewport: { width, height: width === 320 ? 640 : 844 }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    c.on('request', (r) => requested.add(r.url()));
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('dialog', (d) => d.accept());
    return { c, p };
  }
  const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('og.pipatlas.v1')));
  const shot = (p, name) => p.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
  const visible = (p, sel) => p.isVisible(sel);

  // Tap a map cell (x, y) on the play map.
  async function tapCell(p, x, y) {
    const box = await p.locator('#pmap').boundingBox(), W = 11 * 22 + 12, k = box.width / W;
    await p.mouse.click(box.x + (6 + x * 22 + 11) * k, box.y + (6 + y * 22 + 11) * k);
  }
  // Draw the current card like a person: a spot from the casual bot's rules (here: first spot that fits, by a seed).
  async function drawOne(p, pick) {
    const G = await save(p), off = A.offer(G, G.turn), g = A.grid(G, G.turn);
    const land = off.lands[pick % off.lands.length];
    const spots = A.spots(g, off.cells);
    const sp = spots[(pick * 7) % spots.length];
    await p.click(`#p-lands [data-land="${land}"]`);
    // the land is picked; a tap on the map starts the place step
    await tapCell(p, 5, 5);
    for (let i = 0; i < sp.rot; i++) await p.click('#b-turn');
    if (sp.flip) await p.click('#b-flip');
    const h = A.hold(sp.cells);
    await tapCell(p, sp.x + h[0], sp.y + h[1]);
    const dis = await p.isDisabled('#b-draw');
    if (dis) return false;
    await p.click('#b-draw');
    return true;
  }
  // Start a solo game. A random code can open on a mole card (about 1 game in 5): tap on past it, as a player does.
  async function startGame(p) {
    await p.click('#b-start');
    for (let i = 0; i < 4 && (await save(p)).phase === 'mole'; i++) await p.click('#b-mole');
  }
  async function startPlay(p) {
    await startGame(p);
    await p.waitForSelector('#v-play:not([hidden])', { timeout: 8000 }).catch(() => {});
  }
  let moleSeen = false;
  // Play on until the phase changes away from card / hand / mole, or the game ends.
  async function playSeason(p, seed) {
    let n = 0;
    for (let guard = 0; guard < 60; guard++) {
      const G = await save(p);
      if (G.phase === 'season' || G.phase === 'over') return n;
      if (G.phase === 'mole') {
        if (!moleSeen) { moleSeen = true; check(await visible(p, '#v-mole') && (await p.textContent('#m-alert')).includes(A.CARD[A.card(G)].name), 'a mole card shows where the moles dug'); await p.waitForTimeout(900); await shot(p, 'mole-' + (await p.evaluate(() => innerWidth))); }
        await p.click('#b-mole'); continue;
      }
      if (G.phase === 'hand') { await p.click('#b-hand'); continue; }
      if (!(await drawOne(p, seed + n))) return -1;
      n++;
    }
    return -2;
  }

  // ---- 390: home, setup, a whole solo game ----
  {
    const { c, p } = await ctx(390);
    await p.goto(BASE);
    await p.waitForSelector('a[href$="games/pipatlas/"], [data-id="pipatlas"], a[href*="pipatlas"]', { timeout: 10000 }).catch(() => {});
    check(await p.locator('a[href*="games/pipatlas"]').count() > 0 || (await p.content()).includes('pipatlas'), 'menu lists Pip Atlas');
    await p.goto(GAME);
    await p.waitForSelector('#v-home:not([hidden])');
    check(await p.title() === 'Pip Atlas · Pip Games', 'page title');
    check(await p.getAttribute('html', 'data-theme-only') === 'light', 'light mode only');
    await shot(p, 'home-390');
    await p.click('#b-new');
    check(await visible(p, '#st-1'), 'setup step 1 shows');
    check(await p.locator('#modes [data-mode]').count() === 4, '4 mode cards');
    check(await p.locator('#maps [data-map]').count() === 2, '2 maps');
    await p.click('[data-mode="pass"]');
    check(await visible(p, '#mappers'), 'Pass the phone shows the mappers');
    await shot(p, 'setup-390');
    await p.click('[data-mode="solo"]');
    check(!(await visible(p, '#mappers')), 'solo hides the mappers');
    await p.click('[data-map="A"]');
    const code = await p.textContent('#code-show');
    check(A.codeOk(code), 'a game code shows: ' + code);
    await p.click('#b-deal');
    check(await visible(p, '#st-3') && await p.locator('#dealt .goal').count() === 4, 'step 3 deals 4 goals');
    const deal = A.deal(code);
    check((await p.textContent('#dealt')).includes(A.goalName(deal.goals.A, 'A')), 'the dealt goal A is the code\u2019s');
    check((await p.textContent('#target-line')).includes(String(A.target('A', deal.goals))), 'solo target shows');
    await shot(p, 'goals-390');
    await startPlay(p);
    await p.waitForSelector('#v-play:not([hidden])');
    await shot(p, 'turn-390');
    // the place step
    let G = await save(p);
    const off = A.offer(G, 0);
    await p.click(`#p-lands [data-land="${off.lands[0]}"]`);
    await tapCell(p, 5, 5);
    check(await visible(p, '#p-ctrl') && await visible(p, '#p-mini'), 'a tap on the map starts the place step');
    for (const id of ['#b-turn', '#b-flip', '#b-back', '#b-draw']) {
      const bb = await p.locator(id).boundingBox();
      if (bb) check(bb.height >= 48, id + ' is 48 px or taller (' + Math.round(bb.height) + ')');
    }
    check((await p.locator('#mapbox .ghost').count()) === 1, 'the ghost is on the map');
    await shot(p, 'place-390');
    // drag: the ghost follows the finger
    const box = await p.locator('#pmap').boundingBox(), k = box.width / 254;
    await p.mouse.move(box.x + (6 + 2 * 22 + 11) * k, box.y + (6 + 8 * 22 + 11) * k);
    await p.mouse.down();
    await p.mouse.move(box.x + (6 + 8 * 22 + 11) * k, box.y + (6 + 8 * 22 + 11) * k, { steps: 6 });
    await p.mouse.up();
    const hold = await p.evaluate(() => { const c = document.querySelector('#mapbox .ghost circle'); return c ? +c.getAttribute('cx') : -1; });
    check(Math.abs(hold - (8 * 22 + 11)) < 23 * 2, 'a drag slides the ghost (hold x ' + hold + ')');
    await p.click('#b-back');
    check(await visible(p, '#p-pick'), 'Back returns to the card');
    // keyboard: arrows start and move, R turns, Enter draws
    await p.focus('#mapbox');
    await p.keyboard.press('ArrowRight');
    check(await visible(p, '#p-ctrl'), 'an arrow key starts the place step');
    await p.keyboard.press('Escape');
    check(await visible(p, '#p-pick'), 'Esc goes back');
    // draw one, then undo it
    const before = (await save(p)).maps[0].g;
    check(await drawOne(p, 1), 'first shape drawn');
    G = await save(p);
    check(G.maps[0].g !== before, 'the map changed');
    if (G.phase === 'card') {
      await p.click('#b-undo');
      check((await save(p)).maps[0].g === before, 'Undo takes the draw back');
    }
    // a whole game
    let ok = true;
    for (let s = 0; s < 4; s++) {
      const n = await playSeason(p, s * 11 + 3);
      if (n < 0) { ok = false; break; }
      if (s === 0) {
        check(await visible(p, '#v-season'), 'Spring ends: the season screen');
        check((await p.textContent('#s-banner')).includes('Spring ends'), 'banner says Spring ends');
        const G1 = await save(p), T = A.tally(G1.maps[0].g.split(''), 'A', G1.goals, 0, G1.maps[0].cc);
        await p.waitForTimeout(900);
        check((await p.textContent('#s-sum')).trim() === String(T.total), 'season total is the tally (' + T.total + ')');
        await shot(p, 'season-390');
        await p.click('#s-tally [data-hl="coin"]');
        check(await p.getAttribute('#s-tally [data-hl="coin"]', 'aria-pressed') === 'true', 'a tally row lights');
      }
      await p.click('#b-season');
    }
    check(ok, 'a whole solo game by taps');
    G = await save(p);
    check(G.phase === 'over' && await visible(p, '#v-final'), 'final score shows');
    const tot = A.total(G, 0);
    check((await p.textContent('#f-total')).trim() === String(tot), 'final total ' + tot);
    check((await p.textContent('#f-top')).includes(A.rank(tot)), 'rank shows');
    check((await p.textContent('#f-top')).includes('Solo target ' + G.target), 'target line shows');
    await shot(p, 'final-390');
    const st = await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('og.stats.v1') || 'null'); return a && a.games.pipatlas; });
    check(st && st.played === 1, 'Stats.record counted the game');
    check(st && st.won === (tot >= G.target ? 1 : 0), 'a win only when the target is beaten');
    const link = await p.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
    if (tot >= G.target) check(link && link.stamps && link.stamps.pipatlas, 'Passport stamp on the first win');
    await p.click('#f-home');
    check(await visible(p, '#v-home') && (await p.textContent('#bests')).includes('Green Vale'), 'home lists the best');
    await c.close();
  }

  // ---- 320: the same screens fit ----
  {
    const { c, p } = await ctx(320);
    await p.goto(GAME);
    await p.click('#b-new');
    await shot(p, 'setup-320');
    await p.click('[data-mode="solo"]');
    await p.click('[data-map="B"]');
    await p.click('#b-deal');
    await startPlay(p);
    await p.waitForSelector('#v-play:not([hidden])');
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    check(wide <= 320, 'no side scroll at 320 (' + wide + ')');
    await shot(p, 'turn-320');
    const G = await save(p), off = A.offer(G, 0);
    await p.click(`#p-lands [data-land="${off.lands[0]}"]`);
    await tapCell(p, 4, 4);
    await shot(p, 'place-320');
    const bb = await p.locator('#b-draw').boundingBox();
    check(bb && bb.height >= 48 && bb.y + bb.height <= 640 + 200, 'Draw it here is big and near the map');
    check(await p.evaluate(() => document.documentElement.scrollWidth) <= 320, 'place step: no side scroll at 320');
    const cell = await p.locator('#pmap').boundingBox();
    check(cell.width / 11 >= 24, 'a cell is about 26 px at 320 (' + (cell.width / 11).toFixed(1) + ')');
    // reload: the game comes back
    await p.reload();
    await p.waitForSelector('#v-home:not([hidden])');
    check(await visible(p, '#b-cont'), 'Continue after a reload');
    await p.click('#b-cont');
    check(await visible(p, '#v-play'), 'Continue opens the map');
    await c.close();
  }

  // ---- Pass the phone: 2 mappers, hand screens, a season with 2 tallies ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="pass"]');
    await p.click('#b-add');
    await p.fill('#name-in', 'Cy');
    await p.click('#name-ok');
    check((await p.textContent('#names')).includes('Cy'), 'a mapper added');
    await p.click('#b-deal');
    await startGame(p);
    let G = await save(p);
    check(G.mode === 'pass' && G.maps.length === 3, '3 maps');
    check(await visible(p, '#v-hand') && (await p.textContent('#hand-h')).includes(G.names[0]), 'hand the phone to the first mapper');
    await p.click('#b-hand');
    check((await p.textContent('#p-status')).includes(G.names[0] + '\u2019s map'), 'status names whose map');
    await drawOne(p, 2);
    G = await save(p);
    check(G.phase === 'hand' && G.turn === 1, 'then hand it to the second mapper');
    await shot(p, 'hand-390');
    const n = await playSeason(p, 5);
    check(n > 0 && await visible(p, '#v-season'), 'a season of pass the phone');
    check(await p.locator('#s-tabs [data-sp]').count() === 3, 'season tabs for each mapper');
    await p.click('#s-tabs [data-sp="1"]');
    check(await p.getAttribute('#s-tabs [data-sp="1"]', 'aria-pressed') === 'true', 'a tab shows another mapper');
    await c.close();
  }

  // ---- Host and Player: the same code deals the same cards ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.click('#b-new');
    await p.click('[data-mode="host"]');
    const code = await p.textContent('#code-show');
    await p.click('#b-deal');
    await p.click('#b-start');
    check(await visible(p, '#v-host') && (await p.textContent('#h-code')) === code, 'host shows the code');
    const deal = A.deal(code);
    check((await p.textContent('#h-card')).includes(A.CARD[deal.seasons[0][0]].name), 'host shows the first card');
    await p.click('#h-next');
    check((await p.textContent('#h-card')).includes(A.CARD[deal.seasons[0][1]].name), 'Flip next card shows the second');
    await p.click('#h-back');
    check((await p.textContent('#h-card')).includes(A.CARD[deal.seasons[0][0]].name), 'Back one goes back');
    await shot(p, 'host-390');
    for (let i = 0; i < 60; i++) {
      const G = await save(p);
      if (G.phase === 'over') break;
      await p.click('#h-next');
    }
    check((await save(p)).phase === 'over' && (await p.textContent('#f-top')).includes('The atlas is done'), 'host flips to the end');
    // a player phone types the code
    const pl = await c.newPage();
    pl.on('pageerror', (e) => errors.push(String(e)));
    await pl.goto(GAME);
    await pl.click('#b-new');
    await pl.click('[data-mode="player"]');
    check(await pl.isDisabled('#b-deal'), 'Player: Next waits for a code');
    await pl.fill('#code-in', code.slice(4));
    await pl.click('#b-deal');
    await pl.click('#b-start');
    const G = await save(pl);
    check(G.mode === 'player' && G.code === code && JSON.stringify(G.seasons) === JSON.stringify(deal.seasons), 'player gets the host\u2019s cards');
    await c.close();
  }

  // ---- reduced motion, today's map ----
  {
    const { c, p } = await ctx(390, { reducedMotion: 'reduce' });
    await p.goto(GAME + '?daily');
    await p.waitForSelector('#st-3:not([hidden])', { timeout: 5000 }).catch(() => {});
    check(await visible(p, '#st-3') && (await p.textContent('#goals-intro')).includes('Today'), '?daily opens today\u2019s map');
    await startPlay(p);
    check(await drawOne(p, 0), 'reduced motion: a draw still works');
    await c.close();
  }

  // ---- offline ----
  {
    const { c, p } = await ctx(390);
    await p.goto(GAME);
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await p.waitForTimeout(1500);
    await p.reload();
    await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
    await c.setOffline(true);
    await p.reload();
    await p.waitForSelector('#v-home:not([hidden])', { timeout: 8000 }).catch(() => {});
    check(await visible(p, '#v-home'), 'plays offline');
    await p.click('#b-new');
    await p.click('#b-deal');
    await startPlay(p);
    check(await visible(p, '#v-play'), 'offline: a game starts');
    await c.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill(); server = null;
  console.log(`e2e-pipatlas: ${failures ? failures + ' FAIL' : 'all pass'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

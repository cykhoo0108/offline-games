// Browser test for Linked games Phase 7.1 (v1.234.0, offline-apps-design/linked-games/phase7-1/NOTES.md), gated modes in
// adventure games. At 390 and 320, light (all three games are light only): Pip Swap Calm Swap locked on a won level (the
// card says its task, nothing starts), open after a World 2 boss (a Calm game: the moves box counts up, no stars, a win
// leaves the best as it was and records no Stats game); Pip Climb Echo Tower locked on the cover, open after a Level 2 win
// (5 fights, the gift pick, the map says Echo Tower, no restarts, a give-up ends with 0 of 5 and no Pips, the week's
// best kept); Pip Rails Long Trip locked on the world card, open after 4 quests on 2 worlds (leg 1 on Day, Leg 2: Night,
// the trip score); the Collection's Gated modes block shows 6. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-link71.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link71');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const ONLY = process.env.E2E_ONLY || '';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8650-8674').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60 }, x || {}));
const SWAP = (best) => JSON.stringify({ v: 2, best, open: {}, hint: true, tries: 0 });

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(300); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      // a game page saves on its way out: seed from a blank page so nothing writes over it
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate((o) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o); };
      await go(BASE);

      if (!ONLY || ONLY === 'swap') {
        // 1. Pip Swap: level 1 won, no World 2 boss: Calm locked
        await seed({ 'og.link.v1': LINK(), 'og.pipswap.v1': SWAP({ 1: { st: 1, sc: 500 } }) });
        await go(BASE + 'games/pipswap/?seed=7');
        await page.waitForFunction(() => window.__pipswap);
        await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]');
        await page.waitForSelector('#lcard:not([hidden])');
        check(await page.locator('#lc-calm.lk[aria-disabled="true"]').count() === 1, tag + ': Pip Swap: Calm locked on a won level');
        check(/beat a World 2 boss/.test(await page.textContent('#lc-calm-lk')), tag + ': Pip Swap: the card says the task');
        await shot(page, 'after-swap-locked-' + W, '#lcard');
        await page.click('#lc-calm', { force: true });
        await sleep(200);
        check(await page.isVisible('#lcard') && !(await page.isVisible('#v-play')), tag + ': Pip Swap: a tap on a locked Calm starts nothing');
        await page.click('.node[data-lv="2"]').catch(() => {});
        await sleep(300);
        check(await page.locator('#lc-calm').count() === 0, tag + ': Pip Swap: no Calm on a level not won yet');

        // 2. A World 2 boss beaten (own route, Linked games off): a Calm game
        await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.pipswap.v1': SWAP({ 1: { st: 1, sc: 500 }, 143: { st: 2, sc: 900 } }) });
        await go(BASE + 'games/pipswap/?seed=7');
        await page.waitForFunction(() => window.__pipswap);
        await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]');
        await page.waitForSelector('#lcard:not([hidden])');
        check(await page.locator('#lc-calm:not(.lk)').count() === 1 && await page.locator('#lc-calm-lk').count() === 0, tag + ': Pip Swap: Calm open by its own route (Linked games off)');
        await shot(page, 'after-swap-card-' + W, '#lcard');
        await page.click('#lc-calm');
        await page.waitForSelector('#v-play:not([hidden])');
        const st0 = await page.evaluate(() => window.__pipswap.state());
        check(st0.calm === 1 && st0.id === 1, tag + ': Pip Swap: a Calm game of level 1');
        check(await page.evaluate(() => document.getElementById('v-play').classList.contains('calmplay')) && (await page.textContent('#moves')) === '0' && /used/.test(await page.textContent('.moves span')), tag + ': Pip Swap: the moves box counts moves used');
        check((await page.textContent('#mst')).trim() === '' && /no stars/.test(await page.textContent('#stline')), tag + ': Pip Swap: no star marks');
        const M = st0.moves;
        for (let n = 0; n < 200; n++) {
          const s = await page.evaluate(() => window.__pipswap.state()); if (s.over) break;
          const h = await page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
          if (!h) break;
          await page.focus('#grid .cell[data-i="' + h[0] + '"]'); await page.keyboard.press('Space');
          await page.keyboard.press(h[1] - h[0] === 1 ? 'ArrowRight' : h[1] - h[0] === -1 ? 'ArrowLeft' : h[1] - h[0] === 8 ? 'ArrowDown' : 'ArrowUp');
          await page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: 8000 });
          if (n === 2) { const m2 = await page.evaluate(() => window.__pipswap.state()); check(m2.moves === M && +(await page.textContent('#moves')) === m2.used, tag + ': Pip Swap: moves never go down; the box shows ' + m2.used); }
        }
        await page.waitForSelector('#overlay.show', { timeout: 6000 }).catch(() => {});
        const st1 = await page.evaluate(() => window.__pipswap.state());
        check(st1.over === 'won' && st1.stars === 0 && st1.finish === 0, tag + ': Pip Swap: Calm won, no stars, no sewing finish');
        check((await page.textContent('#ov-title')) === 'Calm done' && /finished in \d+ moves?/.test(await page.textContent('#ov-text')) && await page.isHidden('#ov-next'), tag + ': Pip Swap: the Calm panel');
        await shot(page, 'after-swap-done-' + W, '#overlay .panel, #overlay > div');
        const sv = await get('og.pipswap.v1'), sts = await get('og.stats.v1');
        check(sv.best[1].st === 1 && sv.best[1].sc === 500, tag + ': Pip Swap: the best stays as it was');
        check(!sts || !sts.games || !sts.games.pipswap || !sts.games.pipswap.played, tag + ': Pip Swap: no Stats game');
        await page.click('#ov-again');
        await sleep(300);
        const st2 = await page.evaluate(() => window.__pipswap.state());
        check(st2.calm === 1 && !st2.over && st2.used === 0, tag + ': Pip Swap: Again is Calm again');
        check(await wide(), tag + ': Pip Swap: no sideways scroll');
      }

      if (!ONLY || ONLY === 'echo') {
        // 3. Pip Climb, fresh: Echo Tower locked
        await seed({ 'og.link.v1': LINK(), 'og.dice.tut.v1': '1', 'og.dice.level.v1': JSON.stringify({ won: 1, pick: 1 }) });
        await go(BASE + 'games/dice/');
        await page.waitForSelector('#echo-box');
        check(await page.locator('#echo-box.lk').count() === 1 && /Level 2/.test(await page.textContent('#echo-box')), tag + ': Pip Climb: Echo Tower locked, its task');
        check(await page.locator('#echo-climb').count() === 0, tag + ': Pip Climb: no Climb button while locked');
        await shot(page, 'after-echo-locked-' + W, '#echo-box');

        // 4. A Level 2 win (own route, Linked games off): open, climb
        await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.dice.tut.v1': '1', 'og.dice.level.v1': JSON.stringify({ won: 2, pick: 2 }) });
        await go(BASE + 'games/dice/');
        await page.waitForSelector('#echo-climb');
        check(await page.locator('#echo-box .echo-ladder li').count() === 5 && /Best this week: 0 of 5/.test(await page.textContent('#echo-best')), tag + ': Pip Climb: 5 fights, best 0 of 5');
        await shot(page, 'after-echo-cover-' + W, '#echo-box');
        check(/0<\/b> of 51 Pip Town pieces/.test(await page.innerHTML('#mastery-sub')), tag + ': Pip Climb: Mastery still counts 51 pieces (the tower is a mode, not a piece)');
        await page.click('#echo-climb');
        await sleep(400);
        const r0 = await page.evaluate(() => window.__dice.get());
        check(r0 && r0.echo && r0.level === 1 && !r0.tree && !r0.thr && r0.phase === 'reward', tag + ': Pip Climb: an Echo run, Level 1, no tree, no threats, a gift pick first');
        await page.click('#picks .pick >> nth=0');
        await page.click('#take');
        await page.waitForSelector('#map.on');
        check(/Echo Tower/.test(await page.textContent('#fmap')) && await page.locator('#fmap .node').count() === 2, tag + ': Pip Climb: the map says Echo Tower, 2 rooms on floor 1');
        await shot(page, 'after-echo-map-' + W, '#map');
        if (await page.isVisible('#go')) await page.click('#go'); else await page.click('#fmap .node.can');
        await page.waitForSelector('#fight.on');
        await page.click('#pause');
        await sleep(200);
        check(await page.isDisabled('#pz-turn') || await page.isHidden('#pz-restart'), tag + ': Pip Climb: no restarts in the tower');
        await page.click('#pz-resign'); await page.click('#pz-ryes');
        await page.waitForSelector('#over.on');
        check(/Echo Tower/.test(await page.textContent('#ov-banner')) && (await page.textContent('#ov-score')) === '0 of 5', tag + ': Pip Climb: the end says Echo Tower, 0 of 5');
        check(/No Pips/.test(await page.textContent('#ov-pips')) && await page.isVisible('#ov-echo') && await page.isHidden('#ov-retrybox'), tag + ': Pip Climb: no Pips, Climb again, no retry');
        await shot(page, 'after-echo-over-' + W, '#over');
        const ec = await get('og.dice.echo.v1'), meta = await get('og.dice.meta.v1'), sts = await get('og.stats.v1');
        check(ec && ec.tries === 1 && ec.best === 0, tag + ': Pip Climb: the week record kept (1 try)');
        check(!sts || !sts.games || !sts.games.dice || !sts.games.dice.played, tag + ': Pip Climb: no Stats run');
        check(!meta || !meta.pips, tag + ': Pip Climb: no Pips paid');
        check(await wide(), tag + ': Pip Climb: no sideways scroll');
      }

      if (!ONLY || ONLY === 'trip') {
        const solo = async () => {
          await page.waitForSelector('#v-home:not([hidden])');
          await page.click('#b-new');
          if (await page.isVisible('#ask.show')) await page.click('#ask-yes');
          await page.waitForSelector('#st-role:not([hidden])');
          await page.click('#st-role .car-dot[data-dot="2"]'); await page.click('#b-role');
          await page.waitForSelector('#st-map:not([hidden])');
          await page.click('#st-map .car-dot[data-dot="0"]');
          await sleep(200);
        };
        const playOut = () => page.evaluate(() => {
          const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
          while (S.phase !== 'over') {
            while (S.phase === 'play') { R.hostFlip(H).forEach((x) => R.pick(S, x)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
            if (S.phase === 'roundEnd') U.sheetGo();
          }
          return { n: R.finalScore(S, true).total, map: U.G.map, trip: U.G.trip };
        });
        // 6. Pip Rails: 4 quests on 1 world only: Long Trip locked (Solo), hidden for a Player
        await seed({ 'og.link.v1': LINK(), 'og.piprails.quests.v1': JSON.stringify({ my: { s1: 1, lm: 1, s2: 1, fl: 1 } }) });
        await go(BASE + 'games/piprails/');
        await solo();
        check(await page.isVisible('#trip-pick') && await page.locator('#trip-pick .tripb.lk').count() === 1 && /1 of 2/.test(await page.textContent('#trip-line')), tag + ': Pip Rails: Long Trip locked, 1 of 2');
        await shot(page, 'after-trip-locked-' + W, '#st-map');
        await page.click('#trip-pick [data-trip]', { force: true });
        check(await page.getAttribute('#trip-pick [data-trip]', 'aria-pressed') === 'false', tag + ': Pip Rails: a tap on a locked Long Trip does not pick it');
        await page.click('#b-map-back');
        await page.click('#st-role .car-dot[data-dot="0"]'); await page.click('#b-role');
        await page.waitForSelector('#st-map:not([hidden])');
        check(await page.isHidden('#trip-pick'), tag + ': Pip Rails: no Long Trip for a Player phone');

        // 7. 4 quests on 2 worlds (own route, Linked games off): a Long Trip on Malaysia, Day then Night
        await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.piprails.quests.v1': JSON.stringify({ my: { s1: 1, lm: 1, s2: 1, fl: 1 }, wilds: { s1: 1, fl: 1, s2: 1, ln: 1 } }) });
        await go(BASE + 'games/piprails/');
        await solo();
        check(await page.locator('#trip-pick .tripb:not(.lk)').count() === 1, tag + ': Pip Rails: Long Trip open by its own route');
        await page.click('#trip-pick [data-trip]');
        check(await page.getAttribute('#trip-pick [data-trip]', 'aria-pressed') === 'true' && /trip/.test(await page.textContent('#b-map')), tag + ': Pip Rails: Long Trip picked');
        await shot(page, 'after-trip-pick-' + W, '#st-map');
        await page.click('#b-map'); await page.click('[data-pen="blue"]'); await page.click('[data-goals="off"]');
        check(/Long Trip/.test(await page.textContent('#picked')), tag + ': Pip Rails: the summary says Long Trip');
        await page.click('#b-start');
        await page.waitForSelector('#v-play:not([hidden])');
        const l1 = await playOut();
        await page.waitForSelector('#v-end:not([hidden])');
        check(l1.map === 'my' && l1.trip && l1.trip.leg === 1, tag + ': Pip Rails: leg 1 on Malaysia Day');
        check(await page.isVisible('#b-leg2') && (await page.textContent('#end-h')) === 'Leg 1 done: ' + l1.n, tag + ': Pip Rails: leg 1 done, Leg 2: Night');
        await shot(page, 'after-trip-leg1-' + W, '#end-trip');
        await page.click('#b-leg2');
        await page.waitForSelector('#v-play:not([hidden])');
        const l2 = await playOut();
        await page.waitForSelector('#v-end:not([hidden])');
        check(l2.map === 'myb' && l2.trip.leg === 2 && l2.trip.s[0] === l1.n, tag + ': Pip Rails: leg 2 on Malaysia Night, leg 1 kept');
        check((await page.textContent('#trip-total')) === 'Trip: ' + (l1.n + l2.n), tag + ': Pip Rails: the trip score ' + (l1.n + l2.n));
        await shot(page, 'after-trip-done-' + W, '#end-trip');
        const tr = await get('og.piprails.trip.v1'), so = await get('og.piprails.solo.v1');
        check(tr && tr.worlds.my.n === 1 && tr.worlds.my.best === l1.n + l2.n, tag + ': Pip Rails: the trip best is kept');
        check(so && so.maps.my.n === 1 && so.maps.myb.n === 1, tag + ': Pip Rails: each leg is a Solo game too');
        check(await wide(), tag + ': Pip Rails: no sideways scroll');
      }

      if (!ONLY || ONLY === 'collect') {
        // 5. The Collection: Gated modes shows 6, Calm Swap ready
        await seed({ 'og.link.v1': LINK(), 'og.pipswap.v1': SWAP({ 144: { st: 1, sc: 1 } }) });
        await go(BASE + 'passport/#collection');
        await page.click('#cl-filt [data-f="modes"]');
        await sleep(300);
        check(/Gated modes/.test(await page.textContent('#cl-list')) && await page.locator('#cl-list .cl-tile[data-id*=".mode."]:not([data-id$=".early"])').count() === 7, tag + ": Collection: Gated modes has 7 tiles (v1.238.0 + Red & Black)");
        check(await page.locator('.cl-tile[data-id="pipswap.mode.calm"]').count() >= 1, tag + ': Collection: Calm Swap tile');
        check(await page.locator('.cl-tile[data-id="dice.mode.echo"]').count() >= 1 && await page.locator('.cl-tile[data-id="piprails.mode.trip"]').count() >= 1, tag + ': Collection: Echo Tower and Long Trip tiles');
        check(await page.locator('.cl-tile.ready[data-id="pipswap.mode.calm"]').count() >= 1, tag + ': Collection: Calm Swap is Ready');
        await shot(page, 'after-collection-' + W, '#cl-list');
        check(await wide(), tag + ': Collection no sideways scroll');
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link71: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();

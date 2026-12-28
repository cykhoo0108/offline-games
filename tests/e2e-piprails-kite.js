// Browser test for Pip Rails Kite Coast (v1.238.0, Linked games Phase 7.2, offline-apps-design/linked-games/phase7-2/kite/NOTES.md).
// At 390x844 and 320x568, light (Pip Rails is light only): the 6th world card; Kite Coast Day locked for Solo and Host +
// Play with its line (16 solo quests in all, 0 of 16, or 40 Pennies), open for Host only and a Player phone; open by its
// own route with Linked games Off; Night locked until 4 Kite Coast quests; a Solo game on Day draws the 2 wind lanes
// with 4 kites, the bonus panel and the line score pay +2 a lane square, the Library and the (?) help say so; a full
// game ends with a band and saves the world's quests; Night draws at night with the lanes. No sideways scroll, 0
// outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8719] node tests/e2e-piprails-kite.js [outDir] [shotsDir]
'use strict';
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piprails-kite');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const KITE = 5;   // the carousel dot of Kite Coast (R.MAP_IDS)

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8719').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 0, life: 0 }, x || {}));
const ALL8 = { s1: 1, lm: 1, s2: 1, fl: 1, jn: 1, mr: 1, ln: 1, hd: 1 };
const Q16 = { my: ALL8, wilds: { s1: 1, fl: 1, s2: 1, ln: 1, lm: 1, jn: 1, mr: 1, hd: 1 } };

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
  const shotOf = async (page, name, sel) => { if (!SHOTS) return; await sleep(300); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  try {
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const shot = (n, sel) => shotOf(page, n + '-' + W, sel);
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate((o) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o); };
      // New game: a role (dot n of player, hostplay, solo, host), then the Kite Coast card, and a side
      const toKite = async (role, side) => {
        await page.waitForSelector('#v-home:not([hidden])');
        await page.click('#b-new');
        if (await page.isVisible('#ask.show')) await page.click('#ask-yes');
        await page.waitForSelector('#st-role:not([hidden])');
        await page.click('#st-role .car-dot[data-dot="' + ['player', 'hostplay', 'solo', 'host'].indexOf(role) + '"]'); await page.click('#b-role');
        await page.waitForSelector('#st-map:not([hidden])');
        await page.click('#st-map .car-dot[data-dot="' + KITE + '"]');
        await sleep(250);
        if (side === 'B') { await page.click('#side-pick [data-side="B"]', { force: true }); await sleep(150); }
      };
      const lockState = () => page.evaluate(() => ({ dis: document.getElementById('b-map').disabled, btn: document.getElementById('b-map').textContent,
        say: (document.getElementById('map-lock') || {}).textContent || '', card: !!document.querySelector('#maps [data-map="kite"].locked, [data-map="kite"].locked') }));

      // 1. Linked games on, no quests: Kite Coast Day locked for Solo and Host + Play, with its line
      await seed({ 'og.link.v1': LINK() });
      await go(BASE + 'games/piprails/');
      await toKite('solo');
      const n6 = await page.locator('#st-map .car-dot').count();
      check(n6 === 6, tag + ': 6 worlds in the carousel (' + n6 + ')');
      check(/Kite Coast/.test(await page.textContent('#car-map')) && /Wind lanes/.test(await page.textContent('#car-map')), tag + ': the Kite Coast card names its rule');
      let L = await lockState();
      check(L.dis && L.btn === 'Locked' && /Kite Coast Day: 16 solo quests in all, 0 of 16\. Or 40 Pennies in the Passport\./.test(L.say) && L.card, tag + ': Solo: Day locked with its line ' + JSON.stringify(L));
      await shot('after-kite-locked', '#st-map');
      await page.click('#b-map', { force: true }); await sleep(150);
      check(await page.isVisible('#st-map') && !(await page.isVisible('#st-pen')), tag + ': a tap on a locked Choose starts nothing');
      await page.click('#b-map-back');
      await page.click('#st-role .car-dot[data-dot="1"]'); await page.click('#b-role');
      await page.waitForSelector('#st-map:not([hidden])');
      await page.click('#st-map .car-dot[data-dot="' + KITE + '"]'); await sleep(200);
      L = await lockState();
      check(L.dis && /0 of 16/.test(L.say), tag + ': Host + Play: Day locked too');
      // Host only opens every map; a Player phone can draw any map
      for (const r of [3, 0]) {
        await page.click('#b-map-back');
        await page.click('#st-role .car-dot[data-dot="' + r + '"]'); await page.click('#b-role');
        await page.waitForSelector('#st-map:not([hidden])');
        await page.click('#st-map .car-dot[data-dot="' + KITE + '"]'); await sleep(200);
        L = await lockState();
        check(!L.dis && !/Locked/.test(L.btn), tag + ': ' + (r ? 'Host only' : 'Player') + ': Kite Coast open ' + JSON.stringify(L));
      }
      await page.click('#b-map');
      check(await page.isVisible('#st-pen'), tag + ': Player: Kite Coast can be chosen');
      check(await wide(), tag + ': setup: no sideways scroll');

      // 2. Linked games Off, 16 quests (own route): Day open, Night locked until 4 Kite Coast quests
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.piprails.quests.v1': JSON.stringify(Q16) });
      await go(BASE + 'games/piprails/');
      await toKite('solo');
      L = await lockState();
      check(!L.dis, tag + ': Linked games Off: Day open by 16 quests ' + JSON.stringify(L));
      await page.click('#side-pick [data-side="B"]', { force: true }); await sleep(150);
      L = await lockState();
      check(L.dis && /Kite Coast Night: 4 solo quests on Kite Coast, 0 of 4/.test(L.say), tag + ': Night locked: 0 of 4 ' + JSON.stringify(L));
      await page.click('#side-pick [data-side="A"]', { force: true }); await sleep(150);

      // 3. A Solo game on Day: the wind lanes, the bonus, the Library and help
      const how = await page.evaluate(() => { const b = document.querySelector('[data-help="kite"]'); return b ? b.textContent : ''; });
      check(/How Wind lanes works/.test(how), tag + ': the (?) bar: How Wind lanes works');
      await page.click('[data-help="kite"]');
      await page.waitForSelector('#whelp.show, #whelp:not([hidden])');
      const wh = await page.textContent('#whelp-body');
      check(/wind lanes/i.test(wh) && /\+2/.test(wh) && /3 squares: \+6/.test(await page.innerHTML('#whelp-body')), tag + ': the help sheet: how it works, +2 a square, the example');
      await shot('after-kite-help', '#whelp .sheet, #whelp');
      await page.click('#whelp-x');
      await page.click('#b-map');
      await page.click('[data-pen="blue"]'); await page.click('[data-goals="off"]');
      await page.click('#b-start');
      await page.waitForSelector('#v-play:not([hidden])');
      const art = await page.evaluate(() => ({ lanes: document.querySelectorAll('#map .lane').length, kites: document.querySelectorAll('#map .wkite').length, map: window.RailsUI.G.map }));
      check(art.map === 'kite' && art.lanes === 2 && art.kites === 4, tag + ': Day map: 2 wind lanes, 4 kites ' + JSON.stringify(art));
      // a lane stretch: blue's start sits on a lane (6,8); draw its lane link and read the bonus row
      const lane = await page.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, S = U.G.sheet, MAP = R.MAP;
        const st = MAP.starts.blue, ls = MAP.adj[st].map((id) => MAP.links[id]).filter((l) => R.laneSquares(l) > 0);
        if (!ls.length) return { none: true };
        S.lines[0] = [ls[0].id]; U.renderPlay();
        const row = document.querySelector('#p-bonus [data-hl="bonus"]');
        return { sq: R.laneSquares(ls[0]), bonus: R.lineScore(S.lines[0]).bonus, row: row ? row.textContent : '', pts: row ? +row.querySelector('b').textContent : -1 };
      });
      check(!lane.none && lane.bonus === 2 * lane.sq && lane.pts === lane.bonus && /Wind lanes/.test(lane.row), tag + ': a lane stretch pays +2 a square in the bonus panel ' + JSON.stringify(lane));
      await page.click('#p-bonus [data-hl="bonus"]');
      check(/Wind lanes: \d+ squares? along the wind lanes, \d+ points\./.test(await page.textContent('#p-cap')), tag + ': a tap on the row says it in words');
      await page.click('#p-bonus [data-hl="bonus"]');
      await page.$eval('#mapbox', (e) => e.scrollIntoView());
      await shot('after-kite-play', '#v-play');
      check(await wide(), tag + ': play: no sideways scroll');
      const key = await page.evaluate(() => window.RailsUI.keyHTML());
      check(/Wind lane/.test(key) && /Shell/.test(key) && /Old Lighthouse/.test(key) && /Kite Harbour/.test(key), tag + ': the Library key names the wind lane, shapes, landmarks and hub');
      // play it out: the end screen has a band, and the world's quests are saved
      const end = await page.evaluate(() => {
        const U = window.RailsUI, R = window.Rails, S = U.G.sheet, H = U.G.host;
        S.lines[0] = [];
        while (S.phase !== 'over') {
          while (S.phase === 'play') { R.hostFlip(H).forEach((x) => R.pick(S, x)); while (S.card) { const m = R.moves(S); if (m.length) R.draw(S, m[0].link); else R.skip(S); } }
          if (S.phase === 'roundEnd') U.sheetGo();
        }
        return { n: R.finalScore(S, true).total };
      });
      await page.waitForSelector('#v-end:not([hidden])');
      const band = await page.textContent('#v-end');
      check(/Last stop|Back on track|Nearly there|Well run|Smooth ride|Rail master/.test(band), tag + ': the end screen gives a band (' + end.n + ')');
      await shot('after-kite-end', '#v-end');
      const so = await get('og.piprails.solo.v1');
      check(so && so.maps.kite && so.maps.kite.n === 1, tag + ': the Solo game is kept on kite');

      // 4. 4 Kite Coast quests: Night open; a Night game draws at night with the lanes
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.piprails.quests.v1': JSON.stringify(Object.assign({ kite: { s1: 1, wd: 1, ln: 1, lm: 1 } }, Q16)) });
      await go(BASE + 'games/piprails/');
      await toKite('solo', 'B');
      L = await lockState();
      check(!L.dis, tag + ': Night open by 4 Kite Coast quests ' + JSON.stringify(L));
      await page.click('#b-map');
      await page.click('[data-pen="green"]'); await page.click('[data-goals="off"]');
      await page.click('#b-start');
      await page.waitForSelector('#v-play:not([hidden])');
      const nt = await page.evaluate(() => ({ map: window.RailsUI.G.map, lanes: document.querySelectorAll('#map .lane').length, kites: document.querySelectorAll('#map .wkite').length, lamps: document.querySelectorAll('#map .lamp').length }));
      check(nt.map === 'kiteb' && nt.lanes === 2 && nt.kites === 4 && nt.lamps > 40, tag + ': Night map: lanes and the night look ' + JSON.stringify(nt));
      await page.$eval('#mapbox', (e) => e.scrollIntoView());
      await shot('after-kite-night', '#v-play');
      check(await wide(), tag + ': night: no sideways scroll');
      await context.close();
    }
  } catch (e) {
    failures++;
    console.log('FAIL thrown: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob):/.test(u));
  check(outside.length === 0, 'no outside requests ' + outside.slice(0, 3).join(' '));
  check(errors.length === 0, 'no page errors ' + errors.slice(0, 3).join(' | '));
  console.log((failures ? 'FAILED' : 'OK') + ': ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();

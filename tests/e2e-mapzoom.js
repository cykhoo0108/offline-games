// Browser test for the map-game Zoom (js/grid-zoom.js with pinch: true) in Gomoku, Hem In, Codewords, Pip Atlas and
// Pip Hatchery (reviews GO-1, HI-2, CW-2, ATLAS-2, HATCH-1). Pip Rails keeps its own Zoom (tests/e2e-piprails-zoom.js).
// At 320 x 568, light (and dark for the games with a dark theme): the Zoom shows because squares are under 44 px;
// zoomed, every square is 44 px or more, the view keeps its place and is never wider than the page; the view scrolls
// to the far corner (the last square fully in view) and all the way back; a tap on a square after a pan acts once,
// a pan and a pinch act never; two fingers spread zoom in and pinch zoom out; the choice is kept on reload; Zoom off
// brings the natural board back. 0 outside requests, no page errors. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-mapzoom.js [outDir]
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || ROOT, 'out-mapzoom');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = (process.env.MAPZOOM_ONLY || '').split(',').filter(Boolean);

let failures = 0, passes = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) passes++; else failures++; }

// Each game: page, how to reach a board (prep), the square CSS, and count(): a number a tap on a square changes.
const GAMES = [
  { id: 'gomoku', dark: true, cell: '#board .pt',
    prep: async (p) => {
      await p.evaluate(() => localStorage.clear());
      await p.reload();
      await p.waitForSelector('#setup.show');
      await p.click('#su-go');
      await p.waitForSelector('#setup:not(.show)', { state: 'attached' });
    },
    count: (p) => p.evaluate(() => window.GomokuUI.st.moves.length * 1000 + (window.GomokuUI.sel + 1)),
    // a free point: the tap picks it (sel changes)
    target: (p) => p.evaluate(() => { const st = window.GomokuUI.st; for (let i = 0; i < 225; i++) if (!st.board[i] && i !== window.GomokuUI.sel) return '#board .pt[data-i="' + i + '"]'; return null; }) },
  { id: 'fence', dark: true, cell: '#board .hx[data-i]',
    prep: async (p) => { await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForSelector('#board .hx'); },
    reprep: async (p) => { if (await p.isVisible('#resume')) await p.click('#resume'); },
    count: (p) => p.evaluate(() => +document.getElementById('board').getAttribute('data-moves')),
    // an open inner hex that is not the runner's: a tap fences it
    target: (p) => p.evaluate(() => { const b = document.getElementById('board'), r = b.getAttribute('data-runner'); const h = [...b.querySelectorAll('.hx[data-i]')].find((e) => e.getAttribute('class') === 'hx' && e.dataset.i !== r && Math.abs(+e.dataset.i - +r) > 2); return '#board .hx[data-i="' + h.dataset.i + '"]'; }) },
  // Expert 13 x 13: squares 23-26 px at 320 (review CW-2); a tap selects a square
  { id: 'codewords', dark: true, cell: '#board .sq',
    prep: async (p) => {
      await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForSelector('#board .sq');
      await p.selectOption('#level', '7'); await sleep(200);
      if (await p.isVisible('#ask-yes')) await p.click('#ask-yes');
      await p.waitForFunction(() => document.querySelectorAll('#board .sq').length === 169);
    },
    reprep: async (p) => { if (await p.isVisible('#resume')) await p.click('#resume'); },
    count: (p) => p.evaluate(() => [...document.querySelectorAll('#board .sq')].findIndex((e) => e.classList.contains('cur'))),
    target: (p) => p.evaluate(() => { const e = [...document.querySelectorAll('#board .sq[data-i]')].filter((e) => !e.classList.contains('cur') && !e.classList.contains('given'))[40]; return '#board .sq[data-i="' + e.dataset.i + '"]'; }) },
  // Pip Atlas, light only: an 11 x 11 map, squares about 25 px at 320 (review ATLAS-2). The two .csz marks are the
  // first and last squares. A tap starts (or moves) the shape; a drag while zoomed only pans.
  { id: 'pipatlas', cell: '#pmap .csz',
    prep: async (p) => {
      await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForSelector('#v-home:not([hidden])');
      await p.click('#b-new'); await p.click('[data-mode="solo"]'); await p.click('[data-map="A"]'); await p.click('#b-deal'); await p.click('#b-start');
      for (let i = 0; i < 4 && await p.isVisible('#b-mole'); i++) await p.click('#b-mole');
      await p.waitForSelector('#v-play:not([hidden])');
      await p.click('#p-lands [data-land]');
      await sleep(100);
    },
    reprep: async (p) => { if (await p.isVisible('#b-cont')) await p.click('#b-cont'); await p.waitForSelector('#v-play:not([hidden])'); await sleep(100); },
    count: (p) => p.evaluate(() => { const P = window.AtlasUI.P; return P.on ? 1000 + P.x * 20 + P.y : 0; }),
    target: async () => '#pmap .csz + .csz',
    after: async (p, check, tag, h) => {
      // placing now: a drag still pans and leaves the shape where it is; a tap moves it
      const c0 = await p.evaluate(() => { const P = window.AtlasUI.P; return [P.on, P.x, P.y].join(); });
      check(c0.startsWith('true'), `${tag} the tap started the place step`);
      check((await p.textContent('#p-hint')).includes('Tap a square'), `${tag} zoomed, the hint says to tap`);
      const v = (await h.look()).view;
      await h.drag(h.cdp, v.x + v.w / 2, v.y + v.h / 2, 70, 50);
      const c1 = await p.evaluate(() => { const P = window.AtlasUI.P; return [P.on, P.x, P.y].join(); });
      check(c1 === c0, `${tag} placing, a drag pans and leaves the shape where it was (${c0} -> ${c1})`);
    } },
  // Pip Hatchery, light only: the park day tour of tests/e2e-piphatchery.js (a path up from the Gate). A tap on the
  // next square adds a tour step. Squares about 26 px at 320 and exits 14-29 px (review HATCH-1).
  { id: 'piphatchery', lazy: true, cell: '#pn-park .cell',
    prep: async (p) => {
      const H = require('../games/piphatchery/piphatchery.js');
      const G = H.newGame({ mode: 'solo', code: 'HATCH-4242', map: 'A' });
      H.pickGoals(G, G.deal.goals.slice(0, 3));
      const s = G.sheets[0];
      s.P = 11;
      [84, 74, 64, 54, 44, 34, 24, 14].forEach((i) => H.layPath(s, i));
      H.buildAt(s, 'h', [52, 53]);
      [13, 12, 2].forEach((i) => H.layPath(s, i));
      G.phase = 'park'; G.r = 1; G.draft = null; G.cur = 0; s.rs = null; H.parkOpen(G);
      await p.evaluate((g) => { localStorage.clear(); localStorage.setItem('og.piphatchery.v1', JSON.stringify({ v: 1, G: g, host: null, seen: null })); }, G);
      await p.reload();
      await p.click('#b-cont');
      await p.click('#dy-tour');
      await p.click('#tab-park');
      await sleep(600);
    },
    reprep: async (p) => { if (await p.isVisible('#b-cont')) await p.click('#b-cont'); await p.click('#dy-tour'); await p.click('#tab-park'); await sleep(600); },
    count: (p) => p.evaluate(() => (window.HatchUI.sel.tour || []).length),
    target: async () => '#pn-park [data-cell="84"]',
    after: async (p, check, tag, h) => {
      const ex = await p.evaluate(() => [...document.querySelectorAll('#pn-park .pexit')].reduce((m, e) => { const b = e.getBoundingClientRect(); return Math.min(m, b.width, b.height); }, 1e9));
      check(ex >= 44, `${tag} zoomed, every exit is ${ex.toFixed(1)} px or more (>= 44)`);
      check((await h.look()).on, `${tag} still zoomed after the map was drawn again`);
    } }
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  async function open(G, scheme, w, h) {
    const ctx = await browser.newContext({ viewport: { width: w || 320, height: h || 568 }, hasTouch: true, isMobile: true, colorScheme: scheme, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(G.id + ': ' + e));
    p.on('dialog', (d) => d.accept());
    if (process.env.MAPZOOM_DEBUG) p.on('console', (m) => console.log('  console: ' + m.text()));
    p.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !r.url().startsWith('data:')) errors.push(G.id + ': outside request ' + r.url()); });
    await p.goto(BASE + 'games/' + G.id + '/');
    if (!G.lazy) await p.waitForSelector('.gz-btn', { state: 'attached' });
    await G.prep(p);
    await sleep(150);
    const cdp = await ctx.newCDPSession(p);
    return { p, ctx, cdp };
  }
  const look = (p, G) => p.evaluate((sel) => {
    const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const cells = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0);
    const view = document.querySelector('.gz-view'), btn = document.querySelector('.gz-btn');
    const min = cells.reduce((m, e) => { const b = e.getBoundingClientRect(); return Math.min(m, b.width, b.height); }, 1e9);
    return { n: cells.length, min, first: box(cells[0]), last: box(cells[cells.length - 1]), view: box(view), on: view.classList.contains('gz-on'),
      shown: !!btn && !btn.hidden && btn.offsetParent !== null, pressed: btn && btn.getAttribute('aria-pressed'),
      sx: view.scrollLeft, sy: view.scrollTop, maxX: view.scrollWidth - view.clientWidth, maxY: view.scrollHeight - view.clientHeight,
      cw: view.clientWidth, ch: view.clientHeight, cl: view.clientLeft, ct: view.clientTop,
      docW: document.documentElement.scrollWidth, vw: innerWidth, touch: getComputedStyle(view).touchAction };
  }, G.cell);
  const touch = (cdp, type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i + 1 })) });
  async function drag(cdp, x, y, dx, dy) {
    await touch(cdp, 'touchStart', [[x, y]]);
    for (let k = 1; k <= 8; k++) { await touch(cdp, 'touchMove', [[x + dx * k / 8, y + dy * k / 8]]); await sleep(16); }
    await touch(cdp, 'touchEnd', []);
    await sleep(250);
  }
  async function pinch(cdp, x, y, from, to) {
    await touch(cdp, 'touchStart', [[x - from, y], [x + from, y]]);
    for (let k = 1; k <= 8; k++) { const d = from + (to - from) * k / 8; await touch(cdp, 'touchMove', [[x - d, y], [x + d, y]]); await sleep(16); }
    await touch(cdp, 'touchEnd', []);
    await sleep(300);
  }
  async function tapEl(p, css) {
    const b = await p.evaluate((css) => { const r = document.querySelector(css).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, css);
    await p.touchscreen.tap(b[0], b[1]);
    await sleep(120);
  }
  // scroll the view so css's square is in its middle
  const centre = (p, css) => p.evaluate((css) => {
    const v = document.querySelector('.gz-view'), e = document.querySelector(css), a = v.getBoundingClientRect(), b = e.getBoundingClientRect();
    v.scrollLeft += (b.left + b.width / 2) - (a.left + v.clientWidth / 2); v.scrollTop += (b.top + b.height / 2) - (a.top + v.clientHeight / 2);
  }, css);

  try {
    for (const G of GAMES) {
      if (ONLY.length && !ONLY.includes(G.id)) continue;
      for (const scheme of G.dark ? ['light', 'dark'] : ['light']) {
        const tag = `${G.id} ${scheme} 320:`;
        const { p, ctx, cdp } = await open(G, scheme);
        if (G.pre) await G.pre(p);
        let s = await look(p, G);
        check(s.shown && s.pressed === 'false' && !s.on, `${tag} Zoom shows (squares ${s.min.toFixed(1)} px < 44)`);
        check(s.min < 44 && s.n > 0, `${tag} natural squares are small (${s.n} at ${s.min.toFixed(1)} px)`);
        check(s.touch.includes('pan'), `${tag} the board view takes pans, not the page's pinch (touch-action ${s.touch})`);
        const nat = s.view;
        // pinch out: zoom on, and the pinch places nothing
        let c0 = await G.count(p);
        await pinch(cdp, nat.x + nat.w / 2, nat.y + nat.h / 2, 30, 90);
        s = await look(p, G);
        check(s.on && s.pressed === 'true', `${tag} two fingers spread zoom in`);
        check(await G.count(p) === c0, `${tag} the pinch acted on no square`);
        check(s.min >= 44, `${tag} zoomed squares are ${s.min.toFixed(1)} px (>= 44)`);
        check(Math.abs(s.view.x - nat.x) < 2 && Math.abs(s.view.y - nat.y) < 2 && s.view.w <= nat.w + 1 && s.view.r <= s.vw + 1, `${tag} the view keeps its place and is inside the page`);
        check(s.docW <= s.vw + 1, `${tag} no sideways page scroll (${s.docW})`);
        await p.screenshot({ path: path.join(OUT, `${G.id}-${scheme}-320-zoom.png`) });
        // the far corner: the last square fully in view, then all the way back to the first
        await p.evaluate(() => { const v = document.querySelector('.gz-view'); v.scrollLeft = 1e6; v.scrollTop = 1e6; });
        s = await look(p, G);
        const inX = (b) => b.x >= s.view.x + s.cl - 1 && b.r <= s.view.x + s.cl + s.cw + 1, inY = (b) => b.y >= s.view.y + s.ct - 1 && b.b <= s.view.y + s.ct + s.ch + 1;
        check(s.sx > 0 && inX(s.last) && inY(s.last), `${tag} scrolled to the end, the last square is fully in view`);
        await p.screenshot({ path: path.join(OUT, `${G.id}-${scheme}-320-corner.png`) });
        await p.evaluate(() => { const v = document.querySelector('.gz-view'); v.scrollLeft = 0; v.scrollTop = 0; });
        s = await look(p, G);
        check(s.sx === 0 && s.sy === 0 && inX(s.first) && inY(s.first), `${tag} scrolled all the way back, the first square is fully in view`);
        // a one-finger drag pans and acts on nothing
        const mid = [s.view.x + s.view.w / 2, s.view.y + s.view.h / 2];
        c0 = await G.count(p);
        await drag(cdp, mid[0] + 40, mid[1] + 40, -80, -60);
        s = await look(p, G);
        check(s.sx > 0 || s.sy > 0, `${tag} a drag pans the board (${s.sx}, ${s.sy})`);
        check(await G.count(p) === c0, `${tag} the drag acted on no square`);
        // a tap after the pan acts once, on the square under the finger
        const t = await G.target(p);
        await centre(p, t);
        await tapEl(p, t);
        const c2 = await G.count(p);
        check(c2 !== c0, `${tag} a tap after the pan acts on the square (${c0} -> ${c2})`);
        if (G.after) await G.after(p, check, tag, { cdp, drag, look: () => look(p, G) });
        // reload keeps Zoom on
        await p.reload();
        if (!G.lazy) await p.waitForSelector('.gz-btn', { state: 'attached' });
        if (G.reprep) await G.reprep(p);
        await sleep(200);
        s = await look(p, G);
        check(s.on && s.min >= 44, `${tag} after a reload Zoom is still on`);
        // pinch in: back to the whole board, no tap
        c0 = await G.count(p);
        await pinch(cdp, s.view.x + s.view.w / 2, s.view.y + s.view.h / 2, 90, 30);
        s = await look(p, G);
        check(!s.on && s.pressed === 'false' && Math.abs(s.view.w - nat.w) < 2, `${tag} two fingers pinch back to the whole board`);
        check(await G.count(p) === c0, `${tag} the pinch in acted on no square`);
        // the button: on, then off again
        await p.click('.gz-btn');
        check((await look(p, G)).on, `${tag} the Zoom button zooms in`);
        await p.click('.gz-btn');
        s = await look(p, G);
        check(!s.on && Math.abs(s.view.w - nat.w) < 2 && s.min < 44, `${tag} the Zoom button shows the whole board again`);
        await ctx.close();
      }
    }
  } catch (e) {
    check(false, 'error: ' + (e && e.stack || e));
  }
  check(errors.length === 0, 'no page errors or outside requests' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close();
  srv.close && srv.close();
  console.log(`\n${passes} passed, ${failures} failed`);
  console.log(failures ? 'FAIL' : 'ALL PASSED');
  process.exit(failures ? 1 : 0);
})();

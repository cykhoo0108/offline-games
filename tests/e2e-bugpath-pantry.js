// Browser test for Bug Path Pantry Raid (Linked games Phase 7.2, offline-apps-design/linked-games/phase7-2/pantry/NOTES.md).
// At 390x844 and 320x568, light: the Pantry Raid card sits after The Roof in Worlds; locked with 2 of 5 Roof stages won
// (lock, its line, a tap says the line and nothing starts); open with all 5 won (Linked games off too): a tap opens the
// loadout, Start plays map 31 with no wave end (HUD 'Wave 1', no 'of'), no Restart wave, 3 waves held then a loss: the
// end panel says 3 waves, best wave 3, 1 run, og.bugpath.pantry.v1 { v: 1, best: 3, runs: 1 }, no best[31], no Crumbs,
// no saved run. A 2nd run that holds 1 wave keeps the best 3 (runs 2). No sideways scroll, 0 outside requests, no errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8740-8759] node tests/e2e-bugpath-pantry.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-pantry');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8740-8759').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function saveOf(won) {   // stages 1..won all won with 20 lives
  const best = {}; for (let m = 1; m <= won; m++) best[m] = { won: true, wave: 99, lives: 20 };
  return JSON.stringify({ v: 2, best, crumbs: 7, tree: {}, run: null, starBack: 1, mkBack: 1, hs: 26 });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort(), ORIGIN = 'http://127.0.0.1:' + PORT + '/', GAME = 'http://127.0.0.1:' + PORT + SUB + 'games/bugpath/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  const shot = async (page, name) => { if (!SHOTS) return; await sleep(250); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  try {
    for (const [W, Ht] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + Ht;
      const ctx = async (save, link) => {
        const c = await browser.newContext({ viewport: { width: W, height: Ht }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
        c.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
        await c.addInitScript(([sv, ln]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('og.bugpath.v2', sv); if (ln) localStorage.setItem('og.link.v1', ln); }, [save, link || '']);
        const p = await c.newPage();
        p.on('pageerror', (e) => errors.push(tag + ' ' + String(e))); p.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
        await p.goto(GAME); await p.waitForSelector('#home-body .wcar', { state: 'attached' }); await sleep(300);
        return { c, p };
      };
      const toWorlds = async (p) => { const b = p.locator('.wmap:not([hidden]) .wback'); if (await b.count()) await b.first().click(); await sleep(400); await p.evaluate(() => { const c = document.querySelector('.wcar .ptw'); if (c) c.scrollIntoView({ inline: 'center', block: 'nearest' }); }); await sleep(300); };
      const card = (p) => p.evaluate(() => {
        const cs = [...document.querySelectorAll('.wcar > section')], c = document.querySelector('.wcar .ptw');
        return c ? { last: cs[cs.length - 1] === c, after: cs[cs.length - 2] && cs[cs.length - 2].dataset.w, locked: c.classList.contains('locked'), lock: !!c.querySelector('.lockb'),
          line: (c.querySelector('.ptline') || {}).textContent || '', label: c.getAttribute('aria-label'), best: (c.querySelector('.ptbest') || {}).textContent || '',
          dot: !!document.querySelector('.wdots i[data-w="7"]'), wide: document.documentElement.scrollWidth <= innerWidth } : null;
      });

      // ---- locked: 2 of 5 Roof stages won
      let { c, p } = await ctx(saveOf(27));
      await toWorlds(p);
      let C = await card(p);
      check(C && C.last && C.after === '6', `${tag}: the Pantry Raid card comes after The Roof (${C && C.after})`);
      check(C && C.locked && C.lock && C.dot, `${tag}: locked card with a lock and a dot`);
      check(C && C.line === 'Win all 5 stages of The Roof to open it. 2 of 5.', `${tag}: lock line (${C && C.line})`);
      check(C && C.wide, `${tag}: locked: no sideways scroll`);
      await shot(p, 'after-locked-' + W);
      await p.click('.wcar .ptw'); await sleep(300);
      const L = await p.evaluate(() => ({ mode: BugPath.ui.mode, s: BugPath.ui.s && BugPath.ui.s.map, toast: document.getElementById('home-toast').textContent }));
      check(L.mode === 'pick' && L.s !== 31, `${tag}: a locked tap starts nothing (${L.mode})`);
      check(/Win all 5 stages of The Roof/.test(L.toast), `${tag}: a locked tap says the task (${L.toast})`);
      check(await p.evaluate(() => BugPath.ui.begin(31) === undefined && BugPath.ui.mode === 'pick'), `${tag}: begin(31) while locked does nothing`);
      await c.close();

      // ---- open (Linked games off: the own route still opens it)
      ({ c, p } = await ctx(saveOf(30), JSON.stringify({ v: 1, on: 0 })));
      await toWorlds(p);
      C = await card(p);
      check(C && !C.locked && !C.lock && /Best/.test(C.best), `${tag}: open card with Linked games off, a Best line (${C && C.best})`);
      check(C && C.wide, `${tag}: open card: no sideways scroll`);
      await shot(p, 'after-card-' + W);
      await p.click('.wcar .ptw'); await sleep(300);
      const K = await p.evaluate(() => ({ mode: BugPath.ui.mode, marks: !!document.querySelector('.mkg'), wide: document.documentElement.scrollWidth <= innerWidth }));
      check(K.mode === 'kit' && !K.marks, `${tag}: a tap opens the loadout, no Swarm marks (${K.mode})`);
      const KR = await p.evaluate(() => ({ req: document.querySelectorAll('.kitb.req').length, must: /Must take/.test(document.getElementById('maps').textContent),
        runs: [...document.querySelectorAll('.ptruns .run')].map((b) => b.dataset.ch + ':' + b.getAttribute('aria-checked')),
        small: [...document.querySelectorAll('.ptruns .run')].filter((b) => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).length,
        tiny: [...document.querySelectorAll('.ptruns *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length }));
      check(!KR.req && !KR.must, `${tag}: no Must take row on the Pantry loadout (${KR.req})`);
      check(KR.runs.join() === ':true,rush:false,shelf:false,purse:false,one:false,boss:false', `${tag}: the Run list: Raid picked, 5 challenges (${KR.runs})`);
      check(!KR.small && !KR.tiny, `${tag}: run rows 44 px, text 12 px or more (${KR.small} ${KR.tiny})`);
      await shot(p, 'after-kit-' + W);
      await p.click('#go'); await sleep(300);
      const P = await p.evaluate(() => { const s = BugPath.ui.s; return { mode: BugPath.ui.mode, map: s.map, endless: s.endless, waves: s.waves === Infinity, kit: s.kit.slice(), wave: document.getElementById('wave').textContent, start: document.getElementById('start').textContent, wide: document.documentElement.scrollWidth <= innerWidth }; });
      check(P.mode === 'play' && P.map === 31 && P.endless && P.waves, `${tag}: Start plays Pantry Raid, endless (${P.mode} ${P.map})`);
      check(P.kit.length === 6 && !(P.kit.indexOf('tack') >= 0 && P.kit.indexOf('pepper') >= 0) && !P.req, `${tag}: v1.255.0 no must-take towers: a free pick of 6 (${P.kit})`);
      check(P.wave === '0' && !/ of /.test(P.start), `${tag}: HUD has no wave end (${P.wave} / ${P.start})`);
      check(P.wide, `${tag}: play: no sideways scroll`);
      // 3 waves held, then a loss
      const H = await p.evaluate(() => {
        const ui = BugPath.ui, out = [];
        for (let w = 0; w < 3; w++) { ui.s.lives = 999; ui.start(); for (let i = 0; i < 400 && ui.s.running; i++) ui.step(200); out.push(ui.s.wave + ':' + ui.s.running); }
        out.push(document.getElementById('wave').textContent);
        return out;
      });
      check(H.slice(0, 3).join() === '1:false,2:false,3:false' && H[3] === '3', `${tag}: 3 waves held (${H})`);
      await shot(p, 'after-play-' + W);
      const E = await p.evaluate(() => {
        const ui = BugPath.ui; ui.start(); ui.s.lives = 1; for (let i = 0; i < 400 && ui.mode === 'play'; i++) ui.step(200);
        const sv = JSON.parse(localStorage.getItem('og.bugpath.v2'));
        return { mode: ui.mode, rec: JSON.parse(localStorage.getItem('og.bugpath.pantry.v1') || 'null'), title: document.getElementById('pn-title') ? document.getElementById('pn-title').textContent : '',
          text: document.getElementById('panel') ? document.getElementById('panel').textContent : '', best31: sv.best[31] || null, crumbs: sv.crumbs, run: sv.run, rewave: document.getElementById('rewavep').hidden,
          go: document.getElementById('go').textContent, wide: document.documentElement.scrollWidth <= innerWidth };
      });
      check(E.mode === 'over', `${tag}: a loss ends the run (${E.mode})`);
      check(E.rec && E.rec.v === 1 && E.rec.best === 3 && E.rec.runs === 1, `${tag}: record best 3, 1 run (${JSON.stringify(E.rec)})`);
      check(/held 3 waves/.test(E.text) && /wave 3/.test(E.text), `${tag}: the end panel says 3 waves and the best`);
      check(!E.best31 && E.crumbs === 7 && !E.run, `${tag}: no best[31], no Crumbs, no saved run (${JSON.stringify(E.best31)} ${E.crumbs})`);
      check(E.rewave && E.go === 'New run', `${tag}: no Restart wave; the button says New run (${E.go})`);
      check(E.wide, `${tag}: end panel: no sideways scroll`);
      await shot(p, 'after-over-' + W);
      // a 2nd run: 1 wave held; the best stays 3
      await p.click('#go'); await sleep(300);
      if (await p.evaluate(() => BugPath.ui.mode === 'kit')) { await p.click('#go'); await sleep(300); }
      const R2 = await p.evaluate(() => {
        const ui = BugPath.ui, seed0 = ui.s.endSeed; ui.s.lives = 999; ui.start(); for (let i = 0; i < 400 && ui.s.running; i++) ui.step(200);
        ui.start(); ui.s.lives = 1; for (let i = 0; i < 400 && ui.mode === 'play'; i++) ui.step(200);
        return { map: ui.s.map, rec: JSON.parse(localStorage.getItem('og.bugpath.pantry.v1')), seed: seed0 };
      });
      check(R2.map === 31 && R2.rec.best === 3 && R2.rec.runs === 2, `${tag}: a 2nd run keeps the best (${JSON.stringify(R2.rec)})`);
      await p.click('#again'); await sleep(400); await toWorlds(p);
      C = await card(p);
      check(C && /wave 3/.test(C.best) && /2 runs/.test(C.best), `${tag}: the card shows best wave 3, 2 runs (${C && C.best})`);
      // ---- v1.255.0 a challenge: One Jar (1 tower), its goal held, the jar
      await p.click('.wcar .ptw'); await sleep(300);
      await p.click('.ptruns .run[data-ch="one"]'); await sleep(200);
      const J = await p.evaluate(() => ({ pick: document.querySelectorAll('#kitg-pick .kitb[aria-pressed="true"]').length, go: document.getElementById('go').textContent, on: document.querySelector('.ptruns .run[aria-checked="true"]').dataset.ch, wide: document.documentElement.scrollWidth <= innerWidth }));
      check(J.pick === 1 && J.go === 'Start \u00b7 One Jar' && J.on === 'one' && J.wide, `${tag}: One Jar: the pick trims to 1, Start names it (${J.pick} ${J.go})`);
      await shot(p, 'after-one-' + W);
      await p.click('#go'); await sleep(300);
      const J2 = await p.evaluate(() => {
        const ui = BugPath.ui, s = ui.s, out = { pch: s.pch, kit: s.kit.length, map: s.map, text: '' };
        s.lives = 999; ui.start(); for (let i = 0; i < 400 && ui.s.running; i++) ui.step(200);
        ui.s.wave = BugPath.pchOf('one').goal; ui.start(); ui.s.lives = 1; for (let i = 0; i < 400 && ui.mode === 'play'; i++) ui.step(200);
        out.goal = BugPath.pchOf('one').goal; out.mode = ui.mode; out.rec = JSON.parse(localStorage.getItem('og.bugpath.pantry.v1')); out.text = document.getElementById('maps').textContent;
        out.jar = !!document.querySelector('.ptwon .ptj.on'); out.wide = document.documentElement.scrollWidth <= innerWidth;
        return out;
      });
      check(J2.pch === 'one' && J2.kit === 1 && J2.map === 31, `${tag}: the run is One Jar with 1 tower (${J2.pch} ${J2.kit})`);
      check(J2.mode === 'over' && J2.rec.ch.one && J2.rec.ch.one.jar === 1 && J2.rec.ch.one.best === J2.goal && J2.rec.best === 3 && J2.rec.runs === 2, `${tag}: goal held: the jar, its own best; the Raid's best unchanged (${JSON.stringify(J2.rec)})`);
      check(/Goal held/.test(J2.text) && J2.jar && J2.wide, `${tag}: the end panel shows the jar`);
      await shot(p, 'after-jar-' + W);
      await p.click('#again'); await sleep(400); await toWorlds(p);
      const JC = await p.evaluate(() => ({ n: (document.querySelector('.wcar .ptw .ptjn') || {}).textContent, on: document.querySelectorAll('.wcar .ptw .ptjars .ptj.on').length }));
      check(JC.n === 'Jars 1 of 5' && JC.on === 1, `${tag}: the card shows 1 jar (${JC.n})`);
      await shot(p, 'after-card-jar-' + W);
      await c.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-bugpath-pantry: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();

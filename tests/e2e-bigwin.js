// Browser test for the big-win moment (v1.254.0; js/bigwin.js, css/bigwin.css) on Pip Climb and Pip Parade, at 390
// and 320 (Pip Parade light and dark; Pip Climb is light only). Pip Climb: a first L0 win shows 'New best!' over the
// Run won screen, a tap skips it and reaches no button under it, a 2nd L0 win says 'Run won!', Esc skips, it ends by
// itself, reduced motion: no animation and no confetti, Effects off: no card. Pip Parade: a world's boss won the first
// time ('World 1 cleared!'), a stage's first 3 stars ('3 stars!'), the same 3 stars again: no card. Both pages show
// the shared Linked games toast for a big win (a free Pip Town stage). The card fits the screen, text 12 px or more,
// no sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-bigwin.js [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || '';
const SUB = '/' + path.basename(ROOT) + '/';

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
// The card: shown, its words, inside the screen, smallest text size, animations running on it.
const card = (p) => p.evaluate(() => {
  const b = document.querySelector('.bw');
  if (!b) return null;
  const c = b.querySelector('.bw-card').getBoundingClientRect(), sizes = [...b.querySelectorAll('.bw-t, .bw-s, .bw-skip')].map((e) => parseFloat(getComputedStyle(e).fontSize));
  return { t: b.querySelector('.bw-t').textContent, s: (b.querySelector('.bw-s') || {}).textContent || '', stars: b.querySelectorAll('.bw-stars i').length, crown: !!b.querySelector('.bw-crown'),
    fits: c.left >= 0 && c.right <= innerWidth && c.top >= 0 && c.bottom <= innerHeight, min: Math.min.apply(null, sizes),
    anims: document.getAnimations().filter((a) => a.effect && a.effect.target && b.contains(a.effect.target) && a.effect.target !== b).length,
    hidden: b.getAttribute('aria-hidden'), wide: document.documentElement.scrollWidth > innerWidth + 1 };
});
const gone = (p, ms) => p.waitForFunction(() => !document.querySelector('.bw'), null, { timeout: ms }).then(() => true).catch(() => false);

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
  try {
    for (const W of [390, 320]) {
      for (const theme of W === 390 ? ['light', 'dark'] : ['light']) {
        const tag = W + ' ' + theme;
        const ctx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: W === 320, isMobile: W === 320, colorScheme: theme });
        ctx.on('request', (r) => requested.add(r.url()));
        const p = await ctx.newPage();
        p.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
        p.on('dialog', (d) => d.accept());
        const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await p.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
        const seed = (o) => p.evaluate((o) => { localStorage.clear(); localStorage.setItem('og.theme.v1', o.theme); localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, on: 1 })); }, { theme });
        await go(BASE); await seed();

        // ---- Pip Climb (light only: once, in the light pass) ----
        if (theme === 'light') {
          await p.evaluate(() => localStorage.setItem('og.dice.tut.v1', '1'));
          await go(BASE + 'games/dice/'); await p.waitForSelector('#cover.on');
          const setRun = async (fn) => {
            await p.evaluate((f) => { const s = window.__dice.get(); (new Function('s', f))(s); localStorage.setItem('og.dice.v2', JSON.stringify(s)); }, fn);
            await p.reload();
            if (await p.isVisible('#resume')) await p.click('#resume');
          };
          // a run won: the King on 2 health, the Thorns card and a 2 (as tests/e2e-dice.js does)
          const win = async () => {
            if (await p.isVisible('#tocover')) await p.evaluate(() => document.getElementById('tocover').click());
            await p.waitForSelector('#code-in', { state: 'visible', timeout: 8000 }).catch(() => {});
            await p.fill('#code-in', 'R0SN-22222'); await p.click('#codeform button'); await p.waitForSelector('#map.on'); await p.click('#go'); await p.waitForSelector('#fight.on');
            await setRun(`s.floor = 3; s.at = Dice.mapOf(s).boss; s.path = [[0], [0], [0, 8]]; s.cleared = [[0], [0], [0]]; s.fight.foe = 'king'; s.fight.hp = 2; s.fight.block = 0; s.fight.stun = false; s.fight.guard = 0; s.gear.push({ id: 'thorns', up: false }); s.fight.dice[0].v = 2;`);
            await p.click('#tray .die[data-d="0"]'); await p.click(`#gear .eq[data-c="${await p.evaluate(() => window.__dice.get().gear.length - 1)}"]`);
            await p.waitForSelector('#over.on', { timeout: 6000 }).catch(() => {});
            await p.waitForSelector('.bw', { timeout: 1500 }).catch(() => {});
          };
          await win();
          let c = await card(p);
          check(c && c.t === 'New best!' && /^Level 0 beaten\. Level 1 is open\.$/.test(c.s) && c.crown, tag + ': Pip Climb a first L0 win: New best!, Level 0 beaten, Level 1 is open (' + JSON.stringify(c) + ')');
          check(c && c.fits && c.min >= 12 && !c.wide && c.hidden === 'true', tag + ': Pip Climb card fits, text 12 px or more, aria-hidden, no sideways scroll');
          check(c && c.anims > 0, tag + ': Pip Climb card moves (' + (c && c.anims) + ' animations)');
          await sleep(700); await shot(p, 'climb-newbest-' + W);
          const cover0 = await p.isVisible('#over.on');
          await p.mouse.click(W / 2, (W === 320 ? 568 : 844) - 60);
          check(await gone(p, 600) && cover0 && await p.isVisible('#over.on'), tag + ': Pip Climb a tap skips the card, still on Run won');
          check(/Run won/.test(await p.textContent('#ov-banner')), tag + ': Pip Climb Run won panel under it');
          // the shared toast: a big win (L3 or more) gives a free Town stage
          await p.evaluate(() => Stats.record('dice', { result: 'win', level: 'all', extra: { level: 3 } }));
          // v1.255.0 an earlier win's "You got" card may still be up: wait for this win's row.
          await p.waitForFunction(() => { const t = document.querySelector('.ln-toast:not([hidden])'); return t && /Big win/.test(t.textContent); }, null, { timeout: 4000 }).catch(() => {});
          check(/Big win/.test(await p.textContent('.ln-toast').catch(() => '')), tag + ': Pip Climb shows the shared big-win toast (free Town stage)');
          await shot(p, 'climb-toast-' + W);
          // a 2nd L0 win: Run won!, Esc skips
          await p.evaluate(() => { const t = document.querySelector('.ln-toast .lt-x'); if (t) t.click(); });
          await win();
          c = await card(p);
          check(c && c.t === 'Run won!' && c.s === 'Level 0 beaten.', tag + ': Pip Climb a 2nd L0 win: Run won!, Level 0 beaten. (' + (c && c.t + ' / ' + c.s) + ')');
          await p.keyboard.press('Escape');
          check(await gone(p, 600) && await p.isVisible('#over.on'), tag + ': Pip Climb Esc skips the card');
          // it ends by itself
          await win();
          check(!!(await card(p)) && await gone(p, 3000), tag + ': Pip Climb the card ends by itself');
          // reduced motion: no animation on it, no confetti
          await p.emulateMedia({ reducedMotion: 'reduce' });
          await win();
          c = await card(p);
          const cv = await p.evaluate(() => !!document.querySelector('.fx-canvas'));
          check(c && c.anims === 0 && !cv, tag + ': Pip Climb reduced motion: the card shows, nothing moves, no confetti (' + (c && c.anims) + ', ' + cv + ')');
          await p.emulateMedia({ reducedMotion: 'no-preference' });
          await gone(p, 3000);
          // Effects off: no card
          await p.evaluate(() => localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })));
          await win();
          check(!(await card(p)) && await p.isVisible('#over.on'), tag + ': Pip Climb Effects off: no card');
          await p.evaluate(() => localStorage.removeItem('og.fx.v1'));
        }

        // ---- Pip Parade ----
        await go(BASE); await seed();
        await go(BASE + 'games/pipparade/');
        await p.waitForSelector('#b-start', { state: 'attached' });
        // win stage st now: its last wave, every foe on 1, the party at full health (3 stars)
        const pqWin = async (st) => {
          await p.evaluate((st) => { window.PQUI.manual(); window.PQUI.start(st, 'light', 12345); }, st);
          await p.evaluate(() => window.PQUI.advance(4));
          for (let i = 0; i < 40; i++) {
            const ph = await p.evaluate(() => { const S = window.PQUI.get(); if (!S || S.phase === 'won' || S.phase === 'lost') return S ? S.phase : 'none';
              S.heroes.forEach((h) => { h.hp = h.max; }); S.foes.forEach((f) => { f.hp = 0; }); window.PQUI.advance(1); return S.phase; });
            if (ph === 'won' || ph === 'lost' || ph === 'none') break;
          }
          await p.waitForSelector('#ov', { state: 'visible', timeout: 5000 }).catch(() => null);
          await p.waitForSelector('.bw', { timeout: 1000 }).catch(() => {});
        };
        await pqWin(4);
        let c = await card(p);
        check(c && c.t === 'World 1 cleared!' && c.crown && c.s.length > 0, tag + ': Pip Parade a world boss won first: World 1 cleared! (' + JSON.stringify(c) + ')');
        check(c && c.fits && c.min >= 12 && !c.wide, tag + ': Pip Parade card fits, text 12 px or more, no sideways scroll');
        check(/cleared/.test(await p.textContent('#ov-panel')), tag + ': Pip Parade the win panel under it');
        await sleep(700); await shot(p, 'parade-world-' + theme + '-' + W);
        await p.mouse.click(W / 2, 40);
        check(await gone(p, 600) && await p.isVisible('#ov'), tag + ': Pip Parade a tap skips the card, the win panel stays');
        await p.evaluate(() => { const b = document.getElementById('ov-home'); if (b) b.click(); });
        await pqWin(0);
        const stars = await p.evaluate(() => window.PQUI.save().stars[0]);
        c = await card(p);
        check(stars === 3 && c && c.t === '3 stars!' && c.stars === 3 && /^1\.1 /.test(c.s), tag + ': Pip Parade a first 3 stars: 3 stars!, 3 stars pop, the stage name (' + stars + ', ' + JSON.stringify(c) + ')');
        await sleep(700); await shot(p, 'parade-stars-' + theme + '-' + W);
        await gone(p, 3000);
        await p.evaluate(() => { const b = document.getElementById('ov-home'); if (b) b.click(); });
        await pqWin(0);
        check(!(await card(p)) && await p.isVisible('#ov'), tag + ': Pip Parade the same 3 stars again: no card');
        await p.evaluate(() => Stats.record('pipparade', { result: 'win', level: 'h1.5' }));
        await p.waitForFunction(() => { const t = document.querySelector('.ln-toast:not([hidden])'); return t && /Big win/.test(t.textContent); }, null, { timeout: 4000 }).catch(() => {});
        check(/Big win/.test(await p.textContent('.ln-toast').catch(() => '')), tag + ': Pip Parade shows the shared big-win toast (free Town stage)');
        await shot(p, 'parade-toast-' + theme + '-' + W);
        await ctx.close();
      }
    }
  } catch (e) { failures++; console.log('FAIL exception: ' + (e && e.stack || e)); }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests (' + outside.slice(0, 3).join(', ') + ')');
  check(errors.length === 0, 'no page errors (' + errors.slice(0, 3).join(' | ') + ')');
  await browser.close();
  server.kill();
  console.log((failures ? 'FAIL' : 'PASS') + ' e2e-bigwin: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();

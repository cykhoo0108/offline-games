// Pip Rails screenshots for v1.222.0 (card history, Host only history, the Simpang cue, start areas): the same scenes
// on any checkout, so a before and an after can be compared. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/shots-piprails-history.js <outDir> [<repo root>]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = process.argv[3] || path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-piprails-history');
const PORT = require('./e2e-port').freePortSync();
const GAME = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/games/piprails/`;
const ROLES = ['player', 'hostplay', 'solo', 'host'], MAPS = ['my', 'wilds', 'shores', 'realms', 'vale'];
const DECK = ['Ld', 'Ek', 'Lw', 'Ls', 'Eb', 'Lk', 'Ed', 'Lb', 'Ew', 'Lj', 'Ej'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  try {
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + H;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
      const p = await cx.newPage();
      const shot = (n) => p.screenshot({ path: path.join(OUT, n + '-' + tag + '.png') });
      async function start(role, map, pen) {
        await p.goto(GAME);
        await p.evaluate(() => { localStorage.clear(); localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); });
        await p.reload();
        await p.click('#b-new');
        await sleep(100);
        if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
        await p.waitForSelector('#st-role:not([hidden])');
        await p.click(`#st-role .car-dot[data-dot="${ROLES.indexOf(role)}"]`); await p.click('#b-role');
        await p.waitForSelector('#st-map:not([hidden])');
        await p.click(`#st-map .car-dot[data-dot="${MAPS.indexOf(map)}"]`); await p.click('#b-map');
        await p.waitForSelector('#st-pen:not([hidden])');
        if (pen) await p.click(`[data-pen="${pen}"]`);
        const off = await p.$('[data-goals="off"]'); if (off) await off.click();
        await p.click('#b-start');
        await sleep(200);
        if (role !== 'player') await p.evaluate((d) => { const G = window.__rails.get(); G.host.deck = d.slice(); }, DECK);
      }
      async function drawOne() {
        const rs = await p.$$('#map .ring');
        if (rs.length) { const b = await rs[0].boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(60); if (await p.isVisible('#p-ok')) await p.click('#p-ok'); }
        else await p.click('#p-skip');
        await sleep(80);
      }
      // Host only: 3 cards, then the Simpang (and the card after it)
      await start('host', 'my');
      for (let i = 0; i < 3; i++) { await p.click('#h-flip'); await sleep(80); }
      await shot('host-hist');
      await p.click('#h-flip'); await sleep(120);
      await shot('host-simpang');
      // Flip + play and Solo: 3 stretches, then the Simpang
      for (const role of ['hostplay', 'solo']) {
        await start(role, 'my', 'blue');
        for (let i = 0; i < 3; i++) { await p.click('#p-flip'); await sleep(80); await drawOne(); }
        await shot(role + '-hist');
        await p.click('#p-flip'); await sleep(150);
        await shot(role + '-simpang');
      }
      // Player: tap 3 cards and draw, then tap the Simpang
      await start('player', 'my', 'blue');
      for (const id of ['Ld', 'Ek', 'Lw']) { await p.click(`#p-deck [data-card="${id}"]`); await sleep(60); await drawOne(); }
      await shot('player-hist');
      await p.click('#p-deck [data-card="Ls"]'); await sleep(100);
      await shot('player-simpang');
      // start areas the user named: Sundered Shores A bottom left (orange), Malaysia A top right (green); a Local card up
      for (const [map, pen] of [['shores', 'orange'], ['my', 'green']]) {
        for (const card of ['Ld', 'Lk', 'Lw', 'Lb']) {
          await start('solo', map, pen);
          await p.evaluate((c) => { const G = window.__rails.get(); G.host.deck = [c].concat(['Ek', 'Lw', 'Ls', 'Eb', 'Lk', 'Ed', 'Lb', 'Ew', 'Lj', 'Ej', 'Ld', 'Lk', 'Lw', 'Lb'].filter((x) => x !== c)).slice(0, 11); }, card);
          await p.click('#p-flip'); await sleep(150);
          await shot('start-' + map + '-' + pen + '-' + card);
        }
      }
      await cx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
})().catch((e) => { console.error(e); process.exit(1); });

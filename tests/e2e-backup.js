// Browser test for Save backup and restore (v1.225.1: js/backup.js, js/backup-ui.js, ☰ > Configuration > Saves).
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-backup.js [outDir] [shotsDir]
// At 390 and 320: the help line and both buttons in Configuration; Back up shows the games and the save count, makes a
// packed code and copies it; the file is saved (download, or the share sheet where the browser has it). A "new icon"
// (storage wiped, one other save): Restore saves with the pasted code shows the summary, Replace all reloads with every
// save back and the old one gone, the "Saves restored" toast and Undo restore in Configuration; Undo puts the new icon's
// save back. Restore from the picked file. A changed code is refused; Cancel changes nothing. No sideways scroll,
// 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-backup');
const SHOTS = process.argv[3] || '';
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
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SAVES = {
  'og.dice.v2': JSON.stringify({ hp: 9, floor: 4, note: 'Pip ☃' }),
  'og.dice.meta.v1': JSON.stringify({ xp: 321 }),
  'og.pipswap.v1': JSON.stringify({ lv: 14 }),
  'og.pipfarm.v1': JSON.stringify({ day: 30 }),
  'og.mygames.v1': JSON.stringify({ ids: ['dice', 'pipswap', 'pipfarm'], seen: [] }),
  'og.theme.v1': 'light'
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', acceptDownloads: true });
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN.slice(0, -1) });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const saves = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('og.') && !k.startsWith('og.backup.')) o[k] = localStorage.getItem(k); } return o; });
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const set = (o) => page.evaluate((o) => { localStorage.clear(); for (const k in o) localStorage.setItem(k, o[k]); }, o);
      const openCfg = async () => { await page.click('#menu-open'); await page.click('#m-cfg'); await page.waitForSelector('#cfg-sheet[open]'); };
      const reloadBy = async (sel) => { await Promise.all([page.waitForNavigation(), page.click(sel)]); await page.waitForSelector('#menu-open'); };
      const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

      // The old icon, with saves.
      await go(BASE);
      await set(SAVES);
      await go(BASE);
      const base = await saves();
      await openCfg();
      check(await page.isVisible('#bk-help') && /new icon or phone/.test(await page.textContent('#bk-help')), tag + ': help line in Configuration');
      check(await page.isVisible('#bk-out') && await page.isVisible('#bk-in'), tag + ': Back up saves and Restore saves');
      check(!(await page.isVisible('#bk-undo')), tag + ': no Undo restore before a restore');
      check(await wide(), tag + ': Configuration fits');
      await shot(page, 'cfg-' + tag);
      await page.click('#bk-out');
      await page.waitForSelector('#bk-sheet[open]');
      check(!(await page.evaluate(() => document.getElementById('cfg-sheet').open)), tag + ': Configuration closes, the backup panel opens');
      await page.waitForFunction(() => document.getElementById('bk-code').value.length > 10);
      const sum = await page.textContent('#bk-o-sum');
      check(/Pip Climb/.test(sum) && /Pip Swap/.test(sum) && sum.includes(' · ' + Object.keys(base).length + ' saves'), tag + ': summary names games and count: ' + sum);
      const code = await page.inputValue('#bk-code');
      check(code.startsWith('PG1z.'), tag + ': packed code ' + code.slice(0, 8) + ' (' + code.length + ' chars)');
      await page.click('#bk-copy');
      await page.waitForFunction(() => /copied|selected/i.test(document.getElementById('bk-o-say').textContent));
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
      check(clip === code, tag + ': Copy code puts the code on the clipboard');
      check(await wide(), tag + ': backup panel fits');
      await shot(page, 'backup-' + tag);
      const fileLabel = await page.textContent('#bk-file');
      let filePath = path.join(OUT, 'saves-' + tag + '.json');
      if (fileLabel === 'Download file') {
        const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bk-file')]);
        check(/^pip-games-saves-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), tag + ': download name ' + dl.suggestedFilename());
        await dl.saveAs(filePath);
      } else {
        check(fileLabel === 'Share file', tag + ': Share file where the browser shares files');
        fs.writeFileSync(filePath, await page.evaluate(() => JSON.stringify(OGBackup.collect(localStorage, Changelog.current))));
      }
      const fileJson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      check(fileJson.app === 'pip-games' && fileJson.n === Object.keys(base).length && /^v\d/.test(fileJson.version), tag + ': file has app, version, count');
      await page.click('#bk-close');

      // The new icon: its own storage, empty but for one save of its own.
      const NEW = { 'og.sudoku.v1': '{"new":1}' };
      await set(NEW);
      await go(BASE);
      await openCfg();
      const here = await saves();
      await page.click('#bk-in');
      await page.waitForSelector('#bk-sheet[open]');
      check(await page.isVisible('#bk-pick-b') && await page.isVisible('#bk-paste'), tag + ': Pick file and the paste box');
      // A changed code first.
      const bad = code.slice(0, 30) + (code[30] === 'A' ? 'B' : 'A') + code.slice(31);
      await page.fill('#bk-paste', bad);
      await page.click('#bk-check');
      await page.waitForFunction(() => document.getElementById('bk-i-say').textContent.length > 0);
      check(!(await page.isVisible('#bk-ok')), tag + ': a changed code is refused: ' + await page.textContent('#bk-i-say'));
      await page.fill('#bk-paste', code);
      await page.waitForSelector('#bk-ok:not([hidden])');
      const isum = await page.textContent('#bk-i-sum');
      check(/Pip Climb/.test(isum) && isum.includes(Object.keys(base).length + ' saves') && /backed up \d+ [A-Z][a-z]{2} \d{4}/.test(isum), tag + ': restore summary: ' + isum);
      check((await page.textContent('#bk-warn')).includes(Object.keys(here).length + ' save'), tag + ': warns it replaces this icon\'s saves');
      check(await wide(), tag + ': restore panel fits');
      await shot(page, 'restore-' + tag);
      // Cancel changes nothing.
      await page.click('#bk-no');
      check(!(await page.evaluate(() => document.getElementById('bk-sheet').open)) && same(await saves(), here), tag + ': Cancel closes, nothing changed');
      await openCfg();
      await page.click('#bk-in');
      await page.fill('#bk-paste', code);
      await page.waitForSelector('#bk-ok:not([hidden])');
      await reloadBy('#bk-go');
      check(same(await saves(), base) && !('og.sudoku.v1' in base), tag + ': Replace all: every save back, the new icon\'s own save gone');
      await page.waitForSelector('#bk-toast:not([hidden])');
      check((await page.textContent('#bk-toast-t')).includes('Saves restored: ' + Object.keys(base).length + ' saves') && await page.isVisible('#bk-toast-undo'), tag + ': Saves restored toast with Undo');
      await shot(page, 'restored-' + tag);
      await openCfg();
      check(await page.isVisible('#bk-undo'), tag + ': Undo restore in Configuration');
      await page.click('#cfg-close');
      await go(BASE);
      check(await page.isHidden('#bk-toast'), tag + ': the toast shows once');
      await openCfg();
      await reloadBy('#bk-undo');
      check(same(await saves(), here), tag + ': Undo restore puts the new icon\'s saves back');
      check(await page.evaluate(() => localStorage.getItem('og.backup.undo.v1') === null), tag + ': undo copy gone after Undo');

      // Restore from the file.
      await openCfg();
      await page.click('#bk-in');
      await page.setInputFiles('#bk-pick', filePath);
      await page.waitForSelector('#bk-ok:not([hidden])');
      await reloadBy('#bk-go');
      check(same(await saves(), base), tag + ': restore from the file: every save back');
      check(await wide(), tag + ': Home fits after restore');
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('blob:') && !u.startsWith('data:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++;
    console.log('FAIL crashed: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-backup: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();

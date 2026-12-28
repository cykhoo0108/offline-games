// Smoke test (v1.246.2): open every page once and fail on any error. Dev-only, not shipped.
// The games come from the app's own list (js/menu/games.js, read on Home as MenuParts.GAMES), so a new game is
// covered with no edit here; plus Home and the other pages (passport/, stats/, town/, whatsnew/, credits.html).
// Each page at 390x664 and 320x568, light, and dark unless it is light only (<html data-theme-only="light">).
// A page fails on: a console error, an uncaught error, a request that fails or answers 400+, or a request that
// leaves 127.0.0.1. Fresh storage, no service worker (e2e-games and each game's suite test offline).
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-smoke.js [--jobs N] [--only id,id]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const SUB = '/' + path.basename(ROOT) + '/';
const PORT = freePortSync();
const ORIGIN = `http://127.0.0.1:${PORT}`;
const BASE = ORIGIN + SUB;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const JOBS = Math.max(1, +arg('--jobs', 4));
const ONLY = arg('--only', '') ? arg('--only').split(',') : null;
const SIZES = [[390, 664], [320, 568]];
const SETTLE = 400;   // ms after load, for errors thrown by a first timer or frame

const lightOnly = (p) => /<html[^>]*data-theme-only="light"/.test(fs.readFileSync(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p), 'utf8'));

async function visit(context, url) {
  const page = await context.newPage(), bad = [];
  page.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text()); });
  page.on('pageerror', (e) => bad.push('uncaught: ' + String(e).split('\n')[0]));
  page.on('requestfailed', (r) => bad.push('failed: ' + r.url().replace(BASE, './') + ' ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ': ' + r.url().replace(BASE, './')); });
  page.on('dialog', (d) => d.dismiss());
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(SETTLE);
  } catch (e) { bad.push('load: ' + String(e).split('\n')[0]); }
  await page.close();
  return bad;
}

(async () => {
  const t0 = Date.now();
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set();
  const newContext = async (W, H, scheme) => {
    const cx = await browser.newContext({ viewport: { width: W, height: H }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
    // Anything that would leave this machine is stopped and recorded (the app must make 0 outside requests).
    await cx.route((u) => !u.href.startsWith(ORIGIN + '/') && !/^(data|blob):/.test(u.protocol), (r) => { outside.add(r.request().url()); return r.abort(); });
    return cx;
  };

  // The list of games, from the app itself.
  const cx0 = await newContext(390, 664, 'light');
  const p0 = await cx0.newPage();
  await p0.goto(BASE, { waitUntil: 'load' });
  const games = await p0.evaluate(() => (window.MenuParts && window.MenuParts.GAMES || []).map((g) => ({ id: g.id, url: g.url })));
  await cx0.close();
  const dirs = fs.readdirSync(path.join(ROOT, 'games')).filter((d) => fs.existsSync(path.join(ROOT, 'games', d, 'index.html')));
  const listed = new Set(games.map((g) => g.id));
  const unlisted = dirs.filter((d) => !listed.has(d));
  const others = [{ id: 'home', url: '' }].concat(['passport/', 'stats/', 'town/', 'whatsnew/'].filter((d) => fs.existsSync(path.join(ROOT, d, 'index.html'))).map((d) => ({ id: d.slice(0, -1), url: d })),
    fs.existsSync(path.join(ROOT, 'credits.html')) ? [{ id: 'credits', url: 'credits.html' }] : []);
  let pages = others.concat(games);
  if (ONLY) pages = pages.filter((p) => ONLY.includes(p.id));

  // One job = one page at one size and scheme.
  const jobs = [];
  for (const [W, H] of SIZES) for (const scheme of ['light', 'dark']) for (const p of pages) {
    if (scheme === 'dark' && p.url && lightOnly(p.url)) continue;
    jobs.push({ W, H, scheme, p });
  }
  const fails = [];
  let next = 0;
  async function worker() {
    const cxs = {};
    while (next < jobs.length) {
      const j = jobs[next++], k = j.W + j.scheme;
      if (!cxs[k]) cxs[k] = await newContext(j.W, j.H, j.scheme);
      const bad = await visit(cxs[k], BASE + j.p.url);
      if (bad.length) fails.push(`${j.p.id} ${j.W}x${j.H} ${j.scheme}: ` + [...new Set(bad)].slice(0, 4).join(' | '));
    }
    for (const k in cxs) await cxs[k].close();
  }
  await Promise.all(Array.from({ length: JOBS }, worker));
  await browser.close();
  server.kill();

  if (games.length < 50 && !ONLY) fails.push(`the game list has only ${games.length} games (MenuParts.GAMES not read?)`);
  if (unlisted.length) fails.push('games/ folders not in the game list: ' + unlisted.join(', '));
  if (outside.size) fails.push('outside requests: ' + [...outside].join(', '));
  for (const f of fails) console.log('FAIL ' + f);
  const s = Math.round((Date.now() - t0) / 1000);
  console.log(`e2e-smoke: ${jobs.length - fails.length} pass, ${fails.length} fail, ${pages.length} pages (${games.length} games), ${jobs.length} loads, ${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

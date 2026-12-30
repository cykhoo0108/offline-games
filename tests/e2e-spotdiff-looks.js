// Browser test for Spot the Difference looks and puzzles. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-spotdiff-looks.js [--all] [--json out.json] [--skip]
// --skip adds the pictures that fail to tools/spotdiff-skip.json (then run node tools/spotdiff-puzzles.js again).
// Every puzzle picture (16 themes x 7 looks x 8; without --all: pictures 1, 4 and 8 of each) is drawn as
// both pictures without circles, turned into pixels (400 x 300), and compared: each difference must change
// enough pixels inside its own box (a moved thing: in its old and its new place), and nothing outside the
// circles may change. This is the fairness check that every change kind shows in every look.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const S = require('../games/spotdiff/spotdiff.js');

const ROOT = path.join(__dirname, '..');
const G = path.join(ROOT, 'games', 'spotdiff');
const ALL = process.argv.includes('--all');
const ji = process.argv.indexOf('--json');
const MIN_FRAC = 0.06;   // at least 6% of the changed thing's box shows changed pixels
const MAX_OUT = 20;      // changed pixels outside every circle (a few edge pixels of a line may spill)

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  const html = fs.readFileSync(path.join(G, 'index.html'), 'utf8');
  const local = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map((m) => m[1])
    .filter((f) => !f.startsWith('../../') && f !== 'spotdiff-ui.js');
  const css = fs.readFileSync(path.join(G, 'spotdiff.css'), 'utf8');
  const defs = html.match(/<defs>[\s\S]*?<\/defs>/)[0];
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const page = await browser.newPage();
  const outside = [];
  page.on('request', (r) => { if (!/^(data|blob|about):/.test(r.url())) outside.push(r.url()); });
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ path: path.join(ROOT, 'js/vendor/rough.min.js') });
  for (const f of local) await page.addScriptTag({ path: path.join(G, f) });

  const jobs = [];
  for (const t of S.THEME_LIST) for (const look of S.LOOK_LIST) {
    const seeds = S.puzzleSeeds(S.pid(t, look));
    check(seeds && seeds.length === S.PER_PUZZLE && new Set(seeds).size === S.PER_PUZZLE, S.pid(t, look) + ': ' + S.PER_PUZZLE + ' pictures');
    (ALL ? seeds : [seeds[0], seeds[3], seeds[7]]).forEach((sd) => jobs.push([t, sd, look]));
  }
  const t0 = Date.now();
  const res = await page.evaluate(async ({ jobs, css, defs }) => {
    const SD = window.SpotDiff, A = window.SpotDiffArt, W = SD.W, H = SD.H;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    async function pixels(svg) {
      svg = svg.replace(/<g class="rings">[\s\S]*?<\/g><g class="marks"><\/g>/, '')
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" ')
        .replace(/>/, '><style>' + css.replace(/url\(#/g, 'url(#') + '</style>' + defs);
      const img = new Image();
      img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      await img.decode();
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.drawImage(img, 0, 0, W, H);
      URL.revokeObjectURL(img.src);
      return cx.getImageData(0, 0, W, H).data;
    }
    const out = [];
    for (const [t, sd, look] of jobs) {
      const lv = SD.makeLevel(t, sd, look);
      const a = await pixels(A.panelSVG(lv, 'L', 'a')), b = await pixels(A.panelSVG(lv, 'R', 'b'));
      const ch = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) ch[i] = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]) > 60 ? 1 : 0;
      const count = (bx) => { let n = 0, x0 = Math.max(0, Math.floor(bx.x)), y0 = Math.max(0, Math.floor(bx.y)), x1 = Math.min(W, Math.ceil(bx.x + bx.w)), y1 = Math.min(H, Math.ceil(bx.y + bx.h)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n += ch[y * W + x]; return n; };
      const diffs = lv.diffs.map((d) => {
        const L = lv.left.find((o) => o.id === d.id), R = lv.right.find((o) => o.id === d.id);
        const boxes = d.type === 'move' ? [SD.box(L), SD.box(R)] : [d.type === 'resize' && R && d.f > 1 ? SD.box(R) : SD.box(L)];
        return { type: d.type, kind: L.kind, frac: Math.min.apply(null, boxes.map((bx) => count(bx) / (bx.w * bx.h))) };
      });
      let out1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!ch[y * W + x]) continue;
        if (!lv.diffs.some((d) => d.rings.some((r) => Math.pow((x + 0.5 - r.cx) / r.rx, 2) + Math.pow((y + 0.5 - r.cy) / r.ry, 2) <= 1.15))) out1++;
      }
      out.push({ code: lv.code, look: lv.style, diffs, out: out1 });
    }
    return out;
  }, { jobs, css, defs });
  const low = {}, worst = {};
  res.forEach((r) => {
    r.diffs.forEach((d) => {
      const k = r.look + ' ' + d.type;
      worst[k] = Math.min(worst[k] == null ? 1 : worst[k], d.frac);
      check(d.frac >= MIN_FRAC, r.code + ': ' + d.type + ' ' + d.kind + ' shows (' + (d.frac * 100).toFixed(1) + '% of its box)');
      if (d.frac < MIN_FRAC) low[r.code] = 1;
    });
    check(r.out <= MAX_OUT, r.code + ': nothing changes outside the circles (' + r.out + ' px)');
    if (r.out > MAX_OUT) low[r.code] = 1;
  });
  // every look shows every change kind somewhere
  S.LOOK_LIST.forEach((lk) => S.TYPES.forEach((ty) => check(worst[lk + ' ' + ty] != null, lk + ' uses ' + ty)));
  check(outside.length === 0, 'no outside requests (' + outside.length + ')');
  console.log('worst % of box per look and kind: ' + Object.keys(worst).sort().map((k) => k + ' ' + (worst[k] * 100).toFixed(1)).join(', '));
  if (Object.keys(low).length) console.log('hard to see: ' + Object.keys(low).join(','));
  if (process.argv.includes('--skip') && Object.keys(low).length) {
    const f = path.join(ROOT, 'tools', 'spotdiff-skip.json'), old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
    fs.writeFileSync(f, JSON.stringify([...new Set(old.concat(Object.keys(low)))].sort()) + '\n');
  }
  if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify({ res, worst }, null, 1));
  await browser.close();
  console.log(`e2e-spotdiff-looks: ${jobs.length} pictures in ${Math.round((Date.now() - t0) / 1000)} s, ${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

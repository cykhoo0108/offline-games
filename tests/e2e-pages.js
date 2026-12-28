// Smoke test (v1.251.3, critic 2026-12-29): opens every page of the app at 390 and 320 wide and checks it has no
// script error, no Content-Security-Policy violation, no outside request, and that every deferred meta file ran
// (the Passport, OGLink, is there once the page has loaded). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-pages.js [outDir] [--only=<part of a page path>]
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const PORT = freePortSync();
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);   // --only=<part of a page path>
const BASE = `http://127.0.0.1:${PORT}/`;
const PAGES = execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  .map((f) => f.replace(/index\.html$/, '')).filter((f) => !ONLY || f.includes(ONLY));

let pass = 0, fail = 0;
function check(ok, msg) { if (ok) pass++; else { fail++; console.log('FAIL ' + msg); } }

(async () => {
  const server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  try {
    for (const W of [390, 320]) {
      const ctx = await browser.newContext({ viewport: { width: W, height: 800 }, hasTouch: true, serviceWorkers: 'block' });
      await ctx.addInitScript(() => {
        window.__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => { window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || '')); });
      });
      for (const p of PAGES) {
        const page = await ctx.newPage(), errors = [], outside = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
        page.on('request', (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) outside.push(u); });
        await page.goto(BASE + p, { waitUntil: 'load' }).catch((e) => errors.push('goto ' + e.message));
        await page.waitForTimeout(400);
        const st = await page.evaluate(() => ({
          csp: window.__csp, meta: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
          link: !document.querySelector('script[src$="js/link.js"]') || !!window.OGLink,
          inline: [].filter.call(document.querySelectorAll('script'), (s) => !s.src).length,
        })).catch((e) => ({ csp: ['evaluate ' + e.message], meta: false, link: false, inline: -1 }));
        const at = p + ' @' + W;
        check(!errors.length, at + ' errors: ' + errors.slice(0, 3).join(' | '));
        check(!st.csp.length, at + ' CSP violations: ' + st.csp.slice(0, 3).join(' | '));
        check(!outside.length, at + ' outside requests: ' + outside.slice(0, 3).join(' '));
        check(st.link, at + ' the deferred Passport files ran (OGLink)');
        if (!/^stats\/$/.test(p)) check(st.meta && st.inline === 0, at + ' has the CSP meta and no inline script');
        await page.close();
      }
      await ctx.close();
    }
  } finally { await browser.close(); server.kill(); }
  console.log(`e2e-pages: ${pass} pass, ${fail} fail, ${PAGES.length} pages x 2 widths`);
  process.exit(fail ? 1 : 0);
})();

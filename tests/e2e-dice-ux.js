// Pip Climb v1.268.3 UX fixes (offline-apps-design/pip-ux/fix-v1.268.3), light only, Short text and Icon text on:
// - the fight's foe head: an elite (Burrow Herald) and a boss with 5 marks, 3 statuses and -10 (Cairn Mother) at
//   320 x 568, 362 x 720, 390 x 664 and 844 x 390: nothing overlaps, the name is one line, the statuses have their own
//   row, no card line is cut mid-word, the board fits (not 320 x 568: 4 dice and Aim take 2 rows there, as before);
// - Dull said out loud: a 1 on Field Kit previews 'heal 1 − 1 Dull = 0' and the log says 'Dull: your 1 lost 1.';
// - a camp: HP now, what Sleep makes it, an upgrade's Now / Then, Magic Quiver+'s 3 arrows, drop cards not cut;
// - the artifact and gift sheet: no line made of only an icon or only ')', a gift's But: on its own line.
// Usage: node tests/e2e-dice-ux.js [shotsDir]   (needs Playwright; E2E_CHROME optional)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv[2] || '';
const PORT = require('./e2e-port').freePortSync();
const GAME = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/games/dice/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) pass++; else { fail++; console.log('FAIL ' + what); } };

// The run each section starts from (the page reads it back paused; Resume).
function setup(kind) {
  localStorage.setItem('og.dice.tut.v1', '1'); localStorage.setItem('og.theme.v1', 'light');
  localStorage.setItem('og.dice.speed.v1', 'off'); localStorage.setItem('og.dice.short.v1', '1'); localStorage.setItem('og.dice.icons.v1', 'on');
  const s = Dice.newRun('R3AAN-69752'); Dice.enter(s, 0);
  if (kind === 'boss') {
    s.floor = 2; s.cleared = [[], [], []]; s.path = [[], [], []]; s.at = Dice.mapOf(s).boss; s.path[1] = [s.at];
    Dice.startFight(s, 'cairn', 0, false, false);
    const f = s.fight; f.traits = ['oddeven', 'grows', 'hextouch']; f.guard = 1; f.crown = true; f.burn = 2; f.corrode = 6; f.fweak = 3;
    f.max = 98; f.turnHp = 61; f.hp = 51; f.weak = 1; s.hp = 22; s.maxHp = 23;
    s.gear = [{ id: 'acid', up: 1, path: 'A', n: 'lift' }, { id: 'dodge' }, { id: 'trap' }, { id: 'fieldkit', up: 1 }, { id: 'volley', up: 1 }, { id: 'forked' }];
    f.dice = [4, 1, 5, 2].map((v) => ({ v, on: -1 }));
  } else if (kind === 'herald') {
    const f = s.fight; f.foe = 'herald'; f.elite = true; f.traits = ['greedy', 'dull']; f.guard = 1; f.block = 1; f.corrode = 6; f.fweak = 1;
    f.hp = 35; f.max = 60; f.turnHp = 35; f.mute = 1; s.hp = 10; s.maxHp = 22;
    s.gear = [{ id: 'acid', dn: 1 }, { id: 'dodge' }, { id: 'trap' }, { id: 'luck2', up: 1 }, { id: 'nock' }, { id: 'fieldkit' }];
    f.dice = [4, 1, 5, 2].map((v) => ({ v, on: -1 }));
    s.arts = ['edge', 'coal', 'restless', 'prism']; s.gifts = ['keys', 'load'];
  } else {   // a camp
    s.fight = null; s.phase = 'rest'; s.hp = 23; s.maxHp = 40; s.gold = 80;
    s.gear = [{ id: 'acid', up: 1, path: 'A' }, { id: 'dodge' }, { id: 'trap' }, { id: 'fieldkit', up: 1, n: 'again' }, { id: 'volley', up: 1 }, { id: 'forked' }];
    s.offer = [{ t: 'rest', n: 12 }, { t: 'up', id: 'dodge', cost: 30 }, { t: 'gear', id: 'magic', up: true }, { t: 'gear', id: 'torch' }];
  }
  localStorage.setItem('og.dice.v2', JSON.stringify(s));
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { await sleep(150); try { if ((await fetch(GAME)).ok) break; } catch (e) { /* not up */ } }
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const open = async (w, h, kind) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(GAME); await p.waitForFunction(() => window.Dice && window.__dice, null, { timeout: 20000 });
    await p.evaluate(setup, kind);
    await p.reload(); await p.waitForFunction(() => window.__dice, null, { timeout: 20000 });
    if (await p.isVisible('#resume')) await p.click('#resume');
    await p.waitForSelector(kind === 'camp' ? '#picks .pick' : '#fight.on'); await sleep(400);
    return { ctx, p };
  };
  const shot = async (p, name, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); };
  try {
    // ---- the foe head ----
    for (const kind of ['herald', 'boss']) for (const [w, h] of [[320, 568], [362, 720], [390, 664], [844, 390]]) {
      const { ctx, p } = await open(w, h, kind), tag = kind + ' ' + w + 'x' + h;
      const r = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), bad = [];
        const list = ['#foe-art', '#foe-name', '#foe-where', '#foe-hpbox', '#foe-hp', '#intent'].map((q) => document.querySelector(q))
          .concat([...document.querySelectorAll('#foe-marks .fmark, #foe-fx .fx-chip')]).filter((e) => e && R(e).width);
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          if (list[i].contains(list[j]) || list[j].contains(list[i])) continue;
          const a = R(list[i]), b = R(list[j]);
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push((list[i].id || list[i].textContent) + ' x ' + (list[j].id || list[j].textContent));
        }
        const nm = document.getElementById('foe-name'), lh = parseFloat(getComputedStyle(nm).lineHeight) || 20;
        const marks = [...document.querySelectorAll('#foe-marks .fmark')].map(R), chips = [...document.querySelectorAll('#foe-fx .fx-chip')].map(R);
        const cut = [...document.querySelectorAll('#gear .eq p, #gear .eq .words .wl')].filter((e) => getComputedStyle(e).overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
        return { bad, oneLine: R(nm).height < lh * 1.6, rows: !chips.length || Math.min(...chips.map((c) => c.top)) >= Math.max(...marks.map((m) => m.bottom)) - 1,
          cut, scroll: document.scrollingElement.scrollHeight - innerHeight, head: Math.round(R(document.querySelector('#fight .foe')).height) };
      });
      check(!r.bad.length, tag + ': nothing in the foe head overlaps: ' + r.bad.join(', '));
      check(r.oneLine, tag + ': the foe name is one line');
      check(r.rows, tag + ': the statuses sit in their own row under the marks');
      check(!r.cut.length, tag + ': no card line is cut sideways: ' + r.cut.join(' | '));
      check(r.head <= 160, tag + ': the foe head stays small: ' + r.head + ' px');
      if (!(w === 320 && h === 568)) check(r.scroll <= 1, tag + ': the board fits with no scroll: ' + r.scroll);
      await shot(p, 'ux-fight-' + kind + '-' + w + 'x' + h);
      if (kind === 'herald' && w === 362) {
        // Dull: lift the 1, the Field Kit card says why it heals 0; put it there: the log says so.
        await p.click('#tray .die[data-d="1"]'); await sleep(150);
        const pv = await p.textContent('#gear .eq[data-c="5"] .pv').catch(() => '');
        check(pv === 'heal 1 \u2212 1 Dull = 0', tag + ': Dull in the Field Kit preview: ' + pv);
        await p.click('#gear .eq[data-c="5"]'); await sleep(300);
        check(/Dull: your 1 lost 1\./.test(await p.textContent('#msg')), tag + ': the log says Dull cut the 1: ' + await p.textContent('#msg'));
        check(/A die showing 1 gives 1 less/.test(await p.getAttribute('#foe-marks [data-tip="dull"]', 'title')), tag + ': the Dull tag text');
        // The bag: artifacts and gifts. No line of only an icon or only ')'; a gift's But: on its own line.
        await p.click('#me-bag'); await p.waitForSelector('#asheet:not([hidden])'); await sleep(200);
        const lines = await p.evaluate(() => [...document.querySelectorAll('#asheet .alist li > span:not(.gtag)')].map((sp) => {
          const toks = [], walk = (n) => {
            if (n.nodeType === 3) { const t = n.textContent, re = /\S+/g; let m; while ((m = re.exec(t))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const b = rg.getBoundingClientRect(); if (b.width) toks.push([Math.round(b.top + b.height / 2), m[0]]); } }
            else if (n.nodeName.toLowerCase() === 'svg') { const b = n.getBoundingClientRect(); if (b.width) toks.push([Math.round(b.top + b.height / 2), '[i]']); }
            else n.childNodes.forEach(walk);
          };
          walk(sp);
          const rows = [];
          toks.forEach((t) => { const r = rows.find((x) => Math.abs(x.y - t[0]) < 6); if (r) r.t.push(t[1]); else rows.push({ y: t[0], t: [t[1]] }); });
          return rows.map((r) => r.t.join(' '));
        }));
        const bad = [];
        lines.forEach((ls) => ls.forEach((l) => { if (/^(\[i\]\s*)+$/.test(l) || /^[()\s]+$/.test(l)) bad.push(ls.join(' / ')); }));
        check(lines.length >= 6 && !bad.length, tag + ': artifact and gift rows: no icon-only or ")" line: ' + bad.join(' || '));
        const gd = await p.evaluate(() => { const g = document.querySelector('#asheet [data-gift="load"] .gdown'); return g ? getComputedStyle(g).display : ''; });
        check(gd === 'block', tag + ': Laden Pack: But: on its own line');
        check(lines.some((ls) => /Frozen/.test(ls.join(' '))), tag + ': Warm Coal names Frozen');
        await shot(p, 'ux-bag-' + w + 'x' + h);
      }
      await ctx.close();
    }
    // ---- DICE-1: at 320 the drawn dice stay 40 px, 8 px apart; a tap in the gap or just off the edge is that die ----
    for (const [w, h] of [[320, 568], [360, 640]]) {
      const { ctx, p } = await open(w, h, 'herald'), tag = 'dice hit ' + w + 'x' + h;
      await sleep(900);   // the roll-in animation ends
      check(await p.evaluate(() => [...document.querySelectorAll('#tray .die[data-d]')].map((d) => +d.dataset.d).join()) === '0,1,2,3', tag + ': dice in order');
      const rs = await p.evaluate(() => [...document.querySelectorAll('#tray .die[data-d]')].map((d) => { const r = d.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; }));
      check(rs.length === 4 && rs.every((r) => Math.round(r.w) === 40), tag + ': 4 dice drawn 40 px: ' + rs.map((r) => r.w.toFixed(1)).join(', '));
      const gap = rs.length > 1 ? Math.round(rs[1].l - rs[0].r) : 0;
      check(gap >= 8, tag + ': 8 px or more between dice: ' + gap);
      const zone = gap / 2 + 40 + Math.min(gap / 2, 6);
      check(zone >= 44, tag + ': each die answers taps across ' + zone + ' px (44+)');
      const lifted = () => p.evaluate(() => [...document.querySelectorAll('#tray .die.lift')].map((d) => +d.dataset.d));
      // In the gap, 3 px right of die 1: die 1 lifts.
      await p.touchscreen.tap(rs[1].r + 3, (rs[1].t + rs[1].b) / 2); await sleep(250);
      const a = await lifted();
      check(a.length === 1 && a[0] === 1, tag + ': a tap 3 px right of die 2 lifts die 2: ' + JSON.stringify(a));
      // Put die 2 back (a lifted die sits 4 px to the right), then 3 px left of die 3 (the same gap): die 3 lifts.
      const r1 = await p.evaluate(() => { const r = document.querySelector('#tray .die[data-d="1"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await p.touchscreen.tap(r1.x, r1.y); await sleep(250);   // the line above the tray can change, so measure again
      check((await lifted()).length === 0, tag + ': a second tap on die 2 puts it back');
      const r2 = await p.evaluate(() => { const r = document.querySelector('#tray .die[data-d="2"]').getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom }; });
      await p.touchscreen.tap(r2.l - 3, (r2.t + r2.b) / 2); await sleep(250);
      const b = await lifted();
      check(b.length === 1 && b[0] === 2, tag + ': a tap 3 px left of die 3 lifts die 3: ' + JSON.stringify(b));
      await shot(p, 'ux-dicehit-' + w + 'x' + h);
      await ctx.close();
    }
    // ---- a camp: HP, Sleep, an upgrade's Now / Then, the Magic Quiver's arrows, the drop grid ----
    for (const [w, h] of [[320, 568], [362, 720], [390, 844]]) {
      const { ctx, p } = await open(w, h, 'camp'), tag = 'camp ' + w + 'x' + h;
      check((await p.textContent('#pk-banner .pk-hp')) === 'HP 23 / 40', tag + ': HP now in the camp banner');
      check((await p.textContent('#picks .pick[data-i="0"] .ohp')) === 'HP 23 \u2192 35 / 40', tag + ': Sleep: what HP becomes');
      const ba = await p.evaluate(() => { const b = document.querySelector('#picks .pick[data-i="1"] .oba'); return b ? { t: b.textContent, m: [...b.querySelectorAll('mark')].map((m) => m.textContent), rows: b.children.length } : null; });
      check(ba && ba.rows === 2 && /^Now 6: Dodge one hit/.test(ba.t) && ba.m.indexOf('5+:') >= 0 && ba.m.indexOf('block') >= 0, tag + ': the upgrade shows Now and Duck+ with the change marked: ' + JSON.stringify(ba));
      const mq = await p.textContent('#picks .pick[data-i="2"] .orows');
      check(/1\u20132 Steel Arrow deal 6 through Guard/.test(mq) && /half \+3, burn 2/.test(mq) && /deal 3, Corrode \+2/.test(mq), tag + ': Magic Quiver+ shows its 3 arrows with the +: ' + mq);
      check(/Quest Kindle Steel/.test(await p.textContent('#picks .pick[data-i="3"]')), tag + ': the Torch offer says its quest');
      await p.click('#picks .pick[data-i="2"]'); await p.waitForSelector('#drop:not([hidden])'); await sleep(200);
      const cut = await p.evaluate(() => [...document.querySelectorAll('#drop-list .eq p, #drop-list .eq .words .wl, #picks .pick span')].filter((e) => getComputedStyle(e).overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
      check(!cut.length, tag + ': no offer or drop card line is cut: ' + cut.join(' | '));
      check(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), tag + ': no side scroll');
      await shot(p, 'ux-camp-' + w + 'x' + h, true);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  check(!errors.length, 'no page errors: ' + errors.join(' | '));
  console.log(`e2e-dice-ux: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();

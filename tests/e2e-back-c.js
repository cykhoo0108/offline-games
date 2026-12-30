// Part of tests/e2e-back.js (cases, see its header). Dev-only, not shipped.
const vis = (page, sel) => page.isVisible(sel);
const diceRun = async (page) => { await page.fill('#code-in', 'R-48213'); await page.click('#codeform button'); await page.waitForSelector('#map.on'); };
const diceInit = async (page) => { await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); }); };
const psFight = async (p) => {
  if (await vis(p, '#v-fight')) { if (await vis(p, '#ov [data-act="resume"]')) await p.click('#ov [data-act="resume"]'); return; }
  await p.click('#t-hill'); await p.click('#stages [data-place="s1"]'); await p.click('#ov [data-act="play"]'); await p.waitForSelector('#v-fight:not([hidden])');
};
module.exports = [
  // Pip Climb: run screens go to the cover (run kept, Continue); a live fight has no header: Back opens Pause.
  { id: 'dice', name: 'map', url: 'games/dice/index.html', init: diceInit, reach: diceRun,
    landed: async (p) => (await vis(p, '#cover.on')) && vis(p, '#continue') },
  { id: 'dice', name: 'fight', url: 'games/dice/index.html', init: diceInit, header: false,
    reach: async (p) => { if (await vis(p, '#fight.on')) return; await diceRun(p); await p.click('#go'); await p.waitForSelector('#fight.on'); },
    landed: (p) => vis(p, '#pause-ov:not([hidden])') },
  { id: 'dice', name: 'practice', url: 'games/dice/index.html', init: async (p) => { await p.evaluate(() => localStorage.clear()); },
    reach: async (p) => { await p.click('#new'); await p.waitForSelector('#fight.on'); },
    landed: (p) => vis(p, '#cover.on') },
  // Bug Path: the stage (play, paused, the result) goes Home with the run kept (Continue).
  { id: 'bugpath', name: 'stage', url: 'games/bugpath/index.html', init: async (p) => { await p.evaluate(() => localStorage.clear()); },
    reach: async (p) => {
      if (await p.evaluate(() => BugPath.ui.mode === 'play')) return;
      await p.evaluate(() => { if (!document.querySelector('.wmap:not([hidden]) .mapb[data-map="1"]')) BugPathUI.showWorld(BugPath.worldOf(1).id); });
      for (let i = 0; i < 3 && await p.evaluate(() => BugPath.ui.mode === 'pick'); i++) {
        if (await vis(p, '#cont-go')) { await p.click('#cont-go'); break; }
        await p.waitForFunction(() => !BugPathHouse.walking); await p.click('.mapb[data-map="1"]');
        if (await vis(p, '#leave')) await p.click('#leave-go');
      }
      if (await p.evaluate(() => BugPath.ui.mode === 'kit')) await p.click('#go');
      await p.waitForFunction(() => BugPath.ui.mode === 'play');
    },
    landed: (p) => p.evaluate(() => BugPath.ui.mode === 'pick' && !document.getElementById('home').hidden) },
  { id: 'bugpath', name: 'result', url: 'games/bugpath/index.html', init: async (p) => { await p.evaluate(() => localStorage.clear()); },
    reach: async (p) => {
      await p.evaluate(() => BugPathUI.showWorld(BugPath.worldOf(1).id));
      for (let i = 0; i < 3 && await p.evaluate(() => BugPath.ui.mode === 'pick'); i++) {
        if (await vis(p, '#cont-go')) { await p.click('#cont-go'); break; }
        await p.waitForFunction(() => !BugPathHouse.walking); await p.click('.mapb[data-map="1"]');
        if (await vis(p, '#leave')) await p.click('#leave-go');
      }
      await p.waitForFunction(() => BugPath.ui.mode === 'play');
      await p.evaluate(() => { const s = BugPath.ui.s; s.wave = s.waves - 1; s.lives = 12; BugPath.ui.start(); s.queue = []; s.bugs = []; BugPath.ui.step(2); });
      await p.waitForFunction(() => BugPath.ui.mode === 'over');
    },
    landed: (p) => p.evaluate(() => BugPath.ui.mode === 'pick' && !document.getElementById('home').hidden) },
  // Pip Swirl: the fight's Back opens Pause (armed again); on Pause the phone's back is Pause's Camp (the fight kept).
  { id: 'pipswirl', name: 'fight', url: 'games/pipswirl/index.html', reach: psFight,
    landed: async (p) => (await vis(p, '#v-fight')) && /Paused/.test(await p.textContent('#ov-panel')) && vis(p, '#ov') },
  { id: 'pipswirl', name: 'pause', url: 'games/pipswirl/index.html', header: false,
    reach: async (p) => { await psFight(p); await p.click('#b-pause'); await p.waitForSelector('#ov:not([hidden])'); },
    landed: async (p) => (await vis(p, '#v-camp')) && p.isHidden('#ov') },
];

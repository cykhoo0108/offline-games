// Part of tests/e2e-back.js (cases, see its header). Dev-only, not shipped.
const vis = (page, sel) => page.isVisible(sel);
const diceRun = async (page) => { await page.fill('#code-in', 'R-48213'); await page.click('#codeform button'); await page.waitForSelector('#map.on'); };
const diceInit = async (page) => { await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.dice.tut.v1', '1'); }); };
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
];

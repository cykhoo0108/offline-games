// Part of tests/e2e-back.js (cases, see its header). Dev-only, not shipped.
const vis = (page, sel) => page.isVisible(sel);
const saved = (page, key) => page.evaluate((k) => { try { const s = JSON.parse(localStorage.getItem(k)); return !!(s && s.run); } catch (e) { return false; } }, key);
module.exports = [
  { id: 'pipdefenders', name: 'board', url: 'games/pipdefenders/index.html',
    reach: async (page) => { await page.click('#b-start'); await page.waitForSelector('#v-game:not([hidden])'); },
    landed: async (page) => await vis(page, '#v-home') && await vis(page, '#cont') && await saved(page, 'og.pipdefenders.v1') },
  { id: 'pipparade', name: 'fight', url: 'games/pipparade/index.html',
    reach: async (page) => {
      if (await vis(page, '#b-cont')) await page.click('#b-cont');   // the second pass lands on the world's map
      else if (!(await vis(page, '#b-start'))) await page.click('#b-play');
      if (!(await vis(page, '#v-game'))) await page.click('#b-start');
      await page.waitForSelector('#v-game:not([hidden])');
    },
    landed: async (page) => await vis(page, '#v-home') && !(await vis(page, '#ov')) && await saved(page, 'og.pipparade.v1') },
  { id: 'pipburrow', name: 'maze', url: 'games/pipburrow/index.html',
    reach: async (page) => { await page.click('#b-new'); await page.waitForSelector('#v-play:not([hidden])'); },
    landed: async (page) => await vis(page, '#v-home') && await vis(page, '#b-cont') },
  { id: 'pipburrow', name: 'map', url: 'games/pipburrow/index.html',
    reach: async (page) => { if (await vis(page, '#b-new')) await page.click('#b-new'); await page.waitForSelector('#v-play:not([hidden])'); await page.keyboard.press('m'); await page.waitForSelector('#v-map:not([hidden])'); },
    landed: async (page) => vis(page, '#v-play') },
  { id: 'tile', name: 'floor', url: 'games/tile/index.html',
    init: async (page) => { await page.evaluate(() => localStorage.setItem('og.tile.guide.v1', '1')); },
    reach: async (page) => { await page.click(await page.isVisible('#continue') ? '#continue' : '#new'); await page.waitForSelector('#play.on'); },
    landed: async (page) => await vis(page, '#cover.on') && await vis(page, '#continue') },
  { id: 'tile', name: 'guide', url: 'games/tile/index.html',
    reach: async (page) => { await page.click('#new'); await page.waitForSelector('#play.on'); },
    landed: async (page) => vis(page, '#cover.on') },
  { id: 'seabattle', name: 'setup', url: 'games/seabattle/index.html',
    reach: async (page) => { await page.click('#start'); await page.waitForSelector('#ready'); },
    landed: async (page) => vis(page, '#chooser') },
  { id: 'seabattle', name: 'battle', url: 'games/seabattle/index.html',
    init: async (page) => { await page.evaluate(() => { localStorage.setItem('og.seabattle.settings', JSON.stringify({ mode: 'classic', opp: 'cpu', cpu: 'easy' })); }); },
    reach: async (page) => { await page.click('#start'); await page.click('#random'); await page.click('#ready'); await page.waitForSelector('.sea-target'); },
    landed: async (page) => await vis(page, '#chooser') && await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('og.seabattle.v1') || 'null'); return !!g && g.phase === 'setup'; }) },   // asked (the runner accepts), then a new game
  { id: 'kingdoms', name: 'turn', url: 'games/kingdoms/index.html',
    reach: async (page) => { await page.click('#start'); await page.waitForSelector('#hud'); },
    landed: async (page) => vis(page, '#chooser') },
];

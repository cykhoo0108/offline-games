// Part of tests/e2e-back.js (cases, see its header). Dev-only, not shipped.
// Games whose play screen already had the right Back before the audit: kept under test here.
const vis = (page, sel) => page.isVisible(sel);
const puzzles = (id) => ({ id, name: 'puzzle play', url: `games/${id}/puzzles.html`,
  init: async (p) => { await p.evaluate(() => localStorage.clear()); },
  reach: async (p) => {
    if (await vis(p, '#scr-play')) return;
    if (!(await vis(p, '#scr-tiles'))) await p.click('#groups .tier');
    await p.click('#tiles .tile');
    await p.waitForSelector('#scr-play', { state: 'visible' });
  },
  landed: (p) => vis(p, '#scr-tiles') });
module.exports = [
  // Pip Swap: a level goes back to its world's map.
  { id: 'pipswap', name: 'play', url: 'games/pipswap/index.html',
    init: async (p) => { await p.evaluate(() => localStorage.clear()); },
    reach: async (p) => {
      if (await vis(p, '#v-play')) return;
      if (!(await vis(p, '.node[data-lv="1"]'))) await p.click('.wcard[data-w="0"]');
      await p.click('.node[data-lv="1"]'); await p.click('#lc-go');
      await p.waitForSelector('#v-play:not([hidden])');
    },
    landed: async (p) => (await vis(p, '#v-map')) && !(await vis(p, '#v-play')) },
  // Chess and Chinese Chess puzzles: a puzzle goes back to its group's tiles.
  puzzles('chess'),
  puzzles('xiangqi'),
];

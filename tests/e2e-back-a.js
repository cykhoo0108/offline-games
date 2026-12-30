// Part of tests/e2e-back.js (cases, see its header). Dev-only, not shipped.
const vis = (page, sel) => page.isVisible(sel);

// Pip Rails: New game > role > world > pencil > Start
async function railsStart(page, role) {
  const Pick = require('./e2e-piprails-pick');
  await page.click('#b-new');
  if (await page.isVisible('#ask.show')) await page.click('#ask-yes');
  await Pick.role(page, role);
  await Pick.world(page, 'my');
  if (role !== 'host') await page.click('[data-pen="orange"]');
  await page.click('[data-goals="off"]');
  await page.click('#b-start');
}
const railsHome = async (page) => (await vis(page, '#v-home')) && (await vis(page, '#b-cont'));

// Pip Hatchery: New game > mode > Start (solo then picks 3 goals)
async function hatchStart(page, mode) {
  await page.click('#b-new');
  if (await page.isVisible('#ask.show')) await page.click('#ask .primary');
  await page.click(`[data-mode="${mode}"]`);
  await page.click('#b-start');
}
const hatchHome = (page) => vis(page, '#v-home');

// Pip Atlas: New game > mode > Deal > Start (moles first: dig them in)
async function atlasStart(page, mode) {
  await page.click('#b-new');
  if (await page.isVisible('#ask.show')) await page.click('#ask-yes');
  await page.click(`[data-mode="${mode}"]`);
  await page.click('#b-deal');
  await page.click('#b-start');
}
const atlasCont = async (page) => (await vis(page, '#v-home')) && (await vis(page, '#b-cont')) && !(await vis(page, '#menu.show'));

// Pip Rows: the setup screen is home; a game in play shows Continue game there
const rowsSetup = async (page) => (await vis(page, '#v-setup')) && (await vis(page, '#cont'));
// Pip Porch: setup is home; a saved talk shows Go on (#resume) there
const porchReady = (page) => page.waitForSelector('html[data-ready="1"]');
const porchSeed = (page, level) => {
  const set = { mode: 'pass', names: ['Maya', 'Sam'] }, v = { v: 1, set };
  if (level) { const t = require('../games/porch/porch.js').newTalk({ names: set.names, seed: 3 }); t.pend = 'level'; t.card = null; v.talk = t; }
  // off the game page first: its pagehide save would write over the seed
  return page.goto(new URL('../../credits.html', page.url()).href).then(() => page.evaluate((x) => { localStorage.setItem('og.fx.v1', JSON.stringify({ on: false })); localStorage.setItem('og.porch.v1', JSON.stringify(x)); }, v));
};

module.exports = [
  { id: 'piprows', name: 'play (vs computer)', url: 'games/piprows/index.html',
    reach: async (page) => {
      if (await vis(page, '#v-play')) { await page.click('#new'); }
      await page.click('#pick-solo'); await page.click('#start'); await page.waitForSelector('#v-play:not([hidden])');
    },
    landed: rowsSetup },
  { id: 'piprows', name: 'play after a reload (saved game opens on play)', url: 'games/piprows/index.html',
    reach: async (page) => {
      if (!(await vis(page, '#v-play'))) { if (!(await vis(page, '#v-setup'))) await page.click('#new'); await page.click('#pick-solo'); await page.click('#start'); }
      await page.reload(); await page.waitForSelector('#v-play:not([hidden])');
    },
    landed: rowsSetup },
  { id: 'piprows', name: 'host screen', url: 'games/piprows/index.html',
    reach: async (page) => {
      if (!(await vis(page, '#v-setup'))) await page.click('#new');
      await page.click('#pick-table'); await page.click('[data-ph="host"]'); await page.click('#start');
      await page.waitForSelector('#v-host:not([hidden])');
    },
    landed: rowsSetup },
  { id: 'porch', name: 'talk', url: 'games/porch/index.html',
    init: (page) => porchSeed(page, false),
    reach: async (page) => {
      await porchReady(page); await page.click('#b-start');
      if (await vis(page, '#confirm.show')) await page.click('#cf-yes');
      await page.waitForSelector('#v-talk:not([hidden])');
    },
    landed: async (page) => (await vis(page, '#v-setup')) && (await vis(page, '#resume')) },
  { id: 'porch', name: 'level change', url: 'games/porch/index.html',
    init: (page) => porchSeed(page, true),
    reach: async (page) => { await porchReady(page); await page.click('#b-resume'); await page.waitForSelector('#v-level:not([hidden])'); },
    landed: async (page) => (await vis(page, '#v-setup')) && (await vis(page, '#resume')) },
  { id: 'pipatlas', name: 'play (solo, menu open)', url: 'games/pipatlas/index.html',
    reach: async (page) => {
      await page.reload(); await page.waitForSelector('#v-home:not([hidden])');
      if (await vis(page, '#b-cont')) await page.click('#b-cont'); else await atlasStart(page, 'solo');
      for (let i = 0; i < 4 && await vis(page, '#v-mole'); i++) await page.click('#b-mole');
      await page.waitForSelector('#v-play:not([hidden])');
      await page.click('#b-menu');
    },
    header: false,   // the open menu covers the header; the phone's back closes it with the screen
    landed: atlasCont },
  { id: 'pipatlas', name: 'play (solo)', url: 'games/pipatlas/index.html',
    reach: async (page) => {
      await atlasStart(page, 'solo');
      for (let i = 0; i < 4 && await vis(page, '#v-mole'); i++) await page.click('#b-mole');
      await page.waitForSelector('#v-play:not([hidden])');
    },
    landed: atlasCont },
  { id: 'pipatlas', name: 'hand the phone', url: 'games/pipatlas/index.html',
    reach: async (page) => { await atlasStart(page, 'pass'); await page.waitForSelector('#v-hand:not([hidden]), #v-mole:not([hidden])'); },
    landed: atlasCont },
  { id: 'pipatlas', name: 'host screen', url: 'games/pipatlas/index.html',
    reach: async (page) => { await atlasStart(page, 'host'); await page.waitForSelector('#v-host:not([hidden])'); },
    landed: atlasCont },
  { id: 'piphatchery', name: 'goals', url: 'games/piphatchery/index.html',
    reach: async (page) => { await hatchStart(page, 'solo'); await page.waitForSelector('#v-goals:not([hidden])'); },
    landed: hatchHome },
  { id: 'piphatchery', name: 'play (solo, menu open)', url: 'games/piphatchery/index.html',
    reach: async (page) => {
      await page.reload(); await page.waitForSelector('#v-home:not([hidden])');
      if (await vis(page, '#b-cont')) await page.click('#b-cont');
      else {
        await hatchStart(page, 'solo'); await page.waitForSelector('#v-goals:not([hidden])');
        for (let i = 0; i < 3; i++) await page.click('#goals [data-goal] >> nth=' + i);
        await page.click('#b-goals');
      }
      await page.waitForSelector('#v-play:not([hidden])');
      await page.click('#b-menu');
    },
    header: false,   // the open menu covers the header; the phone's back closes it with the screen
    landed: async (page) => (await hatchHome(page)) && (await vis(page, '#b-cont')) && !(await vis(page, '#menu.show')) },
  { id: 'piphatchery', name: 'play (solo)', url: 'games/piphatchery/index.html',
    reach: async (page) => {
      await hatchStart(page, 'solo'); await page.waitForSelector('#v-goals:not([hidden])');
      for (let i = 0; i < 3; i++) await page.click('#goals [data-goal] >> nth=' + i);
      await page.click('#b-goals'); await page.waitForSelector('#v-play:not([hidden])');
    },
    landed: async (page) => (await hatchHome(page)) && (await vis(page, '#b-cont')) },
  { id: 'piphatchery', name: 'hand the phone', url: 'games/piphatchery/index.html',
    reach: async (page) => { await hatchStart(page, 'pass'); await page.waitForSelector('#v-hand:not([hidden])'); },
    landed: async (page) => (await hatchHome(page)) && (await vis(page, '#b-cont')) },
  { id: 'piphatchery', name: 'host screen', url: 'games/piphatchery/index.html',
    reach: async (page) => { await hatchStart(page, 'host'); await page.waitForSelector('#v-host:not([hidden])'); },
    landed: async (page) => (await hatchHome(page)) && (await vis(page, '#b-cont')) },
  { id: 'piprails', name: 'play (solo)', url: 'games/piprails/index.html',
    reach: async (page) => { await railsStart(page, 'solo'); await page.waitForSelector('#v-play:not([hidden])'); },
    landed: railsHome },
  { id: 'piprails', name: 'host screen', url: 'games/piprails/index.html',
    reach: async (page) => { await railsStart(page, 'host'); await page.waitForSelector('#v-host:not([hidden])'); },
    landed: railsHome },
];

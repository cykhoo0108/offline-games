// Test helper (v1.251.0): buttons that moved into the shared More sheet (js/more.js) can still be clicked by id.
// patch(browser) wraps every page it makes: page.click / page.tap / page.locator(sel).click on a button inside
// the closed sheet first opens it (as a player taps More), clicks, then closes it again if it is still open
// (a toggle keeps it open), so the next tap on the board is not under the sheet. Dev-only, not shipped.
const OPEN = (sel) => {
  let e = null;
  try { e = document.querySelector(sel); } catch (err) { return false; }
  const s = document.getElementById('more-sheet');
  if (!e || !s || !s.hidden || !s.contains(e) || !window.MoreSheet) return false;
  window.MoreSheet.open();
  return true;
};
const CLOSE = () => { if (window.MoreSheet && window.MoreSheet.isOpen()) window.MoreSheet.close(false); };

function wrapPage(page) {
  if (page.__more) return page;
  page.__more = true;
  for (const name of ['click', 'tap', 'dblclick']) {
    const orig = page[name].bind(page);
    page[name] = async (sel, opts) => {
      const opened = typeof sel === 'string' && await page.evaluate(OPEN, sel).catch(() => false);
      try { return await orig(sel, opts); } finally { if (opened) await page.evaluate(CLOSE).catch(() => {}); }
    };
  }
  const loc = page.locator.bind(page);
  page.locator = (sel, opts) => {
    const l = loc(sel, opts);
    const orig = l.click.bind(l);
    l.click = async (o) => {
      const opened = typeof sel === 'string' && await page.evaluate(OPEN, sel).catch(() => false);
      try { return await orig(o); } finally { if (opened) await page.evaluate(CLOSE).catch(() => {}); }
    };
    return l;
  };
  return page;
}
function wrapContext(ctx) {
  if (ctx.__more) return ctx;
  ctx.__more = true;
  const np = ctx.newPage.bind(ctx);
  ctx.newPage = async (...a) => wrapPage(await np(...a));
  ctx.on('page', (p) => wrapPage(p));
  return ctx;
}
function patch(browser) {
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => wrapContext(await nc(...a));
  const np = browser.newPage.bind(browser);
  browser.newPage = async (...a) => wrapPage(await np(...a));
  return browser;
}
module.exports = { patch, wrapPage };

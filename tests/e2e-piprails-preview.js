// Browser checks for Pip Rails' map preview (v1.220.0): on the world step, See the whole map opens the world's real
// map (the board's renderer: 52 stops, the hub, 8 flyovers, 4 start rings) on the side picked, full screen; the sheet's
// A / B switch shows the other side and leaves the pick alone; + zooms in (the viewBox shrinks), a drag pans, - goes
// back to the whole map; X, Esc and Back close it and leave the setup screen on the world step. Called by
// tests/e2e-piprails.js once a screen size.
'use strict';
const Pick = require('./e2e-piprails-pick');

module.exports = async function preview(p, t) {
  const { tag, check, shot, fits, sleep } = t;
  const isOpen = () => p.evaluate(() => document.getElementById('mapview').classList.contains('show'));
  const onWorld = () => p.evaluate(() => !document.getElementById('v-setup').hidden && !document.getElementById('st-map').hidden);
  const info = () => p.evaluate(() => {
    const svg = document.getElementById('mv-map'), r = svg.getBoundingClientRect(), pr = document.querySelector('#mapview .mvbox').getBoundingClientRect();
    return { h: document.getElementById('mapview-h').textContent, vb: svg.getAttribute('viewBox').split(' ').map(Number), night: svg.classList.contains('night'),
      stops: svg.querySelectorAll('.stops .lamp').length, starts: svg.querySelectorAll('.stops circle[stroke-width="0.11"]').length,
      flys: svg.querySelectorAll('.flys .fly-ic').length, hub: svg.querySelectorAll('.hub').length,
      w: r.width, top: r.top, bottom: r.bottom, left: r.left, right: r.right, pl: pr.left, pr: pr.right, pb: pr.bottom, iw: innerWidth, ih: innerHeight,
      sw: document.documentElement.scrollWidth, pick: document.querySelector('#side-pick [aria-pressed="true"]').getAttribute('data-side') };
  });
  async function toWorld(map) {
    if (await p.isVisible('#v-home')) await p.click('#b-new'); else { await p.click('#b-menu'); await p.click('#m-new'); }
    if (await p.isVisible('#ask.show')) await p.click('#ask-yes');
    await p.waitForSelector('#v-setup:not([hidden])');
    await Pick.role(p, 'solo');
    await p.click(`#st-map .car-dot[data-dot="${Pick.MAPS.indexOf(map)}"]`);
  }

  // Malaysia, Night picked: the preview opens on B
  await toWorld('my');
  await p.click('#side-pick [data-side="B"]');
  check(await p.isVisible('#b-mapview'), `${tag} preview: See the whole map button on the world step`);
  await p.click('#b-mapview');
  await sleep(150);
  let v = await info();
  check(await isOpen(), `${tag} preview: opens`);
  check(v.h === 'Malaysia \u00b7 B Night' && v.night, `${tag} preview: Malaysia B at night (${v.h})`);
  check(v.stops === 52 && v.hub === 1 && v.flys === 8 && v.starts === 4, `${tag} preview: the real map (${v.stops} stops, ${v.hub} hub, ${v.flys} flyovers, ${v.starts} starts)`);
  check((v.w >= v.iw * 0.85 || v.bottom - v.top >= v.ih * 0.55) && v.left >= v.pl && v.right <= v.pr + 0.5 && v.bottom <= v.pb && v.bottom <= v.ih && v.sw <= v.iw, `${tag} preview: the map fills the width (or the height, on its side) and fits the screen ${JSON.stringify({ w: v.w, iw: v.iw, b: v.bottom, ih: v.ih })}`);
  check(await p.evaluate(() => document.activeElement && document.activeElement.id === 'mapview-x'), `${tag} preview: focus on Close`);
  await shot('preview-myb'); await fits('preview');
  // the other side, look only
  await p.click('#mv-side [data-mvside="A"]');
  v = await info();
  check(v.h === 'Malaysia \u00b7 A Day' && !v.night && v.stops === 0 && v.pick === 'B', `${tag} preview: A by day in the sheet, the pick stays B (${v.h}, pick ${v.pick})`);
  // zoom in, pan, zoom out
  const full = v.vb.slice();
  await p.click('#mv-in'); await p.click('#mv-in');
  v = await info();
  check(v.vb[2] < full[2] * 0.5, `${tag} preview: + zooms in (${v.vb.join(' ')})`);
  const box = await p.locator('#mv-map').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx - 60, cy - 40, { steps: 5 }); await p.mouse.up();
  const moved = (await info()).vb;
  check(moved[0] > v.vb[0] && moved[1] > v.vb[1], `${tag} preview: a drag pans (${v.vb.slice(0, 2).join()} -> ${moved.slice(0, 2).join()})`);
  await shot('preview-zoom');
  for (let i = 0; i < 4; i++) await p.click('#mv-out');
  check((await info()).vb.every((n, i) => Math.abs(n - full[i]) < 0.01), `${tag} preview: - goes back to the whole map`);
  // close: X, Esc, Back
  await p.click('#mapview-x');
  check(!(await isOpen()) && (await onWorld()), `${tag} preview: X closes, back on the world step`);
  await p.click('#b-mapview'); await sleep(100);
  check((await info()).h === 'Malaysia \u00b7 B Night', `${tag} preview: opens again on the pick`);
  await p.keyboard.press('Escape');
  check(!(await isOpen()) && (await onWorld()), `${tag} preview: Esc closes, still on the world step`);
  await p.click('#b-mapview'); await sleep(100);
  await p.goBack(); await sleep(200);
  check(!(await isOpen()) && (await onWorld()), `${tag} preview: Back closes it, still on the world step`);
  await p.goBack(); await sleep(200);
  check(await p.isVisible('#v-home'), `${tag} preview: then Back leaves setup as before`);
  // a tall world: the whole height fits
  await toWorld('vale');
  await p.click('#side-pick [data-side="A"]');
  await p.click('#b-mapview'); await sleep(150);
  v = await info();
  check(v.h === 'Hollowmere Vale \u00b7 A Day' && v.top >= 0 && v.bottom <= v.pb && v.flys === 8, `${tag} preview: a tall map fits (${v.h}, ${Math.round(v.top)}-${Math.round(v.bottom)} of ${v.ih})`);
  await shot('preview-vale');
  await p.click('#mapview-x');
  check(!(await isOpen()), `${tag} preview: closed`);
};

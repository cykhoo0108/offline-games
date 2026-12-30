// Pip Hatchery UI, part 12: "Learn to play". The first-open offer, the step bubble and the ring over one guided
// solo round (steps and checks in logic/learn.js). While it runs, U.learn is set: nothing is saved (ui/core.js),
// a tap off the ring is stopped here, and the guide turns to the panel each step needs. Stats are never touched.
(function (root) {
  'use strict';
  var U = root.HatchUI, L = root.HatchLearn, $ = U.$;
  var offerEl = $('lr-offer'), bub = $('lr-bub'), ring = $('lr-ring'), nEl = $('lr-n'), tEl = $('lr-t');
  var nextBtn = $('lr-next'), skipBtn = $('lr-skip'), playBtn = $('lr-play');
  var idx = -1, on = false, target = null, done = false;
  var PANE = { dice: 0, park: 1, lab: 2, crew: 3, score: 4 };

  function seen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function markSeen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* ignore */ } }
  function calm() { return !root.FX || !FX.on() || FX.reduced(); }
  function state() { return { g: U.G, pen: U.sel && U.sel.pen || null }; }

  // ---- the offer: first open, nothing saved ----
  function offer() {
    if (seen() || U.G || U.HOST || U.view !== 'v-home') return false;
    U.open('lr-offer');
    return true;
  }
  $('lr-yes').addEventListener('click', function () { U.close('lr-offer'); start(); });
  $('lr-no').addEventListener('click', function () { U.close('lr-offer'); markSeen(); });

  // ---- the guide ----
  function start() {
    U.close('lr-offer'); U.close('menu');
    U.learn = true;
    U.G = L.newGame(); U.HOST = null; U.seen = null; U.undo = []; U.sel = {}; U.pane = 0;
    on = true; done = false; idx = 0;
    document.body.classList.add('learning');
    U.go();
  }
  function stop(play) {
    on = false; idx = -1; target = null;
    bub.hidden = true; ring.hidden = true;
    document.body.classList.remove('learning');
    markSeen();
    U.learn = false;
    U.G = null; U.HOST = null; U.seen = null; U.undo = []; U.sel = {}; U.pane = 0;
    U.load();   // the saved game, as it was before the guide
    if (play === 'home') home0();
    else if (play) U.askNew();
    else if (U.G || U.HOST) U.go();
    else home0();
  }

  function draw() {
    if (!on) return;
    var st = state();
    if (L.over(st)) done = true;
    if (!done) idx = L.next(idx, st);
    if (idx >= L.FLAT.length) done = true;
    bub.hidden = false;
    bub.classList.toggle('end', done);
    if (done) {
      nEl.textContent = '';
      tEl.innerHTML = '<b>' + L.END.title + '</b> ' + L.END.text;
      nextBtn.hidden = true; skipBtn.hidden = true; playBtn.hidden = false;
      target = null;
      place();
      return;
    }
    var f = L.FLAT[idx], a = f.act;
    nEl.textContent = 'Step ' + (f.step + 1) + ' of ' + L.STEPS.length;
    tEl.textContent = a.text;
    nextBtn.hidden = !!a.done; skipBtn.hidden = false; playBtn.hidden = true;
    if (a.pane) U.toPane(PANE[a.pane], true);   // at once, also over a smooth Auto-jump still on its way
    target = document.querySelector('#v-play ' + a.ring);
    if (target) target.scrollIntoView({ block: 'nearest' });
    place();
  }
  // The ring hugs the target; the bubble sits below it, or above when there is no room below.
  function place() {
    if (!on || bub.hidden) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, pad = 5, gap = 10;
    ring.classList.toggle('pulse', !calm());
    if (!target || !target.isConnected) {
      ring.hidden = true;
      bub.style.width = ''; bub.style.left = '8px'; bub.style.right = '8px'; bub.style.bottom = '';
      bub.style.top = Math.max(8, ($('strip').getBoundingClientRect().bottom || 0) + 8) + 'px';
      return;
    }
    var r = target.getBoundingClientRect();
    ring.hidden = false;
    ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px';
    ring.style.width = (r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px';
    var w = Math.min(340, vw - 16), h = bub.offsetHeight;
    var x = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2));
    var below = r.bottom + pad + gap, above = r.top - pad - gap - h, y;
    if (below + h <= vh - 8) y = below;
    else if (above >= 8) y = above;
    else y = vh - r.bottom > r.top ? below : Math.max(8, above);
    bub.style.right = ''; bub.style.bottom = '';
    bub.style.left = x + 'px'; bub.style.width = w + 'px'; bub.style.top = y + 'px';
  }
  function later() { if (on) setTimeout(draw, 0); }

  // Only the ringed thing (and the bubble, and Exit) takes a tap while the guide runs.
  document.addEventListener('click', function (e) {
    if (!on || done) return;
    var t = e.target;
    if (bub.contains(t) || (t.closest && t.closest('[data-exit]'))) return;
    if (target && target.contains(t)) { later(); return; }
    e.preventDefault(); e.stopPropagation();
    U.toast('Tap the one in the ring.');
  }, true);
  document.addEventListener('keydown', function (e) {
    if (on && !done && /^([1-5]|Arrow\w+)$/.test(e.key) && !bub.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  nextBtn.addEventListener('click', function () {
    if (!on || done || L.FLAT[idx].act.done) return;
    idx++;
    draw();
  });
  skipBtn.addEventListener('click', function () { stop(false); });
  playBtn.addEventListener('click', function () { stop(true); });
  // Redraw after the game redraws (every change goes through U.go).
  var go0 = U.go, home0 = U.home;
  // Back, Esc or the phone's back during the guide (all go to U.home): leave the guide, nothing kept.
  U.home = function () { if (on) stop('home'); else home0.apply(this, arguments); };
  U.go = function () { var r = go0.apply(this, arguments); later(); return r; };
  root.addEventListener('resize', function () { if (on) draw(); });
  document.addEventListener('scroll', function () { place(); }, true);
  ['b-learn', 'how-learn', 'm-learn'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', start); });

  U.learnOn = function () { return on; };
  root.HatchLearnUI = { start: start, offer: offer, get on() { return on; }, get act() { return idx; }, get done() { return done; } };
  offer();
})(typeof window !== 'undefined' ? window : globalThis);

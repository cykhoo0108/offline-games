// Pip Rails UI: Learn to play. The first-open offer on Home, the guided learner round on the real map screen (a
// bubble with one thing to do and a ring on where to tap; it waits for the tap) and the replay buttons (How to play,
// Menu). Steps: logic/learn.js. The lesson game is never saved or counted (G.lesson, G.recorded; ui/core.js U.save).
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, L = root.RailsLearn, $ = U.$, FX = root.FX;
  if (!L) return;
  var at = -1, raf = 0, timer = 0, busy = false;
  var bubble, ring, countEl, sayEl, nextBtn, skipBtn, playBtn, offer;

  function seen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* storage blocked */ } }
  function wasSeen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function lesson() { return !!(U.G && U.G.lesson); }
  function running() { return at >= 0 && lesson(); }
  function still() { return !FX || !FX.on() || FX.reduced(); }

  // ---- the bubble and the ring ----
  function make() {
    if (bubble) return;
    ring = document.createElement('div');
    ring.className = 'learn-ring';
    ring.setAttribute('aria-hidden', 'true');
    bubble = document.createElement('div');
    bubble.className = 'learn-bubble';
    bubble.id = 'learn-bubble';
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-label', 'Learn to play');
    bubble.innerHTML = '<p class="learn-count" id="learn-count"></p><p class="learn-say" id="learn-say" aria-live="polite"></p>' +
      '<div class="learn-row"><button class="btn" type="button" id="learn-skip">Skip lesson</button>' +
      '<button class="btn primary" type="button" id="learn-next">Next</button>' +
      '<button class="btn primary" type="button" id="learn-play" hidden>Play</button></div>';
    document.body.appendChild(ring);
    document.body.appendChild(bubble);
    countEl = $('learn-count'); sayEl = $('learn-say');
    nextBtn = $('learn-next'); skipBtn = $('learn-skip'); playBtn = $('learn-play');
    nextBtn.addEventListener('click', function () { if (running() && L.STEPS[at] && L.STEPS[at].next) go(at + 1); });
    skipBtn.addEventListener('click', function () { stop(); U.home(); });
    playBtn.addEventListener('click', function () { stop(); U.home(); U.askNew(); });   // Home first: a saved game asks before it goes
    root.addEventListener('resize', later);
    root.addEventListener('scroll', later, { passive: true });
  }
  function later() { if (!raf && at >= 0) raf = requestAnimationFrame(function () { raf = 0; place(false); }); }

  function box(el) { if (!el) return null; var b = el.getBoundingClientRect(); return b.width || b.height ? { left: b.left, top: b.top, right: b.right, bottom: b.bottom } : null; }
  function hits(a, b) { return !!(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
  // A stop's place on screen: its ring when the card reaches it, else its point on the map (Zoom included).
  function stopBox(id) {
    var svg = $('map'), r = svg.querySelector('.ring[data-stop="' + id + '"]');
    if (r) return box(r);
    var s = R.MAP.stops[id], m = svg.getScreenCTM && svg.getScreenCTM();
    if (!s || !m) return null;
    var pt = svg.createSVGPoint(); pt.x = s.x; pt.y = s.y;
    var p = pt.matrixTransform(m), h = Math.max(14, 0.5 * m.a);
    return { left: p.x - h, top: p.y - h, right: p.x + h, bottom: p.y + h };
  }
  function target(step) {
    var S = U.G.sheet;
    if (step.ring === 'start') return stopBox(R.MAP.starts[L.PEN]);
    if (step.ring === 'stop') { var t = L.target(S); return t >= 0 ? stopBox(t) : null; }
    if (step.ring === 'flip') return box($('p-flip'));
    if (step.ring === 'lines') return box($('p-lines').querySelector('.ls.now') || $('p-lines'));
    return null;
  }
  // Ring the target; the bubble goes below, above, under the header or at the bottom: never on the ring if it can
  // help it, then not on the card in play, then on as little of the map as it can. scroll: first bring the target on screen.
  function place(scroll) {
    if (at < 0 || !bubble) return;
    var onPlay = U.view === 'v-play' && lesson();
    bubble.hidden = !onPlay;
    if (!onPlay) { ring.hidden = true; return; }
    if (at >= L.STEPS.length) { ring.hidden = true; spot(null); return; }
    var r = target(L.STEPS[at]), vh = innerHeight;
    if (scroll && r && (r.top < 12 || r.bottom > vh - 12)) {
      root.scrollBy(0, Math.round((r.top + r.bottom) / 2 - vh / 2));
      r = target(L.STEPS[at]);
    }
    ring.hidden = !r;
    ring.classList.toggle('still', still());
    if (r) {
      var g = 4;
      ring.style.left = Math.round(r.left - g) + 'px'; ring.style.top = Math.round(r.top - g) + 'px';
      ring.style.width = Math.round(r.right - r.left + 2 * g) + 'px'; ring.style.height = Math.round(r.bottom - r.top + 2 * g) + 'px';
    }
    spot(r, L.STEPS[at].ring === 'stop' ? box($('p-cardbtn')) : null);
  }
  // keep: a box the bubble should leave free too (the card in play, while you look for its shape)
  function spot(r, keep) {
    var vh = innerHeight, vw = document.documentElement.clientWidth, bw = Math.min(360, vw - 16), bh;
    bubble.style.width = bw + 'px';
    bh = bubble.offsetHeight;
    var ringBox = r && { left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 }, map = box($('mapbox'));
    var cx = r ? (r.left + r.right) / 2 : vw / 2, left = Math.max(8, Math.min(vw - bw - 8, Math.round(cx - bw / 2)));
    var bar = document.querySelector('.bar'), hd = Math.max(8, bar ? Math.round(bar.getBoundingClientRect().bottom) + 6 : 8);   // under the header: Exit and Menu stay free
    var tops = r ? [r.bottom + 14, r.top - 14 - bh, hd, vh - bh - 8] : [vh - bh - 8, hd];
    var best = null, bestBad = Infinity;
    tops.forEach(function (top) {
      top = Math.round(top);
      if (top < 8 || top + bh > vh - 8) return;
      var b = { left: left, top: top, right: left + bw, bottom: top + bh };
      var bad = (hits(b, ringBox) ? 8 : 0) + (hits(b, keep) ? 4 : 0) + (hits(b, map) ? 1 : 0);
      if (bad < bestBad) { best = top; bestBad = bad; }
    });
    if (best == null) best = Math.max(8, vh - bh - 8);
    bubble.style.left = left + 'px';
    bubble.style.top = best + 'px';
  }

  // ---- steps ----
  function go(i) {
    clearTimeout(timer);
    if (i >= L.STEPS.length) { finish(); return; }
    at = i;
    var step = L.STEPS[i];
    countEl.textContent = L.count(i);
    sayEl.textContent = step.say;
    nextBtn.hidden = !step.next;
    playBtn.hidden = true;
    skipBtn.hidden = false;
    bubble.classList.remove('end');
    place(true);
    if (step.next) nextBtn.focus();
  }
  function finish() {
    at = L.STEPS.length;
    countEl.textContent = 'All done';
    sayEl.innerHTML = '<b>' + L.END + '</b> ' + U.esc(L.endSay(U.G.sheet));
    nextBtn.hidden = true; skipBtn.hidden = true; playBtn.hidden = false;
    bubble.classList.add('end');
    $('p-flip').disabled = true;   // the learner round has no more cards
    place(false);
    playBtn.focus();
    if (FX && FX.on() && FX.confetti) FX.confetti();
  }
  // The real game's moves arrive as renders of the map screen.
  function onRender() {
    if (at < 0 || busy) return;
    if (!lesson()) { quit(); return; }   // the game left the lesson
    var S = U.G.sheet;
    if (at >= L.STEPS.length) { $('p-flip').disabled = true; place(false); return; }
    if (L.skipped(S)) { busy = true; U.undoBtn(); busy = false; sayEl.textContent = 'Let\u2019s draw this one. ' + L.STEPS[at].say; return; }
    var want = L.stepAt(L.stage(S), at);
    if (want !== at) { var to = want; ring.hidden = true; clearTimeout(timer); timer = setTimeout(function () { if (running()) go(to); }, want > at ? 350 : 0); return; }
    var step = L.STEPS[at];
    if (step.ring === 'stop') sayEl.textContent = $('p-ok').hidden ? step.say : L.PREVIEW;
    later();
  }
  var renderPlay = U.renderPlay;
  U.renderPlay = function () { renderPlay.apply(U, arguments); onRender(); };
  var show = U.show;
  U.show = function () { show.apply(U, arguments); if (at >= 0) { if (!lesson()) quit(); else later(); } };

  function start() {
    if (offer) offer.classList.remove('show');
    U.close('menu');
    make();
    if (U.G && !U.G.lesson) U.save();
    U.useMap(L.MAP);
    U.G = L.game(Date.now());
    U.trayOpen = false; U.playHl = null;
    at = 0;
    U.show('v-play');
    U.refresh();
    go(0);
  }
  // The lesson ends; Home loads the saved game (if any) again, as it was.
  function hide() { clearTimeout(timer); at = -1; if (bubble) { bubble.hidden = true; ring.hidden = true; } }
  function stop() { seen(); hide(); if (lesson()) U.G = null; }
  function quit() { seen(); hide(); }
  U.endLesson = stop;

  // ---- the offer, on Home at a first open with no game under way ----
  function showOffer() {
    offer = document.createElement('div');
    offer.className = 'overlay show learn-offer';
    offer.id = 'learn-offer';
    offer.setAttribute('role', 'dialog');
    offer.setAttribute('aria-modal', 'true');
    offer.setAttribute('aria-labelledby', 'learn-offer-h');
    offer.setAttribute('data-keep-exit', '');
    offer.innerHTML = '<div class="panel"><h2 id="learn-offer-h">New here?</h2><p>Learn in 1 minute. We draw one short line together.</p>' +
      '<div class="row"><button class="btn primary" type="button" id="learn-yes">Show me</button><button class="btn" type="button" id="learn-no">Skip</button></div></div>';
    document.body.appendChild(offer);
    $('learn-yes').addEventListener('click', start);
    $('learn-no').addEventListener('click', function () { seen(); offer.classList.remove('show'); });
    $('learn-yes').focus();
  }
  ['how-learn', 'm-learn'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', start); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && offer && offer.classList.contains('show')) { seen(); offer.classList.remove('show'); }
  });
  // After ui/main.js has opened Home. shortcut: browser tests (navigator.webdriver) get no offer, so other suites'
  // first opens are not covered by it; tests/e2e-piprails-learn.js clears webdriver to test it.
  document.addEventListener('DOMContentLoaded', function () {
    if (!wasSeen() && U.view === 'v-home' && !U.G && !navigator.webdriver) showOffer();
  });
  U.learn = { start: start, step: function () { return at; } };
})(typeof window !== 'undefined' ? window : globalThis);

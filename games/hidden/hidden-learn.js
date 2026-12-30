// Hidden Sums: Learn to play. The first-open offer, the guided lesson on the real worksheet (a bubble with one
// thing to do and a ring on where to tap; it waits for the tap) and the replay buttons (How to play, More).
// Steps: hidden-learn-steps.js. The lesson sum is never saved or counted (hidden-ui.js, window.HiddenUI).
(function () {
  'use strict';
  var L = window.HiddenLearn, UI = window.HiddenUI, FX = window.FX;
  if (!L || !UI) return;
  var $ = function (id) { return document.getElementById(id); };
  var at = -1, busy = false, wrong = false, raf = 0, nextTimer = 0;
  var bubble, ring, countEl, sayEl, nextBtn, skipBtn, playBtn, offer;

  function seen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* storage blocked */ } }
  function wasSeen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function running() { return at >= 0; }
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
      '<div class="learn-row"><button class="btn" type="button" id="learn-skip">Skip</button>' +
      '<button class="btn primary" type="button" id="learn-next">Next</button>' +
      '<button class="btn primary" type="button" id="learn-play" hidden>Play</button></div>';
    document.body.appendChild(ring);
    document.body.appendChild(bubble);
    countEl = $('learn-count'); sayEl = $('learn-say');
    nextBtn = $('learn-next'); skipBtn = $('learn-skip'); playBtn = $('learn-play');
    nextBtn.addEventListener('click', function () { if (running() && L.STEPS[at].next) go(at + 1); });
    skipBtn.addEventListener('click', function () { stop(); });
    playBtn.addEventListener('click', function () { stop(); });
    window.addEventListener('resize', later);
    window.addEventListener('scroll', later, { passive: true });
  }
  function later() { if (!raf && running()) raf = requestAnimationFrame(function () { raf = 0; place(false); }); }

  function rectOf(els) {
    var r = null;
    els.forEach(function (el) {
      if (!el) return;
      var b = el.getBoundingClientRect();
      if (!b.width && !b.height) return;
      r = r ? { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) }
        : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    });
    return r;
  }
  function hits(a, b) { return !!(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
  function targets(step) {
    if (!step) return { ring: [], keep: [] };
    if (step.ring) return { ring: step.ring.map(UI.box), keep: [] };
    return { ring: [UI.pad(step.v)], keep: [UI.box(step.box)] };
  }
  // Ring the targets; the bubble goes below, above, at the top or at the bottom: the one that covers the least,
  // never the ring if it can help it, then not the box being filled, then as little of the sheet as it can. scroll: first bring the ring (and that box) on screen.
  function place(scroll) {
    if (!running()) return;
    var step = L.STEPS[at], t = targets(step), vh = innerHeight, vw = document.documentElement.clientWidth;
    var r = rectOf(t.ring), keep = rectOf(t.keep), sheet = rectOf([$('sheet')]);
    if (scroll && r) {
      var all = rectOf(t.ring.concat(t.keep)), pad = 12;
      if (all.top < pad || all.bottom > vh - pad) {
        var h = all.bottom - all.top;
        var dy = h < vh - 2 * pad ? (all.top + all.bottom) / 2 - vh / 2 : r.top - pad;
        window.scrollBy(0, Math.round(dy));
        r = rectOf(t.ring); keep = rectOf(t.keep); sheet = rectOf([$('sheet')]);
      }
    }
    ring.hidden = !r;
    ring.classList.toggle('still', still());
    if (r) {
      var g = 4;
      ring.style.left = Math.round(r.left - g) + 'px'; ring.style.top = Math.round(r.top - g) + 'px';
      ring.style.width = Math.round(r.right - r.left + 2 * g) + 'px'; ring.style.height = Math.round(r.bottom - r.top + 2 * g) + 'px';
    }
    var bw = Math.min(360, vw - 16), bh = bubble.offsetHeight, ringBox = r && { left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 };
    var cx = r ? (r.left + r.right) / 2 : vw / 2, left = Math.max(8, Math.min(vw - bw - 8, Math.round(cx - bw / 2)));
    var bar = document.querySelector('.bar'), hd = Math.max(8, bar ? Math.round(bar.getBoundingClientRect().bottom) + 6 : 8);   // under the header: Exit and Menu stay free
    var tops = r ? [r.bottom + 14, r.top - 14 - bh, hd, vh - bh - 8] : [vh - bh - 8];
    var best = null, bestBad = Infinity;
    tops.forEach(function (top) {
      top = Math.round(top);
      if (top < 8 || top + bh > vh - 8) return;
      var box = { left: left, top: top, right: left + bw, bottom: top + bh };
      var bad = (hits(box, ringBox) ? 8 : 0) + (hits(box, keep) ? 4 : 0) + (hits(box, sheet) ? 1 : 0);
      if (bad < bestBad) { best = top; bestBad = bad; }
    });
    if (best == null) best = Math.max(8, vh - bh - 8);
    bubble.style.width = bw + 'px';
    bubble.style.left = left + 'px';
    bubble.style.top = best + 'px';
  }

  // ---- steps ----
  function go(i) {
    clearTimeout(nextTimer);
    if (i >= L.STEPS.length) { finish(); return; }
    at = i;
    wrong = false;
    var step = L.STEPS[i], st = UI.state();
    busy = true;
    if (!st || !st.lesson || st.mode !== step.mode) UI.lesson(L.puzzle(step.mode));
    if (step.box) UI.select(step.box);
    busy = false;
    countEl.textContent = L.count(i);
    sayEl.textContent = step.say;
    nextBtn.hidden = !step.next;
    playBtn.hidden = true;
    skipBtn.hidden = false;
    bubble.hidden = false;
    bubble.classList.remove('end');
    place(true);
    if (step.next) nextBtn.focus();
  }
  function finish() {
    at = L.STEPS.length;
    ring.hidden = true;
    countEl.textContent = 'All done';
    sayEl.innerHTML = '<b>' + L.END.title + '</b> ' + L.END.say;
    nextBtn.hidden = true; skipBtn.hidden = true; playBtn.hidden = false;
    bubble.classList.add('end');
    place(false);
    playBtn.focus();
    if (FX && FX.on() && FX.confetti) FX.confetti();
  }
  // The real game's moves arrive as renders (hidden-ui.js fires hidden:render).
  document.addEventListener('hidden:render', function () {
    if (!running() || busy || at >= L.STEPS.length) return;
    var st = UI.state();
    if (!st || !st.lesson) { quit(); return; }   // New, a tab or a code left the lesson
    var step = L.STEPS[at], res = L.check(step, st.grid);
    if (res === 'done') { ring.hidden = true; nextTimer = setTimeout(function () { go(at + 1); }, 450); return; }
    if (res === 'wrong' && !wrong) { wrong = true; sayEl.textContent = L.wrongSay(step); }
    if (step.box && !st.solved) UI.select(step.box);   // keep the lesson's box picked
    later();
  });

  function start() {
    if (offer) offer.classList.remove('show');
    make();
    if (window.MoreSheet) MoreSheet.close(false);
    var how = $('howto'); if (how) how.open = false;
    window.scrollTo(0, 0);
    go(0);
  }
  // Skip, Play, or left by the game itself: the lesson ends and the normal game is back as it was.
  function hide() { clearTimeout(nextTimer); at = -1; if (bubble) { bubble.hidden = true; ring.hidden = true; } }
  function stop() { seen(); hide(); UI.endLesson(); window.scrollTo(0, 0); }
  function quit() { seen(); hide(); }

  // ---- the offer, on a first open with no game under way ----
  function inProgress() {
    if (UI.started()) return true;
    return ['D', 'M'].some(function (m) {
      try {
        var s = JSON.parse(localStorage.getItem('og.hidden.' + m + '.v1'));
        return !!s && !s.solved && ((s.history && s.history.length) || s.hints > 0 || s.elapsed >= 1000);
      } catch (e) { return false; }
    });
  }
  function showOffer() {
    offer = document.createElement('div');
    offer.className = 'overlay show learn-offer';
    offer.id = 'learn-offer';
    offer.setAttribute('role', 'dialog');
    offer.setAttribute('aria-modal', 'true');
    offer.setAttribute('aria-labelledby', 'learn-offer-h');
    offer.setAttribute('data-keep-exit', '');
    offer.innerHTML = '<div class="panel"><h2 id="learn-offer-h">New here?</h2><p>Learn in 1 minute. We fill in one sum together.</p>' +
      '<div class="row"><button class="btn primary" type="button" id="learn-yes">Show me</button><button class="btn" type="button" id="learn-no">Skip</button></div></div>';
    document.body.appendChild(offer);
    $('learn-yes').addEventListener('click', start);
    $('learn-no').addEventListener('click', function () { seen(); offer.classList.remove('show'); });
    $('learn-yes').focus();
  }

  ['learn-how', 'learn-more'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', start); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && offer && offer.classList.contains('show')) { seen(); offer.classList.remove('show'); }
  });
  // shortcut: browser tests (navigator.webdriver) get no offer, so other suites' first opens are not covered by it;
  // tests/e2e-hidden-learn.js clears webdriver to test it.
  if (!wasSeen() && !UI.linked && !inProgress() && !navigator.webdriver) showOffer();
  window.HiddenLearnUI = { start: start, running: running };
})();

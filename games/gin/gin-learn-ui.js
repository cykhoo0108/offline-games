// Gin Rummy "Learn to play": the first-open offer, the step bubble and the ring. Steps and checks are in gin-learn.js;
// the game itself (gin-ui.js) plays the fixed hand, lets only the ringed move through (GinLearnUI.allow) and fires
// 'gin:render' after each draw. Nothing here is saved but the seen flag (og.gin.learn.v1).
(function () {
  'use strict';
  var L = window.GinLearn;
  var $ = function (id) { return document.getElementById(id); };
  var offerEl = $('lr-offer'), bub = $('lr-bub'), ring = $('lr-ring'), nEl = $('lr-n'), tEl = $('lr-t');
  var nextBtn = $('lr-next'), skipBtn = $('lr-skip'), playBtn = $('lr-play');
  var idx = -1, on = false, target = null;

  function seen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function markSeen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* ignore */ } }
  function ui() { return window.GinUI; }
  function state() {
    var U = ui(), H = U.H;
    return { moves: H.moves, sel: U.sel, end: H.end, turn: H.turn, phase: H.phase, thinking: U.thinking };
  }
  function calm() { return !window.FX || !FX.on() || FX.reduced(); }

  // ---- the offer on first open ----
  function offer() {
    if (seen()) return false;
    offerEl.classList.add('show');
    $('lr-yes').focus({ preventScroll: true });
    return true;
  }
  $('lr-yes').addEventListener('click', function () { offerEl.classList.remove('show'); start(); });
  $('lr-no').addEventListener('click', function () { offerEl.classList.remove('show'); markSeen(); ui().openSetup(); });

  // ---- the guide ----
  function start() {
    offerEl.classList.remove('show');
    var how = document.querySelector('details.howto');
    if (how) how.open = false;
    idx = 0; on = true;
    ui().startLearn();
    window.scrollTo(0, 0);
    draw();
  }
  function stop(play) {
    on = false; idx = -1;
    bub.hidden = true; ring.hidden = true;
    markSeen();
    ui().stopLearn(play);
  }
  function finish() { if (on) stop(true); }
  function allow(tk) { return on && idx >= 0 && idx < L.STEPS.length && L.allow(idx, tk); }

  function targetEl(r) {
    if (r === 'stock') return $('stock');
    if (r === 'pile') return $('pile');
    if (r === 'knock') return $('knock');
    if (r === 'hand') return $('hand');
    return document.querySelector('#hand .gc[data-c="' + r + '"]');
  }
  function draw() {
    if (!on) return;
    var U = ui();
    if (!U.S || !U.S.learn) { on = false; bub.hidden = true; ring.hidden = true; return; }
    var st = state();
    idx = L.next(idx, st);
    var end = idx >= L.STEPS.length || st.end;
    bub.hidden = false;
    bub.classList.toggle('end', !!end);
    if (end) {
      idx = L.STEPS.length;
      nEl.textContent = '';
      tEl.innerHTML = '<b>' + L.END.title + '</b> ' + L.END.text;
      nextBtn.hidden = true; skipBtn.hidden = true; playBtn.hidden = false;
      target = null;
    } else {
      var s = L.STEPS[idx];
      nEl.textContent = 'Step ' + (idx + 1) + ' of ' + L.STEPS.length;
      tEl.textContent = s.text;
      nextBtn.hidden = !s.info; nextBtn.disabled = !L.ready(idx, st);
      skipBtn.hidden = false; playBtn.hidden = true;
      target = targetEl(s.ring);
      if (target) {
        var r = target.getBoundingClientRect();
        if (r.top < 60 || r.bottom > window.innerHeight - 8) target.scrollIntoView({ block: 'center' });
      }
    }
    place();
  }
  // The ring hugs the target; the bubble goes below it, or above it when there is no room below.
  function place() {
    if (!on || bub.hidden) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, pad = 6, gap = 10;
    ring.classList.toggle('pulse', !calm());
    if (!target || !target.isConnected) {
      ring.hidden = true;
      bub.style.width = ''; bub.style.left = '8px'; bub.style.right = '8px';
      bub.style.top = 'max(8px, env(safe-area-inset-top))'; bub.style.bottom = '';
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
    else y = vh - r.bottom > r.top ? Math.max(below, vh - h - 8) : Math.max(8, Math.min(above, 8));
    bub.style.right = ''; bub.style.bottom = '';
    bub.style.left = x + 'px'; bub.style.width = w + 'px'; bub.style.top = y + 'px';
  }
  nextBtn.addEventListener('click', function () {
    if (!on || idx >= L.STEPS.length || !L.STEPS[idx].info || !L.ready(idx, state())) return;
    idx++;
    draw();
  });
  skipBtn.addEventListener('click', function () { stop(false); });
  playBtn.addEventListener('click', function () { stop(true); });
  document.addEventListener('gin:render', function () { if (on) setTimeout(draw, 0); });
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });
  document.querySelectorAll('[data-learn]').forEach(function (b) { b.addEventListener('click', start); });

  window.GinLearnUI = { offer: offer, start: start, allow: allow, finish: finish, get step() { return idx; }, get on() { return on; } };
})();

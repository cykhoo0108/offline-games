// Animal Chess "Learn to play": the first-open offer, the step bubble and the ring over the board.
// The steps are animalchess-learn-steps.js; the game is the real one (animalchess-ui.js runs it through the
// api it hands to ACLearn.init). The guided game writes no save, no stats. Seen: og.animalchess.learn.v1.
(function () {
  'use strict';
  var L = window.ACLearnSteps, X = window.AnimalChess;
  var api = null, at = -1, n0 = 0, on = false, raf = 0;
  var ring = null, bub = null, offer = null;

  function seen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* blocked: offer again next time */ } }
  function isSeen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function calm() { return !(window.FX && FX.on()) || (window.FX && FX.reduced()) || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  function build() {
    if (bub) return;
    ring = el('div', 'lrn-ring'); ring.setAttribute('aria-hidden', 'true'); ring.hidden = true;
    bub = el('div', 'lrn-bub', '<p class="lrn-n" id="lrn-n"></p><h2 class="lrn-h" id="lrn-h" hidden></h2><p class="lrn-say" id="lrn-say"></p>' +
      '<div class="lrn-row"><button class="btn lrn-skip" id="lrn-skip" type="button">Skip</button>' +
      '<button class="btn primary lrn-next" id="lrn-next" type="button">Next</button>' +
      '<button class="btn primary lrn-play" id="lrn-play" type="button">Play</button></div>');
    bub.setAttribute('role', 'region'); bub.setAttribute('aria-label', 'Learn to play'); bub.setAttribute('aria-live', 'polite');
    bub.hidden = true;
    document.body.appendChild(ring); document.body.appendChild(bub);
    bub.querySelector('#lrn-skip').addEventListener('click', function () { stop(false); });
    bub.querySelector('#lrn-next').addEventListener('click', function () { go(at + 1); });
    bub.querySelector('#lrn-play').addEventListener('click', function () { stop(true); });
  }
  function buildOffer() {
    offer = el('div', 'overlay lrn-offer', '<div class="panel"><h2 id="lrn-o-h">New here?</h2><p>Learn in 1 minute.</p>' +
      '<div class="row"><button class="btn primary" id="lrn-show" type="button">Show me</button><button class="btn" id="lrn-o-skip" type="button">Skip</button></div></div>');
    offer.id = 'lrn-offer';
    offer.setAttribute('role', 'dialog'); offer.setAttribute('aria-modal', 'true'); offer.setAttribute('aria-labelledby', 'lrn-o-h');
    document.body.appendChild(offer);
    offer.querySelector('#lrn-show').addEventListener('click', function () { offer.classList.remove('show'); start(); });
    offer.querySelector('#lrn-o-skip').addEventListener('click', function () { offer.classList.remove('show'); seen(); api.stop(true); });
  }

  // ---- the guided game ----
  function start() {
    build();
    var d = document.querySelector('details.howto'); if (d) d.open = false;
    if (window.MoreSheet && MoreSheet.isOpen()) MoreSheet.close(false);
    on = true;
    api.start(L.FEN, { update: update, reply: reply, end: end });
    go(0);
  }
  function go(k) {
    at = k; n0 = api.st().moves.length;
    var s = L.STEPS[k];
    if (!s) return;
    bub.hidden = false; bub.classList.remove('lrn-end');
    bub.querySelector('#lrn-n').textContent = 'Step ' + (k + 1) + ' of ' + L.STEPS.length;
    bub.querySelector('#lrn-h').hidden = true;
    bub.querySelector('#lrn-say').textContent = s.say;
    bub.querySelector('#lrn-next').hidden = !s.next;
    bub.querySelector('#lrn-play').hidden = true;
    bub.querySelector('#lrn-skip').hidden = false;
    var t = target();
    if (t) t.scrollIntoView({ block: 'center', inline: 'nearest' });
    place();
    if (s.next) bub.querySelector('#lrn-next').focus({ preventScroll: true });
  }
  function target() { var s = L.STEPS[at]; if (!s || !api) return null; var i = L.ring(s, api.sel()); return i >= 0 ? api.square(i) : null; }
  // After each render of the game: has the step been done? Then move the ring.
  function update() {
    if (!on || at < 0) return;
    var s = L.STEPS[at];
    if (s && L.done(s, api.st(), api.sel(), n0)) {
      if (s.reply || s.pick != null) { go(at + 1); return; }
      if (at + 1 < L.STEPS.length) { go(at + 1); return; }
    }
    place();
  }
  // Blue's turn: the step just played names Blue's set answer.
  function reply() { var k = at - 1; return L.reply(k); }
  function end() {
    if (!on) return;
    at = L.STEPS.length;
    ring.hidden = true;
    bub.classList.add('lrn-end');
    bub.querySelector('#lrn-n').textContent = '';
    var h = bub.querySelector('#lrn-h'); h.hidden = false; h.textContent = L.END.title;
    bub.querySelector('#lrn-say').textContent = L.END.say;
    bub.querySelector('#lrn-next').hidden = true; bub.querySelector('#lrn-skip').hidden = true;
    var p = bub.querySelector('#lrn-play'); p.hidden = false;
    seen();
    setTimeout(function () { if (on) { place(); p.focus({ preventScroll: true }); } }, 30);
  }
  function stop(play) {
    on = false; at = -1; seen();
    if (ring) ring.hidden = true;
    if (bub) bub.hidden = true;
    api.stop(play);
  }

  // ---- ring and bubble placement: the bubble sits above or below the ring, never on it ----
  function place() {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; placeNow(); });
  }
  function placeNow() {
    if (!on || !bub || bub.hidden) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, t = at < L.STEPS.length ? target() : null;
    var w = Math.min(340, vw - 16), bh;
    bub.style.width = w + 'px';
    bh = bub.offsetHeight;
    if (!t) {
      ring.hidden = true;
      bub.style.left = Math.round((vw - w) / 2) + 'px'; bub.style.top = Math.round(Math.max(8, (vh - bh) / 2)) + 'px';
      return;
    }
    var r = t.getBoundingClientRect(), pad = 4;
    ring.hidden = false;
    ring.classList.toggle('lrn-pulse', !calm());
    ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px';
    ring.style.width = (r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px';
    var cx = r.left + r.width / 2, left = Math.max(8, Math.min(vw - w - 8, cx - w / 2)), gap = 12, top;
    var below = vh - (r.bottom + pad + gap), above = r.top - pad - gap;
    if (below >= bh + 8) top = r.bottom + pad + gap;
    else if (above >= bh + 8) top = r.top - pad - gap - bh;
    else top = below >= above ? r.bottom + pad + gap : r.top - pad - gap - bh;
    bub.style.left = Math.round(left) + 'px'; bub.style.top = Math.round(top) + 'px';
  }
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });

  // While a step waits for a tap, only the ringed square (and the bubble, and Exit) can be tapped.
  document.addEventListener('click', function (e) {
    if (!on) return;
    var t = e.target;
    if ((bub && bub.contains(t)) || t.closest('.bar a')) return;
    var r = at < L.STEPS.length ? target() : null, s = L.STEPS[at];
    if (r && s && !s.next && r.contains(t)) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (at < L.STEPS.length) stop(false); else stop(true); return; }
    if ((bub && bub.contains(e.target)) || /^(Tab|Enter| )$/.test(e.key)) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  // animalchess-ui.js calls this once on open. Returns true when it shows the first-open offer.
  function init(a, fresh) {
    api = a;
    document.querySelectorAll('[data-learn]').forEach(function (b) { b.addEventListener('click', function () { if (offer) offer.classList.remove('show'); start(); }); });
    if (!fresh || isSeen()) return false;
    buildOffer();
    offer.classList.add('show');
    offer.querySelector('#lrn-show').focus();
    return true;
  }
  window.ACLearn = { init: init, get on() { return on; }, get step() { return at; } };
})();

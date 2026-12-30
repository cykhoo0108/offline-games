// Pip Defenders "Learn to play": the first-open offer, the step bubble and the ring. Steps: learn.js.
// The game is the real board (ui.js, through window.PDUI.learn); nothing is saved or counted.
// Seen: og.pipdefenders.learn.v1. Replay: the Learn to play buttons (data-learn) in How to play and the menu.
(function () {
  'use strict';
  var L = window.PDLearn, UI = window.PDUI;
  if (!L || !UI) return;
  var at = -1, on = false, raf = 0, main = document.getElementById('main');
  var ring = null, bub = null, offer = null;

  function seen() { try { localStorage.setItem(L.KEY, '1'); } catch (e) { /* blocked */ } }
  function isSeen() { try { return !!localStorage.getItem(L.KEY); } catch (e) { return true; } }
  function calm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || !!(window.FX && (!FX.on() || FX.reduced())); }
  function el(cls, html) { var e = document.createElement('div'); e.className = cls; e.innerHTML = html || ''; return e; }
  function $(id) { return document.getElementById(id); }

  function build() {
    if (bub) return;
    ring = el('lrn-ring'); ring.setAttribute('aria-hidden', 'true'); ring.hidden = true;
    bub = el('lrn-bub', '<p class="lrn-n" id="lrn-n"></p><h2 class="lrn-h" id="lrn-h" hidden></h2><p class="lrn-say" id="lrn-say"></p>' +
      '<div class="lrn-row"><button class="gb lrn-skip" id="lrn-skip" type="button">Skip</button>' +
      '<button class="gb go" id="lrn-next" type="button">Next</button><button class="gb go" id="lrn-play" type="button">Play</button></div>');
    bub.setAttribute('role', 'region'); bub.setAttribute('aria-label', 'Learn to play'); bub.setAttribute('aria-live', 'polite');
    bub.hidden = true;
    main.appendChild(ring); main.appendChild(bub);
    $('lrn-skip').addEventListener('click', function () { stop(false); });
    $('lrn-next').addEventListener('click', function () { next(); });
    $('lrn-play').addEventListener('click', function () { stop(true); });
  }

  function view() { return { S: UI.state(), sel: UI.ui().sel, pay: UI.ui().pay, busy: UI.busy() }; }
  function start() {
    build();
    if (offer) offer.hidden = true;
    on = true;
    UI.learn(L.setup(), hook);
    go(0);
  }
  function hook(ev) {
    if (ev === 'leave') { quit(); return; }
    if (!on || at < 0 || at >= L.STEPS.length) { place(); return; }
    var s = L.STEPS[at];
    if (s.done && s.done(view())) { next(); return; }
    place();
  }
  function next() { if (at + 1 < L.STEPS.length) go(at + 1); else end(); }
  function go(k) {
    at = k;
    var s = L.STEPS[k];
    bub.hidden = false; bub.classList.remove('lrn-end');
    $('lrn-n').textContent = 'Step ' + (k + 1) + ' of ' + L.STEPS.length;
    $('lrn-h').hidden = true;
    $('lrn-say').textContent = s.say;
    $('lrn-next').hidden = !s.next; $('lrn-play').hidden = true; $('lrn-skip').hidden = false;
    var t = target();
    if (t) t.scrollIntoView({ block: 'center', inline: 'nearest' });
    place();
    if (s.next) $('lrn-next').focus({ preventScroll: true });
    // A step may already be done (the villain phase can end before its bubble shows).
    if (s.done && s.done(view())) setTimeout(function () { if (on && at === k) next(); }, 0);
  }
  function target() { var s = L.STEPS[at]; return s && UI.state() ? document.querySelector(s.ring(view())) : null; }
  function end() {
    at = L.STEPS.length; seen();
    ring.hidden = true;
    bub.classList.add('lrn-end');
    $('lrn-n').textContent = '';
    $('lrn-h').hidden = false; $('lrn-h').textContent = L.END.title;
    $('lrn-say').textContent = L.END.say;
    $('lrn-next').hidden = true; $('lrn-skip').hidden = true; $('lrn-play').hidden = false;
    place(); $('lrn-play').focus({ preventScroll: true });
  }
  function quit() { on = false; at = -1; if (ring) ring.hidden = true; if (bub) bub.hidden = true; }
  function stop(play) { seen(); quit(); UI.learnStop(play); }

  // ---- placement: the bubble above or below the ring, never on it ----
  function place() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; placeNow(); }); }
  function placeNow() {
    if (!on || !bub || bub.hidden) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, t = at < L.STEPS.length ? target() : null;
    var w = Math.min(340, vw - 16);
    bub.style.width = w + 'px';
    var bh = bub.offsetHeight;
    if (!t) {
      ring.hidden = true;
      bub.style.left = Math.round((vw - w) / 2) + 'px'; bub.style.top = Math.round(Math.max(8, (vh - bh) / 2)) + 'px';
      return;
    }
    var r = t.getBoundingClientRect(), pad = 4, gap = 10;
    ring.hidden = false;
    ring.classList.toggle('lrn-pulse', !calm());
    ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px';
    ring.style.width = (r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px';
    var left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2));
    var below = vh - (r.bottom + pad + gap), above = r.top - pad - gap, top;
    if (below >= bh + 8) top = r.bottom + pad + gap;
    else if (above >= bh + 8) top = r.top - pad - gap - bh;
    else top = below >= above ? r.bottom + pad + gap : r.top - pad - gap - bh;
    bub.style.left = Math.round(left) + 'px'; bub.style.top = Math.round(top) + 'px';
  }
  addEventListener('resize', place);
  addEventListener('scroll', place, { passive: true });

  // While a step waits, only the ringed thing (and the bubble, and the header) can be tapped.
  document.addEventListener('click', function (e) {
    if (!on) return;
    var t = e.target;
    if ((bub && bub.contains(t)) || t.closest('.bar, #sheet, #ov')) return;
    var s = L.STEPS[at], r = s && !s.next ? target() : null;
    if (r && r.contains(t)) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!on) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(at >= L.STEPS.length); return; }
    if ((bub && bub.contains(e.target)) || /^(Tab|Enter| )$/.test(e.key)) return;
    e.preventDefault(); e.stopPropagation();
  }, true);

  document.querySelectorAll('[data-learn]').forEach(function (b) { b.addEventListener('click', start); });
  // The game menu (a sheet ui.js builds): add Learn to play to it.
  $('b-menu').addEventListener('click', function () {
    var row = document.querySelector('#sheet .row');
    if (!row || row.querySelector('[data-learn-menu]')) return;
    var b = document.createElement('button');
    b.className = 'gb'; b.type = 'button'; b.textContent = 'Learn to play'; b.setAttribute('data-learn-menu', '');
    b.addEventListener('click', function () { $('sheet').hidden = true; start(); });
    var close = row.lastElementChild; row.insertBefore(b, close);
  });

  // First open: the offer, when it was never seen and no game is in progress.
  if (!isSeen() && !UI.hasRun() && UI.view() === 'home') {
    offer = el('ov lrn-offer', '<div class="panel"><h2 id="lrn-o-h">New here?</h2><p class="lrn-o-p">Learn in 1 minute.</p>' +
      '<div class="row2"><button class="gb go" id="lrn-show" type="button">Show me</button><button class="gb" id="lrn-o-skip" type="button">Skip</button></div></div>');
    offer.id = 'lrn-offer';
    offer.setAttribute('role', 'dialog'); offer.setAttribute('aria-modal', 'true'); offer.setAttribute('aria-labelledby', 'lrn-o-h');
    main.appendChild(offer);
    $('lrn-show').addEventListener('click', start);
    $('lrn-o-skip').addEventListener('click', function () { offer.hidden = true; seen(); $('b-start').focus(); });
    $('lrn-show').focus();
  }
  window.PDLearnUI = { get on() { return on; }, get step() { return at; } };
})();

// Sound effects shared by the games (v1.253.0). Made by code with the Web Audio API: oscillators,
// noise and envelopes. No audio files, no libraries, no network.
// One setting for the whole app (og.sfx.v1): { on: true, vol: 0.7 }. Configuration > Sound effects.
// Browser rule: no AudioContext is made until the first tap or key with sound on, and none at all
// while sound is off. Hidden page: the context is suspended and play() does nothing.
// iPhone: 'ambient' audio session (Safari 17+) obeys the silent switch and lets the user's music play on.
// Games call SFX.play(name, { delay: ms, combo: 1..5 }). It never throws and is silent when it cannot play.
(function () {
  'use strict';
  var KEY = 'og.sfx.v1';
  var ctx = null, master = null, noiseBuf = null, base = 0, last = {};
  // Busy sounds: at most one per this many ms (Bug Path shots, many hits at once), so taps never lag.
  var GAP = { shoot: 90, squish: 60, hit: 50, place: 40, flip: 40, dice: 120, chomp: 110 };

  function read() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return s; } catch (e) { /* default */ }
    return {};
  }
  function on() { return read().on !== false; }
  function vol() { var v = read().vol; return typeof v === 'number' && v >= 0 && v <= 1 ? v : 0.7; }
  function set(k, v) {
    var s = read(); s[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* not saved */ }
    if (master) master.gain.setTargetAtTime(on() ? vol() : 0, ctx.currentTime, 0.02);
    if (!on() && ctx && ctx.state === 'running') ctx.suspend();
    bind();
  }

  function unlock() {
    if (!on() || document.hidden) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older Safari */ }
      try { ctx = new AC(); } catch (e) { return null; }
      var out = ctx.createDynamicsCompressor();   // stacked sounds never clip
      master = ctx.createGain(); master.gain.value = vol();
      master.connect(out); out.connect(ctx.destination);
      var n = ctx.sampleRate, buf = ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { window.addEventListener(t, unlock, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running') ctx.suspend(); } else if (on()) ctx.resume();
  });

  // ---- two building blocks: a tone and a filtered noise, each one fast-attack, falling envelope ----
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  }
  // o: { type, at (s), a (attack s), g (peak), to (slide to Hz) }
  function tone(f, dur, o) {
    var t = ctx.currentTime + base + (o.at || 0), osc = ctx.createOscillator(), g = ctx.createGain(), a = o.a || 0.004;
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    env(g, t, a, o.g || 0.3, dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + a + dur + 0.05);
  }
  // o: { at, g, ft (filter type), f (Hz), to (sweep to Hz), q }
  function noise(dur, o) {
    var t = ctx.currentTime + base + (o.at || 0), src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;   // no two ticks alike
    fl.type = o.ft || 'bandpass';
    fl.frequency.setValueAtTime(o.f || 2000, t);
    if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    fl.Q.value = o.q || 1;
    env(g, t, 0.002, o.g || 0.3, dur);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  // C major pentatonic from C5: any combo step is in tune.
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  function hz(semi) { return 523.25 * Math.pow(2, semi / 12); }
  function bell(f, at, g) { tone(f, 0.5, { at: at, g: g }); tone(f * 2.01, 0.25, { at: at, g: g * 0.35 }); }

  // The picked variant of each sound from the test page (offline-apps-design/new-ideas/sound/).
  var S = {
    tap: function () { tone(1250, 0.03, { g: 0.18 }); },
    error: function () { tone(330, 0.1, { type: 'triangle', to: 250, g: 0.2 }); },
    coin: function () { tone(988, 0.06, { type: 'square', g: 0.1 }); tone(1319, 0.28, { at: 0.06, type: 'square', g: 0.1 }); },
    win: function () {
      [0, 4, 7, 12].forEach(function (n, i) { tone(hz(n), 0.18, { at: i * 0.1, type: 'triangle', g: 0.22 }); });
      [0, 4, 7].forEach(function (n) { tone(hz(n + 12), 0.7, { at: 0.42, type: 'triangle', g: 0.13 }); });
    },
    lose: function () { tone(392, 0.25, { g: 0.2 }); tone(330, 0.45, { at: 0.22, g: 0.18 }); },
    clear: function () { bell(hz(7), 0, 0.18); bell(hz(12), 0.09, 0.16); },
    heal: function () { [0, 4, 7].forEach(function (n, i) { tone(hz(n + 5), 0.3, { at: i * 0.07, a: 0.03, type: 'sine', g: 0.14 }); }); },   // v1.267.0 Pip Delve potion
    flip: function () { noise(0.07, { f: 1400, to: 4200, q: 1.2, g: 0.35 }); },
    place: function () { noise(0.06, { ft: 'lowpass', f: 900, g: 0.5 }); tone(190, 0.07, { to: 110, g: 0.25 }); },
    match: function (o) { var c = Math.max(1, Math.min(5, (o.combo | 0) || 1)); bell(hz(PENTA[c + 1]), 0, 0.22); },
    dice: function () {
      var t = 0;
      for (var i = 0; i < 6; i++) { t += 0.03 + Math.random() * 0.05; noise(0.02, { at: t, f: 1800 + Math.random() * 1500, q: 4, g: 0.35 }); }
      noise(0.05, { at: t + 0.07, ft: 'lowpass', f: 700, g: 0.45 });
    },
    hit: function () { noise(0.08, { ft: 'lowpass', f: 2500, to: 300, g: 0.5 }); tone(200, 0.1, { to: 60, g: 0.35 }); },
    crit: function () { noise(0.1, { ft: 'lowpass', f: 4000, to: 300, g: 0.6 }); tone(150, 0.15, { to: 45, g: 0.45 }); bell(1760, 0.03, 0.14); },
    block: function () {
      [523, 1307, 2113].forEach(function (f, i) { tone(f, 0.18 - i * 0.04, { type: 'triangle', g: 0.12 }); });
      noise(0.02, { f: 4000, q: 2, g: 0.3 });
    },
    shoot: function () { noise(0.05, { f: 1200, to: 400, q: 1, g: 0.3 }); },
    squish: function () { noise(0.1, { ft: 'lowpass', f: 1200, to: 150, q: 4, g: 0.5 }); tone(260, 0.08, { to: 90, g: 0.2 }); },
    chomp: function () { noise(0.05, { ft: 'lowpass', f: 1100, to: 350, q: 2, g: 0.14 }); tone(150, 0.06, { to: 80, g: 0.07 }); }
  };

  // play(name, { delay: ms, combo }). false when off, hidden, not yet unlocked, rate-limited or unknown.
  function play(name, o) {
    if (!ctx || ctx.state === 'closed' || !on() || document.hidden || !S[name]) return false;
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();   // iPhone after a call or the lock screen
    o = o || {};
    var now = Date.now() + (o.delay || 0);
    if (GAP[name] && last[name] && Math.abs(now - last[name]) < GAP[name]) return false;
    last[name] = now;
    base = Math.max(0, (o.delay || 0) / 1000);
    try { S[name](o); } catch (e) { return false; } finally { base = 0; }
    return true;
  }

  // ---- the switch and the volume: <button data-sfx-toggle> and <input type=range data-sfx-vol> anywhere ----
  function bind() {
    var o = on(), v = Math.round(vol() * 100);
    Array.prototype.forEach.call(document.querySelectorAll('[data-sfx-toggle]'), function (b) {
      b.setAttribute('aria-pressed', String(o));
      if (!b._sfx) { b._sfx = 1; b.addEventListener('click', function () { set('on', !on()); if (on() && unlock()) setTimeout(function () { play('tap'); }, 30); }); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sfx-vol]'), function (r) {
      r.value = String(v); r.disabled = !o;
      r.setAttribute('aria-valuetext', v + '%');
      if (!r._sfx) {
        r._sfx = 1;
        r.addEventListener('input', function () { set('vol', Math.max(0, Math.min(100, +r.value || 0)) / 100); });
        r.addEventListener('change', function () { play('tap'); });
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
  // Pip Pennies paid (js/stats.js sends 'oglink' with coins): the coin sound, after the win sound.
  window.addEventListener('oglink', function (e) { var d = e.detail || {}; if (d.coins > 0 && !(window.PennyFx && PennyFx.moving())) play('coin', { delay: 900 }); });   // v1.260.0 a Penny spill plays it as the first coin lands (js/penny-fx.js)

  window.SFX = { play: play, on: on, vol: vol, set: set, unlock: unlock, bind: bind, names: function () { return Object.keys(S); },
    state: function () { return ctx ? ctx.state : 'none'; } };
})();

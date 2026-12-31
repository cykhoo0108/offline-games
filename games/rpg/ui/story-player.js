// RPG UI: the layered story scene player. Layer 1 a fixed background fades in; layer 2 actors move to their marks
// (slide, fade or bounce) and change face per line; layer 3 speech bubbles pop in one at a time with typed text
// (about 32 letters a second), the bubble before stays dimmed. Tap = next / finish the line; Skip ends; Auto moves on.
// Reduced motion or Effects off: each step shows at once (no slide, no typing). Text also goes to an aria-live line.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var sc = null, sp = null, id = null, timer = 0, auto = false, autoT = 0;
  var CPS = 32;

  function el() { return doc.querySelector('[data-scr="story"]'); }
  function stop() { clearInterval(timer); timer = 0; clearTimeout(autoT); }
  function render(enter) {
    var box = ui.$('st-stage'), A = ui.art, L = sc.lines[sp.i];
    // actors
    var on = RPG.sceneActors(sc, sp.i), act = ui.$('st-actors'), html = '';
    on.forEach(function (a) {
      var was = act.querySelector('[data-actor="' + a.id + '"]');
      html += '<div class="st-actor ' + (was || ui.calm() ? '' : 'in-' + a.enter) + (L.who === a.id ? ' talk' : '') + '" data-actor="' + a.id + '" data-pose="' + a.pose + '" style="left:' + Math.round(a.at * 100) + '%">' +
        A.face[a.id](a.pose) + '</div>';
    });
    act.innerHTML = html;
    // bubbles: the one before stays, dimmed
    var bub = ui.$('st-bubbles'), prev = sp.i > 0 ? sc.lines[sp.i - 1] : null;
    var mk = function (line, cls, text) {
      var who = ui.D.heroes[line.who], at = sc.actors[line.who] ? sc.actors[line.who].at : 0.5;
      return '<div class="st-bub ' + cls + (line.who === 'say' ? ' cap' : '') + '" style="--at:' + Math.round(at * 100) + '%">' +
        (who ? '<span class="st-name" style="background:' + who.color + '">' + ui.esc(who.name) + '</span>' : '') +
        '<span class="st-text">' + ui.esc(text) + '</span></div>';
    };
    bub.innerHTML = (prev ? mk(prev, 'old', prev.text) : '') + mk(L, 'now' + (enter && !ui.calm() ? ' pop' : ''), L.text.slice(0, sp.typed));
    box.setAttribute('data-line', sp.i);
    ui.$('st-count').textContent = (sp.i + 1) + ' / ' + sc.lines.length;
  }
  function typeOn() {
    stop();
    if (ui.calm()) { sp.typed = sc.lines[sp.i].text.length; render(true); done(); return; }
    render(true);
    timer = setInterval(function () {
      RPG.sceneType(sc, sp, 1);
      var t = doc.querySelector('#st-bubbles .now .st-text');
      if (t) t.textContent = sc.lines[sp.i].text.slice(0, sp.typed);
      if (!RPG.sceneTyping(sc, sp)) { clearInterval(timer); timer = 0; done(); }
    }, 1000 / CPS);
  }
  function done() {
    var L = sc.lines[sp.i], who = ui.D.heroes[L.who];
    ui.say((who ? who.name + ': ' : '') + L.text);
    if (auto) autoT = setTimeout(tap, ui.calm() ? 1200 : 1400);
  }
  function tap() {
    var r = RPG.sceneTap(sc, sp);
    if (r === 'finish') { stop(); render(false); done(); }
    else if (r === 'next') typeOn();
    else if (r === 'end') finish();
  }
  function finish() { stop(); auto = false; ui.afterScene(id); }

  ui.screens.story = { show: function (sceneId) {
    id = sceneId; sc = ui.D.scenes[id]; sp = RPG.sceneStart(); auto = false;
    el().innerHTML = '<div class="st-stage' + (ui.calm() ? '' : ' in') + '" id="st-stage" role="button" tabindex="0" aria-label="Story: tap for the next line">' +
      '<div class="st-bg">' + ui.art.bg[sc.bg]() + '</div><div class="st-actors" id="st-actors"></div><div class="st-bubbles" id="st-bubbles"></div>' +
      '<span class="st-title">' + ui.esc(sc.title || '') + '</span></div>' +
      '<div class="rp-row st-ctl"><button class="rp-btn" id="st-auto" type="button" aria-pressed="false">Auto</button><span id="st-count" class="st-count"></span>' +
      '<button class="rp-btn" id="st-skip" type="button">Skip</button><button class="rp-btn go" id="st-next" type="button">Next</button></div>';
    var stage = ui.$('st-stage');
    stage.onclick = tap;
    stage.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
    ui.$('st-next').onclick = tap;
    ui.$('st-skip').onclick = function () { RPG.sceneSkip(sc, sp); finish(); };
    ui.$('st-auto').onclick = function () { auto = !auto; this.setAttribute('aria-pressed', auto); if (auto && !timer) autoT = setTimeout(tap, 300); };
    setTimeout(typeOn, ui.calm() ? 0 : 450);
  } };
})(typeof window !== 'undefined' ? window : globalThis);

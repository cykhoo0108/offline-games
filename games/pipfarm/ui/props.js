// Pip Farm props (v1.221.0, offline-apps-design/pipfarm-accessories): draws the farm things of pf-props.js in the scene.
// The headland (between the guards), by the Scarecrow and the Rain barrel, on the Barn, Board and Stall, the bunting over
// the headland and the fence's gate sign and stone wall. Nothing here takes a tap (pointer-events: none in css/props.css),
// and nothing sits on a plot. A buy that puts a new thing out makes it pop once, when the farm is on screen (a buy is
// made down in the Shop); reduced motion: no pop. Reads the state; buys nothing. Hooks: P.ui.on (pipfarm-ui.js).
(function () {
  'use strict';
  var P = PipFarm, U = P.ui, R = P.props;
  var $ = function (id) { return document.getElementById(id); };
  var SLOT = { head: $('p-head'), scare: $('p-scare'), water: $('p-water'), barn: $('p-barn'), board: $('p-board'), stall: $('p-stall'), fence: $('p-fence') };
  var bunt = $('p-bunt'), farm = $('farm'), wrap = $('wrap'), msg = $('msg'), live = $('live');
  // Things drawn with another symbol, or not as a thing of their own (the coat dresses the Scarecrow, bunting and stone are looks).
  var SYM = { scare2: 'pf-scare2', barrel2: 'pf-barrel' }, LOOK = { coat: 1, bunt: 1, bunt2: 1, stone: 1 };
  var shown = null, popNext = false, pending = [];

  function sym(id) { return SYM[id] || 'pf-p-' + id; }
  function el(p) {
    var s = sym(p.id), d = $(s), vb = d ? d.getAttribute('viewBox') : '0 0 40 40', n = vb.split(' ');
    return '<svg class="pr pr-' + p.id + '" data-prop="' + p.id + '" viewBox="' + vb + '" style="--r:' + (+n[2] / +n[3]).toFixed(3) +
      '" aria-hidden="true" focusable="false"><use href="#' + s + '"/></svg>';
  }
  function draw() {
    var s = U.s, list = R.props(s), by = {}, html = {}, k;
    list.forEach(function (p) { by[p.id] = 1; if (!LOOK[p.id]) html[p.slot] = (html[p.slot] || '') + el(p); });
    for (k in SLOT) if (SLOT[k] && SLOT[k].innerHTML !== (html[k] || '')) SLOT[k].innerHTML = html[k] || '';
    var b = by.bunt2 ? '2' : by.bunt ? '1' : '';
    bunt.toggleAttribute('hidden', !b);
    if (b) bunt.setAttribute('data-n', b);
    farm.toggleAttribute('data-stone', !!by.stone);
    var ids = list.map(function (p) { return p.id; }).join(' ');
    if (farm.dataset.props !== ids) farm.dataset.props = ids;
    if (shown && popNext) {
      var add = R.added(shown, list);
      if (add.length) {
        pending = pending.concat(add.map(function (p) { return p.id; }));
        // after the buy's own words (the shop and the guards write theirs once the draw is done)
        var news = ' New on the farm: ' + add.map(function (p) { return p.name; }).join(', ') + '.';
        setTimeout(function () { [msg, live].forEach(function (m) { if (m && m.textContent.indexOf(news) < 0) m.textContent += news; }); }, 0);
      }
      flush();
    }
    popNext = false;
    shown = list;
  }
  // The element a new thing pops on (a look pops the thing it changes).
  function target(id) {
    if (id === 'coat') return $('g-scare');
    if (id === 'bunt' || id === 'bunt2') return bunt;
    if (id === 'stone') return $('fence');
    return farm.parentNode.querySelector('[data-prop="' + id + '"]');
  }
  function onScreen() { var r = wrap.getBoundingClientRect(); return r.bottom > 40 && r.top < (window.innerHeight || 600) - 80; }
  function flush() {
    if (!pending.length) return;
    if (U.reduced) { pending = []; return; }
    if (!onScreen()) return;
    pending.splice(0).forEach(function (id) {
      var t = target(id);
      if (!t) return;
      t.classList.remove('pr-new'); void t.getBoundingClientRect(); t.classList.add('pr-new');
      setTimeout(function () { t.classList.remove('pr-new'); }, 1400);
    });
  }

  U.on('buy', function () { popNext = true; });
  U.on('draw', draw);
  U.on('replant', function () { shown = null; });
  window.addEventListener('scroll', function () { if (pending.length) flush(); }, { passive: true });
  P.propsUi = { draw: draw, get pending() { return pending.slice(); } };
})();

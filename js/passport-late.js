// The Passport's Phase 4 parts (v1.228.0, offline-apps-design/linked-games/phase4): the Missed dailies card (5 games,
// the last 7 days and today as dots: won, late, ticket, missed; Play buys a ticket for the newest missed day and opens
// the game on that day's daily) and the Pip Town row with your Pip. Rules: js/link-town.js. Art: js/town-art.js.
// Loads before js/passport-ui.js, whose draw() calls OGPassportLate.draw(s, api). Styles: css/passport-late.css.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGTownArt, doc = root.document;
  if (!L || !U || !L.lateOf || !doc.getElementById('pl-late')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var st = U.store(), DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  function dow(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }
  function long(d) { return root.OGLinkLate ? root.OGLinkLate.name(d) : d; }
  function name(d) { return long(d).split(' ').slice(0, 2).join(' '); }   // 'Fri 25'

  function draw(s, api) {
    var o = L.lateOf(s), box = $('pl-late');
    box.hidden = !o.on && !o.games.some(function (g) { return g.open; });
    box.innerHTML = '<div class="pw-head"><h2 id="pl-h">Missed dailies</h2><span class="pw-left">' + o.price + ' Pennies \u00b7 ' + (o.left > 0 ? '1 today' : 'used today') + '</span></div>' +
      '<p class="pp-sub">Play a daily from the last 7 days. A win puts a late stick on that day. No daily Penny.</p><ul class="pl-rows" id="pl-rows"></ul>';
    var ul = $('pl-rows');
    o.games.forEach(function (g) {
      var li = doc.createElement('li'), dots = g.days.map(function (x) {
        var c = x.won ? 'won' : x.late ? 'late' : x.open ? 'open' : x.now ? 'now' : 'miss';
        var w = x.won ? 'won' : x.late ? 'won late' : x.open ? 'ticket' : x.now ? 'today' : 'missed';
        return '<i class="pl-d ' + c + '" title="' + long(x.d) + ': ' + w + '"><b></b>' + DAYS[dow(x.d)] + '</i>';
      }).join('');
      var won = g.days.filter(function (x) { return x.won || x.late; }).length;
      li.className = 'pl-row';
      li.innerHTML = '<span class="pl-n"><b>' + U.esc(g.name) + '</b><span class="pl-dots" role="img" aria-label="' + U.esc(g.name) + ': ' + won + ' of the last 8 days won">' + dots + '</span></span>';
      var b;
      if (g.open) {
        b = doc.createElement('a'); b.className = 'btn primary pl-b'; b.href = '../games/' + g.g + '/?late=' + g.open;
        b.textContent = 'Play ' + name(g.open); b.setAttribute('aria-label', 'Play the ' + g.name + ' daily of ' + long(g.open));
      } else if (g.pick) {
        b = doc.createElement('button'); b.type = 'button'; b.className = 'btn pl-b'; b.disabled = !o.canBuy;
        b.textContent = name(g.pick) + ' \u00b7 ' + o.price;
        b.setAttribute('aria-label', 'Play the ' + g.name + ' daily of ' + long(g.pick) + ' for ' + o.price + ' Pip Pennies');
        b.addEventListener('click', function () {
          var r = L.buyLate(st, g.g, g.pick, new Date());
          if (!r.ok) { api.say(r.why === 'coins' ? 'Not enough Pennies yet.' : r.why === 'cap' ? 'One missed daily a day. Come back tomorrow.' : r.why === 'off' ? 'Linked games is off.' : 'Not this one.'); api.draw(); return; }
          root.location.href = '../games/' + g.g + '/?late=' + g.pick;
        });
      } else { b = doc.createElement('span'); b.className = 'pl-b pl-all'; b.textContent = 'All won'; }
      li.appendChild(b); ul.appendChild(li);
    });
    if (A && L.townOf) {
      var t = L.townOf(s);
      $('pl-pip').innerHTML = A.pip(L.wearOf(s));
      $('pl-town-n').textContent = t.built + ' of ' + t.all + ' built' + (t.ready && s.on ? ' \u00b7 ' + t.ready + ' ready' : '') + '. Dress your Pip there.';
    }
  }
  root.OGPassportLate = { draw: draw };
})(typeof window !== 'undefined' ? window : globalThis);

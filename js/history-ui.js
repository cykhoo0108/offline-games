// The Passport's History tab (v1.252.0, offline-apps-design/new-ideas/reward-loop/DESIGN.md): when you got what,
// newest first, a day a group, one filter by game, then Before history (things kept with no day). Rules: js/history.js.
// js/collect-ui.js owns the tab and sends 'hx-show'. Styles: css/history.css. Follows the app theme.
(function (root) {
  'use strict';
  var H = root.OGHistory, L = root.OGLink, U = root.OGLinkUI, doc = root.document;
  var box = doc && doc.getElementById('hx');
  if (!H || !L || !box) return;
  var cur = '', SVG = '<svg viewBox="0 0 28 28" aria-hidden="true" class="hx-ic">';
  // One small mark a kind, drawn with theme colours so it reads in light and dark.
  var IC = {
    stamp: SVG + '<rect x="4" y="4" width="20" height="20" rx="2" fill="var(--card)" stroke="var(--spot)" stroke-width="2" stroke-dasharray="3 2"/><circle cx="14" cy="14" r="5" fill="none" stroke="var(--spot)" stroke-width="2"/></svg>',
    page: SVG + '<rect x="5" y="3" width="18" height="22" rx="2" fill="#e7c56a" stroke="#8a6a1c" stroke-width="1.5"/><path d="M9 10h10M9 14h10M9 18h6" stroke="#5a4210" stroke-width="1.5"/></svg>',
    build: SVG + '<path d="M5 24V13l9-7 9 7v11z" fill="#9cc3a1" stroke="#2f6b3c" stroke-width="1.5" stroke-linejoin="round"/><rect x="12" y="17" width="4" height="7" fill="#2f6b3c"/></svg>',
    item: SVG + '<rect x="6" y="6" width="16" height="16" rx="4" fill="#e7a6b6" stroke="#8a3f55" stroke-width="1.5" transform="rotate(10 14 14)"/></svg>',
    coin: SVG + '<circle cx="14" cy="14" r="10" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="1.5"/><circle cx="14" cy="14" r="5.5" fill="none" stroke="#7a5a1c" stroke-width="1.2"/></svg>',
    best: SVG + '<path d="M14 4l3 6.5 7 .8-5.2 4.8 1.4 7L14 19.6 7.8 23.1l1.4-7L4 11.3l7-.8z" fill="var(--pencil)"/></svg>',
    link: SVG + '<path d="M11 17l6-6M9.5 13.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M18.5 14.5l2-2a3.5 3.5 0 0 0-5-5l-2 2" fill="none" stroke="var(--pencil)" stroke-width="2.2" stroke-linecap="round"/></svg>',
    flag: SVG + '<path d="M8 25V4" stroke="var(--fg)" stroke-width="2"/><path d="M8 5h13l-3 4 3 4H8z" fill="var(--ok)"/></svg>'
  };
  var KIND_IC = { stamp: 'stamp', page: 'page', build: 'build', tfree: 'build', item: 'item', look: 'item', fest: 'item', season: 'item', early: 'item',
    open: 'link', link: 'link', earn: 'coin', spend: 'coin', best: 'best', tour: 'flag', streak: 'flag', late: 'flag' };
  function esc(t) { return U ? U.esc(t) : String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function readJSON(st, k) { try { return JSON.parse(st.getItem(k)); } catch (e) { return null; } }
  function row(r) {
    return '<li><span class="hx-i">' + (IC[KIND_IC[r.k]] || IC.flag) + '</span><span class="hx-t"><b>' + esc(r.text) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span></li>';
  }
  function draw() {
    var st = store(); if (!st) return;
    var s = L.read(st), book = root.OGLinkBook ? root.OGLinkBook.read(st) : readJSON(st, 'og.link.book.v1'), stats = readJSON(st, 'og.stats.v1');
    var all = H.build(s, book, stats), h = H.filter(all, cur), today = L.today();
    if (cur && all.games.indexOf(cur) < 0) { cur = ''; h = all; }
    var opts = '<option value="">All games</option>' + all.games.map(function (g) { return '<option value="' + esc(g) + '"' + (g === cur ? ' selected' : '') + '>' + esc(H.gameName(g)) + '</option>'; }).join('');
    var html = '<h2 class="hx-h">History</h2><p class="hx-sub">When you got what, newest first.</p>' +
      '<label class="hx-filt"><span>Show</span><select id="hx-g">' + opts + '</select></label>';
    var groups = H.days(h.rows, today);
    if (!groups.length && !h.before.length) html += '<p class="hx-none">' + (cur ? 'Nothing for this game yet.' : 'Win a game: its stamp is the first line here.') + '</p>';
    groups.forEach(function (gp) { html += '<h3 class="hx-day"><time datetime="' + gp.d + '">' + esc(gp.label) + '</time></h3><ul class="hx-list">' + gp.rows.map(row).join('') + '</ul>'; });
    if (h.before.length) html += '<h3 class="hx-day">Before history</h3><p class="hx-sub">Yours from before dates were kept (v1.252.0).</p><ul class="hx-list hx-old">' + h.before.map(row).join('') + '</ul>';
    box.innerHTML = html;
    box.querySelector('#hx-g').addEventListener('change', function (e) { cur = e.target.value; draw(); var sel = box.querySelector('#hx-g'); if (sel) sel.focus(); });
  }
  doc.addEventListener('hx-show', draw);
  root.OGHistoryUI = { draw: draw };
})(typeof window !== 'undefined' ? window : globalThis);

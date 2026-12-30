// Pip Picnic big boards (v1.280.0): the 8 pictures drawn from simple shapes onto a grid of letters. Dev-only, not
// shipped: tools/pippicnic-levels.js turns these into games/pippicnic/data/levels.js. Our own art, redrawn from
// the old 10x10 / 15x15 pictures with more detail (shade, shine, spots, stripes) as extra colour parts.
// pic(w, h, draw): draw(paint) paints shapes in order (later shapes win). Shapes take grid units, cell centres.
'use strict';

// s: scale (design units -> cells), so a picture can be drawn finer without new numbers
function grid(w0, h0, s) {
  s = s || 1;
  const w = Math.round(w0 * s), h = Math.round(h0 * s), g = [];
  for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? g[y][x] : '.');
  const each = (f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f((x + 0.5) / s, (y + 0.5) / s, x, y); };
  const api = {
    w, h, g, at,
    // fill cells whose centre passes test(cx, cy, x, y); only: limit to cells that are now one of these letters
    fill(ch, test, only) { each((cx, cy, x, y) => { if ((!only || only.includes(g[y][x])) && test(cx, cy, x, y)) g[y][x] = ch; }); },
    circ(ch, x0, y0, r, only) { api.fill(ch, (x, y) => (x - x0) ** 2 + (y - y0) ** 2 <= r * r, only); },
    ell(ch, x0, y0, rx, ry, only) { api.fill(ch, (x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1, only); },
    rect(ch, x0, y0, x1, y1, only) { api.fill(ch, (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, only); },
    poly(ch, pts, only) {
      api.fill(ch, (x, y) => {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      }, only);
    },
    // a thick line from a to b (t: half width)
    line(ch, ax, ay, bx, by, t, only) {
      api.fill(ch, (x, y) => {
        const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
        return (x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2 <= t * t;
      }, only);
    },
    // edge cells of letter `of` that face empty ('.' or a letter not in keep) on a side: dirs like 'rb' (right, bottom)
    edge(ch, of, dirs, keep) {
      const d = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] }, mark = [];
      each((cx, cy, x, y) => {
        if (g[y][x] !== of) return;
        for (const k of dirs) { const n = at(x + d[k][0], y + d[k][1]); if (n !== of && !(keep || '').includes(n)) { mark.push([x, y]); break; } }
      });
      mark.forEach(([x, y]) => { g[y][x] = ch; });
    },
    // an ink line: every empty cell that touches a picture cell (8 ways) becomes ch
    outline(ch) {
      const mark = [];
      each((cx, cy, x, y) => {
        if (g[y][x] !== '.') return;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = at(x + dx, y + dy); if (n !== '.' && n !== ch) { mark.push([x, y]); return; } }
      });
      mark.forEach(([x, y]) => { g[y][x] = ch; });
    },
    rows() { return g.map((r) => r.join('')); }
  };
  return api;
}

// A stable noise 0..1 for (x, y, k).
function rnd(x, y, k) { const v = Math.sin(x * 127.1 + y * 311.7 + (k || 0) * 74.7) * 43758.5453; return v - Math.floor(v); }

const PICS = {
  // 1 Ice cream: a pink scoop with a shine and a cherry on a waffle cone
  icecream() {
    const p = grid(24, 26, 1.25);
    p.poly('t', [[3.5, 12], [20.5, 12], [12.8, 25.8], [11.2, 25.8]]);
    p.fill('d', (x, y, X, Y) => (X + Y) % 4 === 0 || (X - Y + 40) % 4 === 0, 't');
    p.circ('p', 12, 9.5, 8.6);
    p.fill('p', (x, y) => y > 12 && y < 14.2 && Math.sin(x * 1.3) > -0.2 && x > 3.4 && x < 20.6);
    p.edge('q', 'p', 'rb', 'pqt d');
    p.ell('l', 8.6, 6.2, 2.4, 1.5, 'pq');
    p.circ('r', 12.5, 1.5, 1.6);
    return { rows: p.rows(), pal: { p: ['#f08fb0', 'Pink'], q: ['#d96b93', 'Shade'], l: ['#fcd3e1', 'Shine'], t: ['#e2b06c', 'Cone'], d: ['#b9844a', 'Waffle'], r: ['#cf2f3c', 'Cherry'] } };
  },
  // 2 Toadstool: a red cap with cream spots, a shaded rim, a stalk
  toadstool() {
    const p = grid(26, 26, 1.2);
    p.ell('r', 13, 13, 12.6, 11, null); p.rect('.', 0, 13.2, 26, 26);
    p.ell('r', 13, 13.2, 12.6, 1.6);
    p.edge('q', 'r', 'b');
    [[7, 9, 1.8], [13, 5.2, 2.1], [18.5, 9.5, 1.9], [10, 12.3, 1.2], [16.2, 12.4, 1.1], [21.6, 12.3, 1], [4.4, 12.4, 0.9]].forEach(([x, y, r]) => p.circ('w', x, y, r, 'r'));
    p.poly('t', [[9.6, 15], [16.4, 15], [17.2, 24.4], [8.8, 24.4]]);
    p.edge('s', 't', 'r');
    p.rect('t', 9.8, 24.4, 16.2, 25.4);
    return { rows: p.rows(), pal: { r: ['#d8413a', 'Red'], q: ['#9e2b2b', 'Rim'], w: ['#fffaf0', 'Cream'], t: ['#e6c08f', 'Stalk'], s: ['#c79c69', 'Shade'] } };
  },
  // 3 Cherries: two cherries with shine and shade, twigs and a leaf
  cherries() {
    const p = grid(26, 26, 1.28);
    p.line('n', 7.5, 16, 14.5, 3.5, 0.9); p.line('n', 19.5, 15.5, 14.5, 3.5, 0.9);
    p.ell('g', 19, 4, 5.2, 2.6); p.line('v', 14.8, 4.2, 23.4, 3.8, 0.55, 'g');
    p.circ('r', 7.5, 19.5, 5.8); p.circ('r', 19.2, 19, 5.8);
    p.fill('q', (x, y) => ((x - 7.5) ** 2 + (y - 19.5) ** 2 <= 33.6 && (x - 6.2) ** 2 + (y - 18.2) ** 2 > 22) ||
      ((x - 19.2) ** 2 + (y - 19) ** 2 <= 33.6 && (x - 17.9) ** 2 + (y - 17.7) ** 2 > 22), 'r');
    p.ell('w', 5.4, 17.2, 1.4, 1.1, 'r'); p.ell('w', 17.1, 16.7, 1.4, 1.1, 'r');
    return { rows: p.rows(), pal: { r: ['#cf2f3c', 'Cherry'], q: ['#8f1d2a', 'Shade'], w: ['#fff4f4', 'Shine'], n: ['#8a5a33', 'Twig'], g: ['#4f9a3c', 'Leaf'], v: ['#2f6b25', 'Vein'] } };
  },
  // 4 Melon: a slice, rind, light rind, pith, flesh and seeds
  melon() {
    const w = 40, h = 25, p = grid(w, h), cx = 20, R = 20.2;
    const rr = (x, y) => Math.hypot(x - cx, (y + 0.2) * (R / 24.6));
    p.fill('g', (x, y) => rr(x, y) <= R);
    p.fill('h', (x, y) => rr(x, y) <= R - 1.3, 'g');
    p.fill('w', (x, y) => rr(x, y) <= R - 2.4, 'h');
    p.fill('r', (x, y) => rr(x, y) <= R - 3.6, 'w');
    p.fill('k', (x, y, X, Y) => {
      for (const [sx, sy] of [[9, 3], [15, 2.5], [20, 4], [25, 2.5], [31, 3], [12, 7.5], [18, 9], [23, 8.5], [28, 7.5], [16, 13], [21, 13.5], [20, 1.5], [6.5, 1.5], [33.5, 1.5]]) {
        if (Math.abs(x - sx) < 0.6 && y > sy - 0.6 && y < sy + 1.6) return true;
      }
      return false;
    }, 'r');
    p.fill('j', (x, y) => y < 1 && x > 4 && x < 36, 'r');
    return { rows: p.rows(), pal: { g: ['#3e8a33', 'Rind'], h: ['#8cc56b', 'Light rind'], w: ['#f3efd6', 'Pith'], r: ['#e8475a', 'Flesh'], j: ['#f5808e', 'Juice'], k: ['#4a3426', 'Seeds'] } };
  },
  // 5 Big toadstool: cap with spots and shade, gills, a stalk with a ring, grass with blades
  bigtoadstool() {
    const p = grid(34, 34, 1.15);
    p.ell('r', 17, 16, 16.6, 14.6); p.rect('.', 0, 16.1, 34, 34);
    p.ell('m', 17, 16.4, 15.4, 2.2);
    p.fill('M', (x, y, X) => X % 3 === 0, 'm');
    p.edge('q', 'r', 'r', 'rmMw');
    [[8, 11, 2.4], [16.5, 6, 2.8], [25, 10.5, 2.5], [12, 14.2, 1.4], [21, 14.3, 1.4], [29.4, 14.3, 1.1], [4.6, 14.6, 1.1], [11.5, 4.4, 1.2], [22.5, 4.6, 1.2]].forEach(([x, y, r]) => p.circ('w', x, y, r, 'rq'));
    p.poly('t', [[12.8, 18.4], [21.2, 18.4], [22.4, 30], [11.6, 30]]);
    p.rect('u', 11.3, 22, 22.7, 23.4);
    p.edge('s', 't', 'r', 'u');
    p.rect('g', 0, 30.2, 34, 34);
    p.fill('G', (x, y, X, Y) => (Y === 30 && X % 2 === 0) || (Y === 31 && X % 4 === 1) || (Y === 32 && X % 5 === 3));
    p.fill('g', (x, y, X, Y) => Y === 29 && X % 4 === 0 && (X < 11 || X > 22));
    return { rows: p.rows(), pal: { r: ['#d8413a', 'Red'], q: ['#9e2b2b', 'Shade'], w: ['#fffaf0', 'Spots'], m: ['#8e2b2b', 'Gills'], M: ['#5e1c1c', 'Deep gills'],
      t: ['#e6c08f', 'Stalk'], s: ['#c79c69', 'Stalk shade'], u: ['#fff3dc', 'Ring'], g: ['#5aa547', 'Grass'], G: ['#3c7d2f', 'Blades'] } };
  },
  // 6 Cupcake: a cherry with a stem, swirled icing with sprinkles, a pleated case
  cupcake() {
    const p = grid(34, 36, 1.15);
    p.poly('t', [[4.5, 21], [29.5, 21], [26.5, 35.6], [7.5, 35.6]]);
    p.fill('u', (x, y, X) => X % 3 === 0, 't');
    p.ell('p', 17, 19, 15.2, 4.4); p.ell('p', 17, 14.2, 12.4, 4); p.ell('p', 17, 9.6, 9.2, 3.6); p.ell('p', 17, 6, 5.2, 2.8);
    p.edge('q', 'p', 'b', 'pyb');
    [[8, 18], [13, 19.5], [21, 18.6], [26, 18], [10, 14], [17, 15.5], [24, 13.4], [13.5, 10], [20.5, 9.6], [17, 12.2], [7, 20.5], [28, 20.3]].forEach(([x, y], k) => {
      p.line(k % 2 ? 'y' : 'b', x - 0.7, y, x + 0.7, y + (k % 3 ? 0.5 : -0.5), 0.5, 'p');
    });
    p.line('k', 17.5, 3, 20.5, 0.3, 0.8);
    p.circ('r', 17, 3.6, 2.4);
    return { rows: p.rows(), pal: { r: ['#d8313f', 'Cherry'], k: ['#5b7f2a', 'Stem'], p: ['#f4a3c0', 'Icing'], q: ['#e07ea3', 'Swirl'],
      y: ['#f2c94c', 'Lemon'], b: ['#5b8fd9', 'Blue'], t: ['#e2b27a', 'Case'], u: ['#c48e54', 'Pleats'] } };
  },
  // 7 Donut: dough with a shaded edge, wavy icing with sprinkles, jam in the hole
  donut() {
    const p = grid(40, 40), c = 20;
    const d = (x, y) => Math.hypot(x - c, y - c), a = (x, y) => Math.atan2(y - c, x - c);
    p.fill('n', (x, y) => d(x, y) <= 19.6);
    p.fill('o', (x, y) => d(x, y) > 17.8 && (x + y) > 44, 'n');
    p.fill('p', (x, y) => { const r = d(x, y); return r <= 16.4 + Math.sin(a(x, y) * 7) * 1.4 && r > 7.2 - Math.sin(a(x, y) * 5) * 0.8; }, 'n');
    p.fill('n', (x, y) => d(x, y) <= 7.4);
    p.fill('r', (x, y) => d(x, y) <= 5.6);
    p.ell('R', 18, 17.6, 1.8, 1.2, 'r');
    const cols = 'ybw';
    for (let k = 0; k < 34; k++) {
      const ang = k * 2.39996, rad = 9.6 + rnd(k, 1, 2) * 5.4, x = c + Math.cos(ang) * rad, y = c + Math.sin(ang) * rad, t = rnd(k, 3, 4) * Math.PI;
      p.line(cols[k % 3], x - Math.cos(t) * 0.8, y - Math.sin(t) * 0.8, x + Math.cos(t) * 0.8, y + Math.sin(t) * 0.8, 0.5, 'p');
    }
    return { rows: p.rows(), pal: { n: ['#c98a4b', 'Dough'], o: ['#9c6331', 'Crust'], p: ['#f4a3c0', 'Icing'], y: ['#f2c94c', 'Lemon'], b: ['#5b8fd9', 'Blue'],
      w: ['#ffffff', 'White'], r: ['#b8323a', 'Jam'], R: ['#e66a72', 'Jam shine'] } };
  },
  // 8 Basket: a wicker basket with a handle, a checked cloth, an apple, a leaf and a loaf
  basket() {
    const p = grid(40, 40);
    p.fill('n', (x, y) => { const r = Math.hypot((x - 20) / 1.25, y - 18.5); return y < 19 && r <= 15.6 && r >= 13.4; });
    p.circ('a', 12.5, 15.6, 5.6); p.edge('A', 'a', 'rb', 'aA');
    p.ell('h', 10.4, 13.4, 2.1, 1.4, 'a');
    p.line('k', 12.6, 10.6, 13.6, 7.6, 0.8); p.ell('g', 16.4, 8.8, 2.8, 1.3);
    [[31.5, 13], [34.5, 13.4], [33, 16], [30, 16.2], [36, 16.4], [31.6, 18.8], [34.6, 18.8]].forEach(([x, y]) => p.circ('v', x, y, 1.7));
    p.edge('V', 'v', 'rb', 'vV');
    p.ell('y', 23, 16, 7, 4.6); p.fill('c', (x, y, X) => (X === 20 || X === 23 || X === 26) && y > 12.6 && y < 18.4, 'y');
    p.edge('Y', 'y', 'b', 'yc');
    p.poly('t', [[2.5, 21], [37.5, 21], [34, 39.8], [6, 39.8]]);
    p.fill('n', (x, y, X, Y) => ((X >> 1) + (Y >> 1)) % 2 === 0, 't');
    p.rect('N', 1.5, 19.6, 38.5, 22.4); p.rect('N', 5.5, 38.2, 34.5, 39.8, 'nt');
    p.poly('w', [[3.5, 18.6], [16, 18.6], [13, 32.5], [8, 32.5]]);
    p.fill('b', (x, y, X, Y) => ((X >> 1) + (Y >> 1)) % 2 === 0, 'w');
    p.outline('K'); // the ink line round everything: it walls the whole picture in (the hardest level's trap)
    return { rows: p.rows(), pal: { n: ['#8a5a33', 'Wicker'], N: ['#5e3b20', 'Rim'], t: ['#e2b27a', 'Straw'], w: ['#fffaf0', 'Cloth'], b: ['#4a7fc1', 'Check'],
      a: ['#d8413a', 'Apple'], A: ['#9e2b2b', 'Apple shade'], h: ['#ffd0c8', 'Shine'], k: ['#3f2a1c', 'Stem'], g: ['#5aa547', 'Leaf'],
      y: ['#e8b04a', 'Bread'], Y: ['#b8792a', 'Crust'], c: ['#f6d79a', 'Cuts'], v: ['#8e5bb5', 'Grapes'], V: ['#5d3880', 'Grape shade'], K: ['#2e2a33', 'Ink'] } };
  }
};

module.exports = { PICS, grid, rnd };

if (require.main === module) {
  for (const [k, f] of Object.entries(PICS)) {
    const o = f(), n = o.rows.join('').replace(/\./g, '').length, cnt = {};
    o.rows.join('').split('').forEach((c) => { if (c !== '.') cnt[c] = (cnt[c] || 0) + 1; });
    console.log(k, o.rows[0].length + 'x' + o.rows.length, n, JSON.stringify(cnt));
    if (process.argv.includes('-v')) console.log(o.rows.join('\n'));
  }
}

// Pip Picnic v3 pictures: 16 more boards drawn from simple shapes, in the same { rows, pal } format as
// tools/pippicnic-art.js. Dev-only, not shipped. Our own art: simple, cute, picnic theme.
// Structure varies on purpose (it drives the puzzle): some flat and open, some nested layers, some walled by outline().
'use strict';
const { grid, rnd } = require('./pippicnic-art.js');

// rounded rectangle
function rrect(p, ch, x0, y0, x1, y1, r, only) {
  p.fill(ch, (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const dx = Math.max(x0 + r - x, 0, x - (x1 - r)), dy = Math.max(y0 + r - y, 0, y - (y1 - r));
    return dx * dx + dy * dy <= r * r;
  }, only);
}
// cells of `of` whose shifted copy (by dx, dy cells) falls off `body`: a crescent of shade or light
function rim(p, ch, of, body, dx, dy) {
  const mark = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (of.includes(p.g[y][x]) && !body.includes(p.at(x + dx, y + dy))) mark.push([x, y]);
  }
  mark.forEach(([x, y]) => { p.g[y][x] = ch; });
}
// a pointed leaf from a to b, widest (wid) in the middle
function leaf(p, ch, ax, ay, bx, by, wid, only) {
  p.fill(ch, (x, y) => {
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = ((x - ax) * dx + (y - ay) * dy) / L;
    if (u < 0 || u > 1) return false;
    return Math.hypot(x - ax - u * dx, y - ay - u * dy) <= wid * Math.sin(Math.PI * u);
  }, only);
}
// a thick smooth stroke through points (Catmull-Rom)
function stroke(p, ch, pts, t, only, ox, oy) {
  ox = ox || 0; oy = oy || 0;
  const sm = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 12; k++) {
      const s = k / 12, s2 = s * s, s3 = s2 * s;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
      sm.push([f(p0[0], p1[0], p2[0], p3[0]) + ox, f(p0[1], p1[1], p2[1], p3[1]) + oy]);
    }
  }
  sm.push([pts[pts.length - 1][0] + ox, pts[pts.length - 1][1] + oy]);
  p.fill(ch, (x, y) => sm.some(([sx, sy]) => (x - sx) ** 2 + (y - sy) ** 2 <= t * t), only);
}
const inSet = (p, set) => (x, y) => set.includes(p.at(Math.floor(x), Math.floor(y)));

const ALL = {
  // Sandwich: open and flat, side view: bread, lettuce, tomato, cheese, bread, seeds on top
  sandwich() {
    const p = grid(32, 22);
    rrect(p, 'b', 1.5, 15.5, 30.5, 21.2, 2);
    p.rect('y', 1, 13.6, 31, 15.6);
    [4.5, 11.5, 18.5, 25.5].forEach((x) => p.poly('y', [[x - 2.4, 15.4], [x + 2.4, 15.4], [x, 18.4]]));
    rrect(p, 'r', 2.5, 11.8, 29.5, 13.9, 1);
    p.fill('g', (x, y) => y > 9.6 + 0.9 * Math.sin(x * 1.4) && y < 12.4 + 0.9 * Math.sin(x * 1.1 + 1) && x > 0.6 && x < 31.4);
    p.edge('G', 'g', 'b', 'g');
    p.fill('b', (x, y) => y <= 10.4 && ((x - 16) / 15) ** 2 + ((Math.min(y, 9) - 9) / 8.6) ** 2 <= 1);
    p.edge('c', 'b', 'tlrb', 'gGyr');
    [[8, 4], [13, 2.6], [19, 2.6], [24, 4.4], [10.5, 6.6], [16, 5.4], [21.5, 6.8]].forEach(([sx, sy]) =>
      p.fill('w', (x, y) => Math.abs(x - sx) < 1 && Math.abs(y - sy) < 0.5, 'b'));
    return { rows: p.rows(), pal: { b: ['#e9b96e', 'Bread'], c: ['#b97a3a', 'Crust'], g: ['#6cbf4a', 'Lettuce'], G: ['#3f8a32', 'Leaf shade'],
      r: ['#e0463c', 'Tomato'], y: ['#f5c842', 'Cheese'], w: ['#f6e3b4', 'Seeds'] } };
  },
  // Pink lemonade: a glass with foam, ice, a striped straw and a lemon slice on the rim
  lemonade() {
    const p = grid(28, 34);
    p.poly('a', [[4.5, 7], [23.5, 7], [21.5, 33.4], [6.5, 33.4]]);
    p.edge('A', 'a', 'lr');
    p.rect('A', 6, 31, 22, 33.4, 'a');
    p.poly('p', [[6.1, 11], [21.9, 11], [20.5, 30.6], [7.5, 30.6]]);
    p.poly('i', [[9, 14.5], [12.6, 13.2], [13.8, 16.8], [10.2, 18]], 'p');
    p.poly('i', [[14.4, 19.4], [17.6, 18.2], [18.6, 21.6], [15.4, 22.6]], 'p');
    rim(p, 'q', 'p', 'pi', 2, 0);
    p.edge('P', 'p', 't', 'iq');
    [[10, 25], [13, 28], [16.5, 25.5], [12, 21.5], [18, 28]].forEach(([x, y]) => p.circ('u', x, y, 0.75, 'pq'));
    p.line('b', 12.5, 10.5, 17.5, 0.6, 1, '.a');
    p.fill('u', (x, y, X, Y) => Y % 3 === 0, 'b');
    p.circ('l', 21.5, 7, 4.7); p.circ('L', 21.5, 7, 3.7, 'l');
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; p.line('l', 21.5, 7, 21.5 + Math.cos(a) * 3.7, 7 + Math.sin(a) * 3.7, 0.35, 'L'); }
    return { rows: p.rows(), pal: { a: ['#bfe3ef', 'Glass'], A: ['#7fbcd1', 'Glass edge'], p: ['#f59bb3', 'Lemonade'], P: ['#fcd3de', 'Foam'],
      q: ['#de7593', 'Shade'], i: ['#effbff', 'Ice'], u: ['#ffffff', 'Stripes'], b: ['#4f86d6', 'Straw'], l: ['#e9b81c', 'Rind'], L: ['#fbe58a', 'Lemon'] } };
  },
  // Strawberry: seeds on red, a shade crescent, a shine, a leafy cap and stem
  strawberry() {
    const p = grid(28, 32);
    const body = (x, y) => { if (y < 7.5 || y > 31.4) return false; const t = (y - 7.5) / 23.9; return Math.abs(x - 14) <= 12.8 * Math.sin(Math.PI * (0.25 + 0.75 * t)); };
    p.fill('r', body);
    p.fill('q', (x, y) => body(x, y) && !body(x + 1.8, y + 1.6));
    p.fill('y', (x, y, X, Y) => Y % 3 === 1 && (X + (Y % 6 === 1 ? 0 : 2)) % 4 === 0 && Y > 9, 'rq');
    p.ell('w', 8.4, 14, 1.4, 2.6, 'r');
    p.ell('g', 14, 8, 6.5, 2);
    [[3.5, 10], [7.5, 12.4], [14, 13], [20.5, 12.4], [24.5, 10]].forEach(([x, y]) => leaf(p, 'g', 14, 7.6, x, y, 1.9));
    p.line('G', 14, 8, 15.6, 0.8, 0.95);
    p.line('G', 14, 8.2, 14, 11.5, 0.45, 'g');
    return { rows: p.rows(), pal: { r: ['#e23b45', 'Berry'], q: ['#a8222e', 'Shade'], y: ['#f7dc6f', 'Seeds'], w: ['#ffd2d6', 'Shine'],
      g: ['#4f9a3c', 'Leaves'], G: ['#2f6b25', 'Stem'] } };
  },
  // Kite: four bright panels framed in navy, cross spars, a tail with bows
  kite() {
    const p = grid(34, 40), cx = 17, cy = 13.5;
    const D = [[17, 0.4], [33.6, 13.5], [17, 29.6], [0.4, 13.5]];
    p.poly('r', D);
    p.fill('y', (x, y) => x > cx && y < cy, 'r'); p.fill('b', (x, y) => x < cx && y > cy, 'r'); p.fill('g', (x, y) => x > cx && y > cy, 'r');
    p.edge('f', 'r', 'tlrb', 'ybg'); p.edge('f', 'y', 'tlrb', 'rbg'); p.edge('f', 'b', 'tlrb', 'ryg'); p.edge('f', 'g', 'tlrb', 'ryb');
    p.ell('h', 10, 9, 2.4, 1.2, 'r'); p.ell('h', 24, 9, 2.4, 1.2, 'y');
    p.line('n', 17, 1, 17, 29, 0.55, 'rybgh'); p.line('n', 1, 13.5, 33, 13.5, 0.55, 'rybgh');
    stroke(p, 'n', [[17, 29.5], [14.5, 32], [17.5, 35], [13.5, 38], [10.5, 39.6]], 0.55);
    [[15.4, 31.4], [16.6, 35.2], [13.2, 38.2]].forEach(([x, y]) => {
      p.poly('p', [[x, y], [x - 3.2, y - 1.8], [x - 3.2, y + 1.8]]); p.poly('p', [[x, y], [x + 3.2, y - 1.8], [x + 3.2, y + 1.8]]);
    });
    return { rows: p.rows(), pal: { r: ['#e0463c', 'Red'], y: ['#f5c842', 'Yellow'], b: ['#4a7fc1', 'Blue'], g: ['#5aa547', 'Green'], h: ['#ffd9a8', 'Shine'],
      f: ['#2e3a5c', 'Frame'], n: ['#8a5a33', 'Spars'], p: ['#b77ad6', 'Bows'] } };
  },
  // Apple pie slice: nested layers, crust > filling > apple, lattice on top, on a plate
  pieslice() {
    const p = grid(38, 30);
    p.ell('p', 19, 25.4, 18.6, 4.4); p.edge('P', 'p', 'blr');
    const yt = (x) => 17 - 5.5 * (x - 1.5) / 35, yb = (x) => 24 - (x - 1.5) / 35;
    p.poly('f', [[1.5, 17], [36.5, 11.5], [36.5, 23], [1.5, 24]]);
    [[8, 20], [14, 18.6], [20, 19.6], [26, 17.6], [31.5, 18.8], [11, 22], [23, 22], [29, 21.6], [34.5, 16.4]].forEach(([x, y], k) =>
      p.ell('a', x, y, 1.9 + (k % 2) * 0.5, 1.2, 'f'));
    p.fill('j', (x, y, X, Y) => rnd(X, Y, 3) > 0.86, 'f');
    p.fill('k', (x, y) => y < yt(x) + 1.4 || y > yb(x) - 1.8, 'faj');
    p.poly('c', [[1.5, 17], [31, 3.6], [36.5, 11.5]]);
    p.fill('C', (x, y, X, Y) => (X + Y) % 5 === 0 || (X - Y + 50) % 5 === 0, 'c');
    for (let u = 0; u <= 1.001; u += 0.16) p.circ('k', 31 + 5.5 * u, 3.6 + 7.9 * u, 1.7);
    p.edge('c', 'k', 't', 'fajcCpP');
    return { rows: p.rows(), pal: { p: ['#dfe9f2', 'Plate'], P: ['#a9bccd', 'Plate rim'], f: ['#d9902f', 'Filling'], a: ['#f4d36b', 'Apple'], j: ['#8f4a1c', 'Syrup'],
      k: ['#a8662c', 'Crust'], c: ['#f3d9a4', 'Pastry'], C: ['#d99a4e', 'Lattice'] } };
  },
  // Red apple: shade and light crescents, shine, stem, leaf with a vein, all walled by an ink line
  apple() {
    const p = grid(32, 34);
    const body = (x, y) => ((x - 11) ** 2 + (y - 20) ** 2 <= 104 || (x - 21) ** 2 + (y - 20) ** 2 <= 104 || ((x - 16) / 13.4) ** 2 + ((y - 23) / 9.8) ** 2 <= 1) &&
      (x - 16) ** 2 + (y - 9) ** 2 > 7.5 && (x - 16) ** 2 + (y - 33.6) ** 2 > 3.6;
    p.fill('r', body);
    p.fill('q', (x, y) => body(x, y) && !body(x + 2.2, y + 1.8));
    p.fill('h', (x, y) => !body(x - 1.6, y - 1.4), 'r');
    p.ell('w', 8.6, 15.4, 1.6, 2.8, 'rh');
    p.line('n', 16, 11, 17.4, 2.6, 0.95);
    leaf(p, 'g', 17.6, 4.8, 27.6, 1.6, 2.7);
    p.line('v', 18.4, 4.6, 26.4, 2.2, 0.6, 'g');
    p.outline('K');
    return { rows: p.rows(), pal: { r: ['#d8343c', 'Apple'], q: ['#9c1f2a', 'Shade'], h: ['#ef6b6b', 'Light'], w: ['#ffe0e0', 'Shine'], n: ['#6b4325', 'Stem'],
      g: ['#5aa547', 'Leaf'], v: ['#2f6b25', 'Vein'], K: ['#2e2a33', 'Ink'] } };
  },
  // Pear: yellow-green with a blush, freckles, a shine, a stem and a leaf
  pear() {
    const p = grid(30, 36);
    const body = (x, y) => (x - 15) ** 2 + (y - 25.4) ** 2 <= 106 || ((x - 15) / 6.4) ** 2 + ((y - 15) / 7.4) ** 2 <= 1 ||
      (y > 15 && y < 23 && Math.abs(x - 15) <= 6.4 + (y - 15) * 0.5);
    p.fill('p', body);
    p.fill('q', (x, y) => body(x, y) && !body(x + 2, y + 1.6));
    p.ell('b', 10, 24.5, 3.8, 4.6, 'p');
    p.fill('k', (x, y, X, Y) => rnd(X, Y, 5) > 0.92 && body(x - 1, y) && body(x + 1, y) && body(x, y + 1) && body(x, y - 1), 'pqb');
    p.ell('w', 10.6, 13.4, 1.3, 2.7, 'p');
    p.line('n', 15, 9, 16.4, 1.6, 0.95);
    leaf(p, 'g', 16.4, 4.6, 26, 2.6, 2.6);
    p.fill('G', (x, y) => y > 4.6 - (x - 16.4) * 0.21, 'g');
    return { rows: p.rows(), pal: { p: ['#c9d65b', 'Pear'], q: ['#93a63a', 'Shade'], b: ['#eda163', 'Blush'], k: ['#7c6a2e', 'Freckles'], w: ['#f2f7c8', 'Shine'],
      n: ['#6b4325', 'Stem'], g: ['#6cbf4a', 'Leaf'], G: ['#3f8a32', 'Leaf shade'] } };
  },
  // Cheese wedge: a top face and a front face with holes, a red wax end, on a wooden board
  cheese() {
    const p = grid(38, 30);
    rrect(p, 'n', 0.6, 22, 37.4, 28.8, 1.6);
    p.fill('N', (x, y, X, Y) => ((Y === 24 || Y === 26) && rnd(X >> 2, Y, 7) > 0.35) || Y === 28, 'n');
    p.poly('Y', [[1.5, 16.2], [36.5, 9.4], [36.5, 22.6], [1.5, 22.6]]);
    p.poly('y', [[1.5, 16.2], [28.4, 3], [36.5, 9.4]]);
    p.edge('w', 'y', 'b', 'y');
    [[8, 19.5, 1.8], [15, 17.4, 2.4], [23, 19.8, 1.6], [29.5, 15.4, 2.3], [19, 21.4, 1.1], [33.5, 20.4, 1.4]].forEach(([x, y, r]) => {
      p.circ('h', x, y, r, 'Y'); p.fill('H', (cx, cy) => (cx - x) ** 2 + (cy - y) ** 2 <= r * r && (cx - x) ** 2 + (cy - y - 0.9) ** 2 > r * r, 'h');
    });
    [[16, 10.2, 2], [25, 7.4, 1.6], [28.6, 9.6, 1.1]].forEach(([x, y, r]) => p.ell('h', x, y, r, r * 0.65, 'y'));
    p.fill('r', (x) => x > 35, 'YyhHw');
    return { rows: p.rows(), pal: { n: ['#b07a45', 'Board'], N: ['#83552c', 'Grain'], Y: ['#f0b93a', 'Cheese'], y: ['#f8d65e', 'Top'], w: ['#fdeaa0', 'Shine'],
      h: ['#c98a1f', 'Holes'], H: ['#94600d', 'Hole shade'], r: ['#d8413a', 'Wax'] } };
  },
  // Lollipop: a three-colour swirl with a rim and shine, a stick with a bow
  lollipop() {
    const p = grid(36, 40), cx = 18, cy = 15, R = 14.8;
    p.fill('p', (x, y) => Math.hypot(x - cx, y - cy) <= R);
    const band = 'pmy';
    p.fill('m', (x, y, X, Y) => {
      const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
      const k = Math.floor((a / (2 * Math.PI) + 1) * 3 + r / 2.6) % 3;
      p.g[Y][X] = band[k]; return false;
    }, 'p');
    p.fill('e', (x, y) => Math.hypot(x - cx, y - cy) > R - 1.1, 'pmy');
    p.ell('h', 11, 9.5, 2, 3.4, 'pmy'); p.circ('h', 13.6, 6, 0.9, 'pmy');
    p.rect('u', 16.2, 29, 19, 39.8);
    p.poly('v', [[18, 31.4], [12.5, 28.8], [12.5, 34]]); p.poly('v', [[18, 31.4], [23.5, 28.8], [23.5, 34]]);
    p.circ('V', 18, 31.4, 1.4);
    p.line('V', 17, 32.4, 15, 35, 0.6); p.line('V', 19, 32.4, 21, 35, 0.6);
    return { rows: p.rows(), pal: { p: ['#f07aa8', 'Pink'], m: ['#7fd3b8', 'Mint'], y: ['#f7dc6f', 'Lemon'], e: ['#c0447a', 'Rim'], h: ['#fde3ee', 'Shine'],
      u: ['#e3d6bd', 'Stick'], v: ['#8e5bb5', 'Bow'], V: ['#5d3880', 'Knot'] } };
  },
  // Teapot: a round blue pot with a gold band, flower dots, spout, handle, lid and steam
  teapot() {
    const p = grid(32, 27, 1.25);
    p.fill('t', (x, y) => { const rx = ((x - 5.6) / 4.6) ** 2 + ((y - 15) / 5.6) ** 2, ri = ((x - 5.6) / 2.4) ** 2 + ((y - 15) / 3.5) ** 2; return x < 9 && rx <= 1 && ri > 1; });
    p.poly('t', [[22, 13], [23.4, 20.6], [28.6, 11.2], [31.4, 7.2], [30.4, 6.2], [26.4, 9.4]]);
    p.ell('t', 16, 16.2, 10.6, 9);
    p.rect('q', 10.4, 24.2, 21.6, 26, null);
    rim(p, 'q', 't', 'tq', 2, 2);
    p.ell('l', 10.4, 12.4, 1.6, 3, 't');
    p.fill('b', (x, y) => y > 11.2 && y < 12.6, 'tq');
    [[12, 17.4], [18, 19], [21.6, 15.2], [14.6, 21.6], [16.4, 15], [9, 20]].forEach(([x, y]) => { p.circ('f', x, y, 1.3, 'tq'); p.circ('b', x, y, 0.45, 'f'); });
    p.ell('t', 16, 7.6, 6.2, 2); p.edge('q', 't', 'b', 'tqlbf');
    p.circ('b', 16, 4.6, 1.8);
    p.circ('s', 30.4, 3.6, 1.3); p.circ('s', 28.4, 1.6, 1); p.circ('s', 31.6, 0.8, 0.8);
    return { rows: p.rows(), pal: { t: ['#5b9bd5', 'Teapot'], q: ['#3a6fa8', 'Shade'], l: ['#b5d8f5', 'Shine'], b: ['#f2c94c', 'Gold'], f: ['#f4a3c0', 'Flowers'],
      s: ['#d5dde6', 'Steam'] } };
  },
  // Hot dog: a bun round a sausage with a mustard zigzag, shine and shade
  hotdog() {
    const p = grid(40, 26);
    p.fill('b', (x, y) => y < 14 && ((x - 20) / 18.6) ** 2 + ((y - 12.6) / 7) ** 2 <= 1);
    p.line('r', 2.4, 12.6, 37.6, 12.6, 3.5);
    rim(p, 'R', 'r', 'rR', 0, -1);
    p.line('h', 6, 10.6, 34, 10.6, 0.55, 'r');
    const zz = []; for (let x = 5, k = 0; x <= 35; x += 2.5, k++) zz.push([x, k % 2 ? 13 : 10.4]);
    for (let i = 0; i < zz.length - 1; i++) p.line('y', zz[i][0], zz[i][1], zz[i + 1][0], zz[i + 1][1], 0.6, 'rhR');
    p.fill('b', (x, y) => y >= 14.2 && ((x - 20) / 19.6) ** 2 + ((y - 14.2) / 7.6) ** 2 <= 1);
    p.fill('c', (x, y) => y < 15.6, 'b');
    p.fill('B', (x, y) => y >= 14.2 && !(((x - 20) / 19) ** 2 + ((y - 13) / 7.2) ** 2 <= 1), 'b');
    p.ell('c', 9, 17.6, 3.4, 1, 'b');
    return { rows: p.rows(), pal: { b: ['#e8a65a', 'Bun'], B: ['#b8742f', 'Bun shade'], c: ['#f6d29c', 'Soft bun'], r: ['#c8452e', 'Sausage'],
      R: ['#8f2a1c', 'Shade'], h: ['#ee8a6a', 'Shine'], y: ['#f5cf3b', 'Mustard'] } };
  },
  // Pretzel: a twisted knot with shade below, shine above, salt and crossing shadows
  pretzel() {
    const p = grid(36, 32, 1.1);
    const P = [[11.5, 25.5], [18, 15.4], [23, 9.4], [28, 6], [32.4, 9], [33.4, 15], [31, 21.4], [25.6, 26.4], [18, 28.2], [10.4, 26.4], [5, 21.4], [2.6, 15],
      [3.6, 9], [8, 6], [13, 9.4], [18, 15.4], [24.5, 25.5]].map(([x, y]) => [18 + (x - 18) * 0.88, y]);
    stroke(p, 'q', P, 3.1, null, 0.4, 0.6);
    stroke(p, 'n', P, 2.8);
    stroke(p, 'h', P, 0.55, 'n', -0.9, -0.9);
    p.fill('d', (x, y) => Math.hypot(x - 18, y - 15.4) < 3.4 && Math.abs((x - 18) + (y - 15.4) * 0.62) < 0.9, 'nh');
    p.fill('w', (x, y, X, Y) => rnd(X, Y, 9) > 0.9, 'n');
    return { rows: p.rows(), pal: { q: ['#6e3f1c', 'Shade'], n: ['#b8702e', 'Pretzel'], h: ['#e3a65e', 'Shine'], d: ['#8a521f', 'Twist'], w: ['#ffffff', 'Salt'] } };
  },
  // Bumble bee: striped body, see-through wings with rims, a smiling head, antennae and legs
  bee() {
    const p = grid(40, 34);
    p.ell('a', 16.6, 9.4, 7, 9.2); p.ell('a', 27, 10.4, 6.4, 8.6);
    p.edge('A', 'a', 'tlrb');
    p.line('A', 17, 16, 16, 4, 0.4, 'a'); p.line('A', 26.4, 16.4, 27, 5, 0.4, 'a');
    const body = (x, y) => ((x - 22) / 14.4) ** 2 + ((y - 21.8) / 10.6) ** 2 <= 1;
    p.fill('y', body);
    p.fill('k', (x) => (x > 15.4 && x < 19) || (x > 24 && x < 27.6) || x > 32.4, 'y');
    p.poly('k', [[35, 19.6], [39.6, 21.4], [35, 23.2]]);
    p.fill('Y', (x, y) => body(x, y) && !body(x - 1, y + 2.2), 'y');
    p.ell('h', 21.4, 15, 2.8, 1.1, 'y'); p.ell('h', 29.8, 15.6, 1.8, 1, 'y');
    p.circ('k', 8.4, 20.4, 6.8);
    p.circ('w', 6.4, 18.4, 2.1, 'k'); p.circ('k', 5.9, 18.6, 0.7, 'w');
    p.ell('p', 5.4, 23.2, 2, 1.4, 'k');
    p.line('k', 8, 14.6, 4.4, 6.4, 0.55); p.circ('k', 4.4, 6.4, 1.1);
    p.line('k', 10.6, 14.4, 13.2, 6.2, 0.55); p.circ('k', 13.2, 6.2, 1.1);
    [[16.4, 29.6, 14.6, 33.2], [22.4, 30.4, 22, 33.4], [28.4, 29.4, 30.2, 32.8]].forEach(([a, b, c, d]) => p.line('k', a, b, c, d, 0.6));
    return { rows: p.rows(), pal: { a: ['#cfe8f7', 'Wings'], A: ['#8fbedc', 'Wing rim'], y: ['#f5c535', 'Body'], Y: ['#d79a1e', 'Shade'], h: ['#fbe9a0', 'Shine'],
      k: ['#2b2730', 'Stripes'], w: ['#ffffff', 'Eye'], p: ['#f08fb0', 'Cheek'] } };
  },
  // Cookie: a wobbly round with chocolate chips, a bite out, crumbs, a toasted edge
  cookie() {
    const p = grid(38, 38), cx = 19, cy = 19.6;
    const R = (x, y) => { const a = Math.atan2(y - cy, x - cx); return 17.6 + 0.5 * Math.sin(a * 5) + 0.3 * Math.sin(a * 9 + 1); };
    const bites = [[33.4, 6.4, 4.6], [29, 2.8, 3.4], [36.6, 11.2, 3]];
    const bitten = (x, y) => bites.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 <= r * r);
    p.fill('c', (x, y) => Math.hypot(x - cx, y - cy) <= R(x, y) && !bitten(x, y));
    p.fill('C', (x, y) => { const d = R(x, y) - Math.hypot(x - cx, y - cy); return d < 1.1 || (d < 2.4 && x + y > 40); }, 'c');
    p.fill('b', (x, y) => bites.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 <= (r + 1.3) ** 2), 'cC');
    p.ell('h', 11, 10, 4.2, 2.2, 'c');
    for (let k = 0; k < 16; k++) {
      const ang = k * 2.39996, rad = 3 + 11.6 * Math.sqrt((k + 0.5) / 16), x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
      p.circ('k', x, y, 1.3 + rnd(k, 1, 3) * 0.6, 'cCbh');
    }
    const snap = p.rows(); p.fill('K', (x, y, X, Y) => (snap[Y][X - 1] || '.') !== 'k' && (Y ? snap[Y - 1][X] : '.') !== 'k', 'k');
    [[31, 9.6], [33.2, 13.8], [26.2, 4.2]].forEach(([x, y]) => p.circ('C', x, y, 0.8, '.'));
    return { rows: p.rows(), pal: { c: ['#d9a45b', 'Cookie'], C: ['#a86c2c', 'Toasted'], b: ['#f0c98a', 'Bite'], h: ['#ecbf78', 'Shine'],
      k: ['#4a2a17', 'Chips'], K: ['#7a4a2b', 'Chip shine'] } };
  },
  // Ladybug on a leaf: red shell with spots and a shine, black head with eyes, legs, antennae; leaf with veins
  ladybug() {
    const p = grid(38, 38);
    leaf(p, 'g', 1.4, 36.6, 36.6, 1.4, 14);
    p.fill('G', (x, y) => x + y > 38, 'g');
    p.line('v', 2, 36, 36, 2, 0.5, 'gG');
    for (let u = 0.2; u < 0.85; u += 0.16) {
      const x = 1.4 + 35.2 * u, y = 36.6 - 35.2 * u;
      p.line('v', x, y, x - 4.6, y - 6, 0.4, 'gG'); p.line('v', x, y, x + 6, y + 4.6, 0.4, 'gG');
    }
    [[9.6, 16, 6, 13.6], [9, 21.4, 5.2, 21.6], [9.6, 26.6, 6.2, 29.4], [28.4, 16, 32, 13.6], [29, 21.4, 32.8, 21.6], [28.4, 26.6, 31.8, 29.4]].forEach(([a, b, c, d]) => p.line('k', a, b, c, d, 0.6));
    p.circ('k', 19, 9, 5.4);
    p.line('k', 17, 5, 13.4, 1, 0.5); p.line('k', 21, 5, 24.6, 1, 0.5);
    const body = (x, y) => ((x - 19) / 12.2) ** 2 + ((y - 22) / 13.2) ** 2 <= 1;
    p.fill('r', body);
    p.fill('q', (x, y) => body(x, y) && !body(x + 1.8, y + 1.8));
    p.fill('k', (x, y) => Math.abs(x - 19) < 0.5 && y > 10, 'rq');
    [[13.6, 16.6, 2.2], [24.4, 16.6, 2.2], [12.6, 24.4, 2.4], [25.4, 24.4, 2.4], [16.4, 30, 1.6], [21.6, 30, 1.6]].forEach(([x, y, r]) => p.circ('k', x, y, r, 'rq'));
    p.ell('w', 12.6, 12.8, 2.4, 1.4, 'r');
    p.circ('e', 16.8, 7, 1.3, 'k'); p.circ('e', 21.2, 7, 1.3, 'k');
    return { rows: p.rows(), pal: { g: ['#7cc65a', 'Leaf'], G: ['#4f9a3c', 'Leaf shade'], v: ['#2f6b25', 'Veins'], r: ['#e0383e', 'Shell'], q: ['#9c1f2a', 'Shade'],
      k: ['#2b2730', 'Spots'], w: ['#ffd0d0', 'Shine'], e: ['#ffffff', 'Eyes'] } };
  },
  // Honey jar: honey in a glass jar with a label and a honeycomb, a checked cloth lid, a dipper, walled by ink
  honeyjar() {
    const p = grid(36, 40);
    p.line('n', 23, 16, 31, 5, 1);
    p.ell('n', 32.4, 3.4, 3.2, 2.8); p.fill('N', (x, y, X) => X % 2 === 0, 'n');
    p.fill('n', (x, y) => Math.hypot(x - 32.4, y - 3.4) > 3, 'N');
    rrect(p, 'y', 3.6, 13, 32.4, 38.6, 6);
    rim(p, 'Y', 'y', 'yY', 2, 2);
    rrect(p, 'w', 6.4, 17, 8.4, 33, 0.9, 'yY');
    p.rect('a', 8, 10, 28, 13.4);
    p.line('y', 12, 13, 12, 15.6, 1); p.line('y', 24, 13, 24, 14.6, 0.9);
    p.rect('r', 4, 2.6, 32, 8.6);
    for (let x = 5.5; x <= 30.6; x += 3.1) p.circ('r', x, 8.6, 1.6);
    p.fill('R', (x, y, X, Y) => ((X >> 1) + (Y >> 1)) % 2 === 0, 'r');
    p.rect('n', 7.4, 9.4, 28.6, 10.4);
    p.ell('l', 18, 26, 9.6, 6.6, 'yYw'); p.edge('L', 'l', 'tlrb', 'l');
    const hex = (hx, hy, r) => p.fill('h', (x, y) => { const dx = Math.abs(x - hx), dy = Math.abs(y - hy); return dy <= r * 0.87 && dx * 0.5 + dy * 0.58 <= r * 0.87 * 0.58 * 2 * 0.86; }, 'l');
    [[14.8, 24.4], [18, 22.6], [21.2, 24.4], [14.8, 28], [18, 26.2], [21.2, 28]].forEach(([x, y]) => hex(x, y, 1.6));
    p.outline('K');
    return { rows: p.rows(), pal: { y: ['#e89a1c', 'Honey'], Y: ['#b8670f', 'Deep honey'], w: ['#fde2a6', 'Shine'], a: ['#cfe3ea', 'Glass'],
      r: ['#d8413a', 'Cloth'], R: ['#f6c6c0', 'Checks'], n: ['#8a5a33', 'Wood'], N: ['#5e3b20', 'Grooves'], l: ['#e9f2d8', 'Label'], L: ['#6b8f3a', 'Label rim'],
      h: ['#f2c94c', 'Comb'], K: ['#2e2a33', 'Ink'] } };
  }
};

// play order: roughly growing in size and detail
const ORDER = ['strawberry', 'pear', 'lemonade', 'kite', 'sandwich', 'hotdog', 'teapot', 'pieslice', 'cheese', 'lollipop', 'apple', 'bee', 'pretzel', 'ladybug', 'cookie', 'honeyjar'];
const PICS2 = {};
ORDER.forEach((k) => { PICS2[k] = ALL[k]; });

module.exports = { PICS2 };

if (require.main === module) {
  for (const [k, f] of Object.entries(PICS2)) {
    const o = f(), n = o.rows.join('').replace(/\./g, '').length, cnt = {};
    o.rows.join('').split('').forEach((c) => { if (c !== '.') cnt[c] = (cnt[c] || 0) + 1; });
    console.log(k, o.rows[0].length + 'x' + o.rows.length, n, JSON.stringify(cnt));
    if (process.argv.includes('-v')) console.log(o.rows.join('\n'));
  }
}

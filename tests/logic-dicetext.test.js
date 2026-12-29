// v1.268.6 every card says what it does (it_d4b2b9b2): for each gear card, at base, + and ++ (each path), and each
// die it takes, the numbers its text states are the numbers D.place really gives on a fresh fight (no tree, no
// artifact, no foe trait). The words are read by a small parser (deal, hit, block, heal, burn, Dazed, Corrode,
// Thorns, Grudge, Fury, Shock, mana, Aura; 'A 6:', '1–3:', 'Odd:' lines; two-dice totals). A sentence it cannot
// read, or one that hangs on the fight (Grove resting, your Grudge, next turn), is not checked; a card it can read
// none of is in NOCHECK with its reason. Then every offer (new gear, rare gear, an upgrade, the Library) shows the
// whole rule with the + numbers, never only the change.
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../games/dice/dice.js');

const CODE = { warrior: 'RSN-48213', archer: 'RASN-48213', mage: 'RMO-48213', guardian: 'RGM-48213', druid: 'RHB-48213' };
// Cards whose words are about later turns, other cards or the fight state: nothing a single die shows now.
const NOCHECK = {
  cleaver: 'cuts a die', fan: 'needs a burning foe', coin: 'rolls a die again', stone: 'makes a die', net: 'skips a move',
  bomb: 'checked: deal 15', mark: 'next hit', dodge: 'next move', smoke: 'next move', nock: 'next shot', split: 'makes dice',
  quiver: 'keeps a die', magic: 'arrows: own test', unbreak: 'next move', sstrike: 'spends Grudge', retaliate: 'spends Grudge',
  seed: 'not on turn 1', greenmend: 'needs Grove pips', bear: 'Grove', wolf: 'Grove', wyvern: 'Grove', owl: 'Grove',
  sigil: 'mana cap', bash: 'a shove: block, then deal it, half used up', seedpod: 'the Grove fills', hold: 'kept block', trap: 'quest item', taunt: 'quest item', torch: 'quest item'
};
const NUM = (t) => (t === 'X' ? 'X' : +t);
function fresh(cls) {
  const s = D.newRun(CODE[cls] || CODE.warrior); s.arts = []; D.enter(s, 0);
  const f = s.fight; f.traits = []; f.guard = 0; f.block = 0; f.hp = f.max = 99; f.add = 0; f.fury = 0;
  s.hp = 10; s.maxHp = 40;
  return s;
}
const KEYS = { dmg: (s) => -s.fight.hp, block: (s) => s.fight.pBlock || 0, heal: (s) => s.hp, burn: (s) => s.fight.burn || 0,
  dazed: (s) => s.fight.fweak || 0, corrode: (s) => s.fight.corrode || 0, thorns: (s) => s.fight.thorns || 0,
  grudge: (s) => s.fight.grudge || 0, fury: (s) => s.fight.fury || 0, shock: (s) => s.fight.shock || 0,
  mana: (s) => s.fight.mana || 0, aura: (s) => s.fight.aura || 0, grove: (s) => s.fight.grove || 0 };
function measure(s) { const o = {}; for (const k in KEYS) o[k] = KEYS[k](s); return o; }

// One clause ('deal X+2', 'foe Dazed +1') -> [key, fn(v, x)] or null. x: { tot, hi } for two-dice cards.
function clause(c) {
  let m;
  const val = (a, op, b, v) => { const n = a === 'X' ? v : a === 'the total' ? v : a === 'the higher' ? v : +a; return op ? (op === '+' ? n + +b : n - +b) : n; };
  c = c.trim().replace(/ damage$/, '').replace(/^and /, '');
  if ((m = /^(?:deal|hit) (X|\d+|the total|the higher)(?: ?([+\u2212])(\d+))?( twice| three times)?$/i.exec(c))) { const k = m[4] ? (m[4] === ' twice' ? 2 : 3) : 1; return ['dmg', (v) => k * val(m[1], m[2], m[3], v)]; }
  if ((m = /^(?:deal|hit) half of X( round (down|up))?(?: ?\+(\d+))?$/i.exec(c))) return ['dmg', (v) => half(v, m[2]) + +(m[3] || 0)];
  if ((m = /^block (\d+)\u2212X$/.exec(c))) return ['block', (v) => Math.max(0, +m[1] - v)];
  if (/^(?:its next attack hits once fewer|dodge all hits|back in \d turns|Clear your statuses)$/.test(c)) return ['none', () => 0];
  if ((m = /^hits of (\d) and (\d)$/.exec(c))) return ['dmg', () => +m[1] + +m[2]];
  if (/^then X$/.test(c)) return ['dmg', (v) => v];   // Keen Pair++: hit X+1, then X
  if ((m = /^block (X|\d+|the total)(?: ?([+\u2212])(\d+))?$/i.exec(c))) return ['block', (v) => val(m[1], m[2], m[3], v)];
  if (/^block that much$/i.test(c)) return ['block', (v) => v];
  if ((m = /^(?:also )?blocks (\d+)(?: instead)?(?: \(no Thorns\))?$/.exec(c))) return ['block', () => +m[1]];
  if ((m = /^heal (\d+)$/i.exec(c))) return ['heal', () => +m[1]];
  if ((m = /^heal half of X round (up|down)(?: \+(\d+))?$/i.exec(c))) return ['heal', (v) => half(v, m[1]) + +(m[2] || 0)];
  if ((m = /^burn (\d+)$/i.exec(c))) return ['burn', () => +m[1]];
  if ((m = /^(?:any die )?burn half of X( round (down|up))?(?: and hit (\d+))?$/i.exec(c))) return [['burn', (v) => half(v, m[2])]].concat(m[3] ? [['dmg', () => +m[3]]] : []);
  if ((m = /^foe Dazed \+?(\d+)$/i.exec(c))) return ['dazed', () => +m[1]];
  if ((m = /^Corrode \+(\d+)$/.exec(c))) return ['corrode', () => +m[1]];
  if ((m = /^Thorns (?:\+(\d+)|(X)(?:([+\u2212])(\d+))?)$/i.exec(c))) return ['thorns', (v) => (m[1] ? +m[1] : val('X', m[3], m[4], v))];
  if ((m = /^Grudge \+(\d+)$/.exec(c))) return ['grudge', () => +m[1]];
  if ((m = /^Fury \+(\d+)$/.exec(c))) return ['fury', () => +m[1]];
  if ((m = /^Shock \+(\d+)$/.exec(c))) return ['shock', () => +m[1]];
  if ((m = /^add X(?:([+\u2212])(\d+))? as mana$/i.exec(c))) return ['mana', (v) => val('X', m[1], m[2], v)];
  if ((m = /^Aura (\d+)$/.exec(c))) return ['aura', () => +m[1]];
  if ((m = /^(?:Grove: )?add (X|both dice)(?: ?\+(\d+))?(?: to (?:it|the Grove))?$/i.exec(c))) return ['grove', (v) => v + +(m[2] || 0)];
  if ((m = /^the 2nd hit \+(\d+)$/.exec(c))) return ['dmg', () => +m[1]];
  if ((m = /^deals (\d+) more$/.exec(c))) return ['dmg', () => +m[1]];
  return null;
}
function half(v, r) { return r === 'up' ? Math.ceil(v / 2) : r === 'down' ? Math.floor(v / 2) : v % 2 ? NaN : v / 2; }   // 'half' with no rounding: only an even die says it
// A sentence's condition: null (always), a test on v, or false (it hangs on the fight: not checked).
function cond(t) {
  let m;
  if ((m = /^Takes a (\d) too: it spills, (.*)$/.exec(t)) || (m = /^A (\d) spills: (.*)$/.exec(t))) return [(v) => v === +m[1], m[2], true];
  if ((m = /^(?:A|An) (\d)(?:, (\d))?(?: or (\d))?:? (.*)$/.exec(t))) { const set = [m[1], m[2], m[3]].filter(Boolean).map(Number); return [(v) => set.includes(v), m[4]]; }
  if ((m = /^(\d)\u2013(\d): (.*)$/.exec(t))) return [(v) => v >= +m[1] && v <= +m[2], m[3]];
  if ((m = /^(\d) or (\d): (.*)$/.exec(t))) return [(v) => v === +m[1] || v === +m[2], m[3]];
  if ((m = /^Odd: (.*)$/i.exec(t))) return [(v) => v % 2 === 1, m[1]];
  if ((m = /^Even: (.*)$/i.exec(t))) return [(v) => v % 2 === 0, m[1]];
  if ((m = /^Takes a (\d) too$/.exec(t))) return [() => false, ''];
  if ((m = /^Grove open: (.*)$/.exec(t))) return [null, m[1]];
  if (/^(?:Any 2 dice|A pair|Two in a row|Total [^:]+): /.test(t)) return [null, t.replace(/^[^:]+: /, '')];
  return [null, t];
}
const SKIP = /Grove resting|Resting|Grudge \u00d7|half your Grudge|for each|next|2nd die|Once a|each turn|each time|past the cap|Fire Coat|up to \d|Blood Price|Jolt|Aura a hit|foe move|after the foe|Bleed|gives you|back|throw|later|rolled again|if the foe|Spend all|The die picks|At 12|Free a held|Cut a die|Keep|Roll a|skips|Dodge|twice a turn\)|3 times|stop fading|you keep|then deal your block|then Dazed|Take 3 pips|transform|both dice \+/;
// Claims for card g at die v (or two dice a, b): { key: number }, and whether every sentence was read.
function claims(s, ci, v, b) {
  const cd = D.card(s.gear[ci], s);
  let lines;
  if (cd.lines) lines = [D.cardLines(s.gear[ci], s)[D.splitLine(cd.id, v)]];
  else {
    let t = D.cardText(s.gear[ci], null, s);
    if (cd.pathName) t = t.slice(cd.pathName.length + 2).replace(/^./, (x) => x.toUpperCase());
    lines = t.replace(/; past \d+, hits instead/, '').split(/\. /);
  }
  const out = {}, x = b == null ? v : cd.duo && /higher/.test(lines.join()) ? Math.max(v, b) : v + b;
  let all = true, base = null, skipV = false;
  for (let ln of lines) {
    ln = ln.replace(/\.$/, '').replace(/,? (?:at least 1|1 at least)/, '!MIN').replace(/, (?:twice|three times) a turn$/, '').replace(/ \(the 1st a turn\)$/, '').replace(/, through Guard/, '');
    let [test, rest, swap] = cond(ln);
    rest = rest.replace(/, round (up|down)/g, ' round $1').replace(/, \+(\d)/g, ' +$1').replace(/, (twice|three times)$/, ' $1').replace(/^Any die, /, 'any die ')
      .replace(/, \d more if the foe is Dazed$/, '').replace(/; up to \d block you keep stays$/, '')
      .replace(/ \+ (?:your Grudge \u00d71\.75|2 for each foe Dazed)/, '').replace(/, then Dazed \u22122$/, '').replace(/, its next attack hits once fewer$/, '');   // no Grudge, no Dazed foe on a fresh fight
    if (SKIP.test(rest)) { all = false; if (test && test(v)) skipV = true; continue; }
    if (test && !test(v)) continue;
    const parts = rest.split(/, | and (?=deal|block|hit|heal|burn)/);
    const got = [];
    let ok = true;
    for (const p of parts) {
      if (p === '!MIN') { if (got.length) got[got.length - 1].min = 1; continue; }
      const q = p.replace('!MIN', '');
      const r = clause(q);
      if (!r) { ok = false; break; }
      (Array.isArray(r[0]) ? r : [r]).forEach((y) => got.push({ k: y[0], f: y[1], min: /!MIN/.test(p) ? 1 : 0 }));
    }
    if (!ok) { all = false; if (test && test(v)) skipV = true; continue; }
    if (swap || (test && /instead/.test(ln))) for (const k in out) delete out[k];
    for (const y of got) { let n = y.f(x); if (y.min) n = Math.max(1, n); out[y.k] = (out[y.k] || 0) + n; }
    if (!test) base = base || 1;
  }
  delete out.none;
  return skipV ? { out: {}, all: false } : { out, all };
}

function cases() {
  const list = [];
  for (const id of Object.keys(D.CARDS)) {
    const C = D.CARDS[id];
    if (C.spell || C.item || /^(hands|arms|ujolt|usap|uward|ucold)$/.test(id)) continue;
    const cls = D.cardCls(id) || 'warrior', isW = !!(D.weapon(id) && D.weapon(id).id === id);
    const lv = [0].concat(C.up || C.paths ? [1] : [], C.up2 || C.paths ? [2] : []);
    for (const L of lv) for (const p of L && C.paths ? ['A', 'B'] : [null]) {
      const g = { id, up: L === 2 ? 2 : L === 1 }; if (p) g.path = p;
      list.push({ id, cls, isW, g, name: D.card(g).name + (p ? '/' + p : '') });
    }
  }
  return list;
}
function run(cs, v, b) {
  const t = fresh(cs.cls);
  if (cs.isW) { t.weapon = cs.id; t.gear = [Object.assign({}, cs.g), { id: 'herbs' }]; } else t.gear = [{ id: t.weapon }, Object.assign({}, cs.g)];
  const ci = cs.isW ? 0 : 1;
  t.fight.dice = [{ v, on: -1 }].concat(b != null ? [{ v: b, on: -1 }] : []);
  if (D.why(t, 0, ci)) return null;
  const c = claims(t, ci, v, b), a = measure(t);
  D.place(t, 0, ci);
  if (b != null) { if (D.why(t, 1, ci)) return null; D.place(t, 1, ci); }
  const z = measure(t), got = {};
  for (const k in z) if (z[k] !== a[k]) got[k] = z[k] - a[k];
  return { c, got };
}

test('every gear card x level x die: the numbers in its text are the numbers it gives', () => {
  const bad = [], none = [];
  for (const cs of cases()) {
    let checked = 0;
    const duo = D.card(cs.g).duo, two = D.card(cs.g).two;
    for (let v = 1; v <= 6; v++) for (const b of duo ? [1, 2, 3, 4, 5, 6] : [null]) {
      if (two) continue;   // Volley: its own test below
      const r = run(cs, v, b);
      if (!r) continue;
      for (const k in r.c.out) {
        checked++;
        if ((r.got[k] || 0) !== r.c.out[k]) bad.push(cs.name + ' ' + v + (b != null ? '+' + b : '') + ': text ' + k + ' ' + r.c.out[k] + ', code ' + (r.got[k] || 0));
      }
      if (r.c.all && Object.keys(r.c.out).length) for (const k in r.got) if (!(k in r.c.out) && k !== 'heal' && k !== 'grove') bad.push(cs.name + ' ' + v + ': code also gives ' + k + ' ' + r.got[k] + ' (not in the text)');
    }
    if (process.env.TEXT_DEBUG) console.log(cs.name, checked);
    if (!checked && !two && !NOCHECK[cs.id]) none.push(cs.name);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(none, [], 'cards with no number checked: read them, or add them to NOCHECK with why');
});

test('Volley: the 1st die deals itself, a 2nd of the same number deals it +4 (+: +5), as the text says', () => {
  for (const up of [false, true]) {
    const s = fresh('archer'); s.gear = [{ id: 'short' }, { id: 'volley', up }];
    assert.match(D.cardText(s.gear[1]), up ? /Deal X\. A 2nd die of the same number: deal it \+5/ : /Deal X\. A 2nd die of the same number: deal it \+4/);
    s.fight.dice = [{ v: 3, on: -1 }, { v: 3, on: -1 }];
    D.place(s, 0, 1); assert.equal(99 - s.fight.hp, 3);
    D.place(s, 1, 1); assert.equal(99 - s.fight.hp, 3 + 3 + 4 + (up ? 1 : 0));
  }
});

test('Magic Quiver and Magic Quiver+: the whole rule has each arrow with the + in it, as D.place deals it', () => {
  for (const up of [false, true]) {
    const full = D.fullText({ id: 'magic', up });
    for (let v = 1; v <= 6; v++) {
      const s = fresh('archer'); s.gear = [{ id: 'short' }, { id: 'magic', up }]; s.fight.dice = [{ v, on: -1 }];
      D.place(s, 0, 1);
      const a = D.MAGIC[D.magicRow(v)], n = a.dmg == null ? Math.ceil(v / 2) + a.plus + (up ? 1 : 0) : a.dmg + (up ? 1 : 0);
      assert.equal(99 - s.fight.hp, n);
      if (a.dmg != null) assert.ok(full.includes(a.name + ': deal ' + n), full);
      else assert.ok(full.includes(a.name + ': deal half +' + (a.plus + (up ? 1 : 0))), full);
    }
  }
});

test('every upgrade offer (camp, shop) states the whole + rule, not only the change', () => {
  const s = D.newRun('RSN-48213');
  for (const id of Object.keys(D.CARDS)) {
    const C = D.CARDS[id];
    if (!C.up || C.quest || C.paths) continue;
    const t = D.offerText({ t: C.item ? 'itemup' : 'up', id }, s).text, plus = D.cardText({ id, up: true }, null, s);
    assert.ok(t.includes(plus), id + ': ' + t);
    const a = D.card({ id }), b = D.card({ id, up: true });
    if (JSON.stringify(a.need) !== JSON.stringify(b.need)) assert.ok(t.startsWith('Takes ' + D.needText(b.need) + ' now, not just ' + D.needText(a.need)), t);
    if (a.spell && a.cost !== b.cost) assert.ok(t.startsWith('Costs ' + b.cost + ' mana now, not ' + a.cost), t);
  }
  assert.equal(D.offerText({ t: 'up', id: 'shield' }, s).text, 'Takes 1\u20134 now, not just 1\u20133: Block that much.');
  assert.equal(D.offerText({ t: 'up', id: 'dodge' }, s).text, 'Takes 5+ now, not just 6: Dodge one hit of the next move, block 1.');
});

test('rare gear (already +) shows the + numbers; the Library card row shows the whole + rule', () => {
  const s = D.newRun('RSN-48213');
  assert.equal(D.offerText({ t: 'gear', id: 'quiver', up: true }, s).text, 'any: Keep X+1 for next turn (a 2nd Aim, 6 at most).');
  assert.equal(D.offerText({ t: 'gear', id: 'bomb', up: true }, s).text, '5+: Deal 15 damage.');
  const Lb = require('../games/dice/dice-lib.js');
  const tabs = (Lb.build || (Lb.DiceLib && Lb.DiceLib.build))({ seen: {}, all: true, clsOpen: () => true, wpOpen: () => true });
  const row = [].concat(...[].concat(...tabs.map((t) => t.groups)).map((g) => g.rows)).find((r) => r.key === 'c:magic');
  assert.ok(row.lines.some((l) => l.startsWith('+: Takes any: The die picks the arrow, +1 damage: 1\u20132 Steel Arrow: deal 6')), row.lines.join(' | '));
});

test('the caps the text names: Whetstone 6 at most, Big Quiver+ 6 at most, Split Arrow+ 6 at most, Nock+ up to 5', () => {
  const at = (id, up, v) => { const s = fresh('archer'); s.gear = [{ id: 'short' }, { id, up }]; s.fight.dice = [{ v, on: -1 }]; D.place(s, 0, 1); return s; };
  let s = fresh('warrior'); s.gear = [{ id: 'sword' }, { id: 'stone', up: true }]; s.fight.dice = [{ v: 5, on: -1 }]; D.place(s, 0, 1);
  assert.equal(s.fight.dice[s.fight.dice.length - 1].v, 6); assert.match(D.cardText({ id: 'stone', up: true }), /Add 3 to the die \(6 at most\)/);
  assert.equal(at('quiver', true, 6).fight.aimV2, 6); assert.equal(at('quiver', true, 3).fight.aimV2, 4);
  assert.equal(D.cardText({ id: 'quiver', up: true }), 'Keep X+1 for next turn (a 2nd Aim, 6 at most)');
  s = at('split', true, 6); assert.deepEqual(s.fight.dice.slice(-2).map((d) => d.v), [6, 6]);
  assert.equal(at('nock', true, 6).fight.nock.n, 5); assert.equal(at('nock', true, 2).fight.nock.n, 3);
  assert.equal(D.cardText({ id: 'nock', up: true }), 'Your next bow shot this turn deals the die +1 more, up to 5');
});

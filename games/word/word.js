// Word game logic (no DOM): scoring, codes W-<n>, the daily word, hard mode,
// share text. Runs in the browser and in Node (tests).
(function (root) {
  'use strict';
  var L = root.WordLists || (typeof require === 'function' ? require('./words.js') : null);
  var A = L.answers, G = L.guesses;
  var COUNT = A.length / 5;
  // The daily word walks the first DAILY_N answers. Fixed at the v1.2.0 list
  // size, so appending answers later never changes a past or future daily.
  var DAILY_N = 1972;
  var DAY0 = Date.UTC(2026, 0, 1);
  var TRIES = 6;
  // Retired answers (words.js, from tools/word-lists/deny.txt): kids play this, so they are
  // never a daily or a new game. They stay accepted guesses, and a saved game keeps its word.
  var RETIRED = Object.create(null);
  (L.retired || '').replace(/[a-z]{5}/g, function (w) { RETIRED[w] = true; return w; });
  // Days up to KEEP_DAY (2026-12-30) keep their word, so a streak or a saved daily never changes.
  // From the next day a retired day takes the word half the cycle away (the next one that is not
  // retired), so the same word comes back no sooner than about 2.7 years.
  var KEEP_DAY = 363, HALF = 986;

  function answer(i) { return A.substr(i * 5, 5); }
  function isRetired(i) { return !!RETIRED[answer(i)]; }

  // Accepted guess: an answer, or a word in the sorted guess list.
  var answerSet = null;
  function isValid(w) {
    w = String(w || '').toLowerCase();
    if (!/^[a-z]{5}$/.test(w)) return false;
    if (!answerSet) {
      answerSet = Object.create(null);
      for (var i = 0; i < COUNT; i++) answerSet[answer(i)] = true;
    }
    if (answerSet[w]) return true;
    var lo = 0, hi = G.length / 5 - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, m = G.substr(mid * 5, 5);
      if (m === w) return true;
      if (m < w) lo = mid + 1; else hi = mid - 1;
    }
    return false;
  }

  // 'c' right letter, right place; 'p' in the word, other place; 'a' not
  // (or already used up). Greens are taken first, so a repeated letter is only
  // yellow as many times as the answer has it left.
  function score(guess, ans) {
    var res = ['a', 'a', 'a', 'a', 'a'], left = {};
    for (var i = 0; i < 5; i++) {
      if (guess[i] === ans[i]) res[i] = 'c';
      else left[ans[i]] = (left[ans[i]] || 0) + 1;
    }
    for (var j = 0; j < 5; j++) {
      if (res[j] === 'c') continue;
      if (left[guess[j]] > 0) { res[j] = 'p'; left[guess[j]]--; }
    }
    return res.join('');
  }

  // Hard mode: every hint so far must be used. Returns a message or null.
  var ORD = ['1st', '2nd', '3rd', '4th', '5th'];
  function hardError(guess, rows) {
    for (var r = 0; r < rows.length; r++) {
      var g = rows[r].word, s = rows[r].score, need = {};
      for (var i = 0; i < 5; i++) {
        if (s[i] === 'c' && guess[i] !== g[i]) return ORD[i] + ' letter must be ' + g[i].toUpperCase();
        if (s[i] !== 'a') need[g[i]] = (need[g[i]] || 0) + 1;
      }
      for (var ch in need) {
        var have = 0;
        for (var k = 0; k < 5; k++) if (guess[k] === ch) have++;
        if (have < need[ch]) return 'Guess must contain ' + ch.toUpperCase();
      }
    }
    return null;
  }

  function code(i) { return 'W-' + i; }

  // "W-123", "w123", "W 123", "123" -> { code, index }; past the end: { code, missing: true }.
  function parseCode(s) {
    var m = /^\s*(?:w\s*-?\s*)?(\d{1,6})\s*$/i.exec(String(s || ''));
    if (!m) return null;
    var i = parseInt(m[1], 10);
    if (i >= COUNT) return { code: code(i), index: i, missing: true };
    return isRetired(i) ? { code: code(i), index: i, retired: true } : { code: code(i), index: i };
  }

  // Local calendar date -> day number since 2026-01-01 (same date, same word, anywhere).
  function dayNumber(d) { return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 86400000); }
  function dateKey(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function daily(d) {
    d = d || new Date();
    var n = dayNumber(d), i = ((n % DAILY_N) + DAILY_N) % DAILY_N;
    if (n > KEEP_DAY && isRetired(i)) { i = (i + HALF) % DAILY_N; while (isRetired(i)) i = (i + 1) % DAILY_N; }
    return { index: i, code: code(i), date: dateKey(d) };
  }

  var safe = null;
  function randomIndex(rng) {
    if (!safe) { safe = []; for (var i = 0; i < COUNT; i++) if (!isRetired(i)) safe.push(i); }
    return safe[Math.floor((rng || Math.random)() * safe.length)];
  }

  // Emoji grid + code, no letters. Shape differs too: square, circle, white square.
  var EMO = { c: '\uD83D\uDFE9', p: '\uD83D\uDFE1', a: '\u2B1C' };
  function shareText(st) {
    var n = st.won ? st.rows.length : 'X';
    var head = 'Word ' + (st.daily ? 'daily ' + st.daily + ' \u00b7 ' : '') + st.code + ' ' + n + '/' + TRIES + (st.hard ? '*' : '');
    var grid = st.rows.map(function (r) {
      return r.score.split('').map(function (c) { return EMO[c]; }).join('');
    }).join('\n');
    return head + '\n\n' + grid;
  }

  var Word = {
    COUNT: COUNT, DAILY_N: DAILY_N, TRIES: TRIES, KEEP_DAY: KEEP_DAY,
    answer: answer, isRetired: isRetired, isValid: isValid, score: score, hardError: hardError,
    code: code, parseCode: parseCode, daily: daily, dateKey: dateKey, dayNumber: dayNumber,
    randomIndex: randomIndex, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Word;
  else root.Word = Word;
})(typeof window !== 'undefined' ? window : globalThis);

// Pip Parade e2e helpers (v1.190.0): sideways scroll, text-on-text / cut / off-screen boxes, one box inside another.
// Dev-only, not shipped.
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  // text boxes inside `sel`: none on another (a hit is > 2 px and a quarter of the shorter box), none off screen, none cut
const clash = (page, sel, cut = true) => page.evaluate(([sel, cut]) => {
    const boxes = [], bad = [];
    document.querySelectorAll(sel).forEach((root) => root.querySelectorAll('*').forEach((e) => {
      if (e.closest('[hidden], .sr-only')) return;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (cut && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible') bad.push('cut: ' + e.textContent.trim().slice(0, 24));
      e.childNodes.forEach((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return; const rg = document.createRange(); rg.selectNodeContents(n);
        // a box scrolled out of a scroll area (.kshelf at 320, since v1.251.0's 12 px text) is not on screen: clip it to that area
        let sc = e; while (sc && sc !== root && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const clip = sc && sc !== root ? sc.getBoundingClientRect() : null;
        [...rg.getClientRects()].forEach((r0) => { let r = r0;
          if (clip) { const top = Math.max(r0.top, clip.top), bottom = Math.min(r0.bottom, clip.bottom); if (bottom - top <= 0) return; r = { left: r0.left, right: r0.right, top, bottom, width: r0.width, height: bottom - top }; }
          if (r.width > 0 && r.height > 0) boxes.push({ e, r, t: e.textContent.trim().slice(0, 24) }); }); });
    }));
    boxes.forEach((a, i) => {
      if (a.r.left < -0.5 || a.r.right > innerWidth + 0.5) bad.push('off screen: ' + a.t);
      for (let j = i + 1; j < boxes.length; j++) { const c = boxes[j]; if (a.e === c.e) continue;
        const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
        if (x > 2 && y > Math.max(2, 0.25 * Math.min(a.r.height, c.r.height))) bad.push('"' + a.t + '" on "' + c.t + '"'); }
    });
    return { bad, n: boxes.length };
  }, [sel, cut]);
const inside = (page, a, b) => page.evaluate(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b); if (!x || !y) return false;
    const r = x.getBoundingClientRect(), q = y.getBoundingClientRect(); return r.left >= q.left - 0.5 && r.right <= q.right + 0.5 && r.top >= q.top - 0.5 && r.bottom <= q.bottom + 0.5; }, [a, b]);

module.exports = { overflow, clash, inside };

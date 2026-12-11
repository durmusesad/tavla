/* Tavla motoru: kurallar, hamle üretimi, pozisyon değerlendirme, zar */
(function (root) {
  'use strict';
  var W = 0, B = 1;
  // Tek pul için mesafeye göre vurulma olasılığı (x/36)
  var HP = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1];

  function newGame() {
    var pts = new Array(26).fill(0);
    pts[24] = 2; pts[13] = 5; pts[8] = 3; pts[6] = 5;      // beyaz (+)
    pts[1] = -2; pts[12] = -5; pts[17] = -3; pts[19] = -5; // siyah (-)
    return { pts: pts, bar: [0, 0], off: [0, 0] };
  }
  function clone(s) { return { pts: s.pts.slice(), bar: s.bar.slice(), off: s.off.slice() }; }
  function key(s) { return s.pts.join(',') + '|' + s.bar[0] + ',' + s.bar[1] + '|' + s.off[0] + ',' + s.off[1]; }

  function canBearOff(s, pl) {
    if (s.bar[pl]) return false;
    var p = s.pts, i;
    if (pl === W) { for (i = 7; i <= 24; i++) if (p[i] > 0) return false; }
    else { for (i = 1; i <= 18; i++) if (p[i] < 0) return false; }
    return true;
  }

  // Tek zar için yapılabilecek adımlar. Beyaz: 24→1, bar=25, dışarı=0. Siyah: 1→24, bar=0, dışarı=25.
  function steps(s, pl, d) {
    var p = s.pts, out = [], i, j, to, bo, blocked;
    if (pl === W) {
      if (s.bar[0] > 0) { to = 25 - d; if (p[to] >= -1) out.push({ from: 25, to: to, d: d }); return out; }
      bo = canBearOff(s, W);
      for (i = 1; i <= 24; i++) {
        if (p[i] <= 0) continue;
        to = i - d;
        if (to >= 1) { if (p[to] >= -1) out.push({ from: i, to: to, d: d }); }
        else if (bo) {
          if (to === 0) out.push({ from: i, to: 0, d: d });
          else { blocked = false; for (j = i + 1; j <= 6; j++) if (p[j] > 0) { blocked = true; break; } if (!blocked) out.push({ from: i, to: 0, d: d }); }
        }
      }
    } else {
      if (s.bar[1] > 0) { to = d; if (p[to] <= 1) out.push({ from: 0, to: to, d: d }); return out; }
      bo = canBearOff(s, B);
      for (i = 1; i <= 24; i++) {
        if (p[i] >= 0) continue;
        to = i + d;
        if (to <= 24) { if (p[to] <= 1) out.push({ from: i, to: to, d: d }); }
        else if (bo) {
          if (to === 25) out.push({ from: i, to: 25, d: d });
          else { blocked = false; for (j = 19; j < i; j++) if (p[j] < 0) { blocked = true; break; } if (!blocked) out.push({ from: i, to: 25, d: d }); }
        }
      }
    }
    return out;
  }

  function apply(s, pl, m) {
    var n = clone(s), p = n.pts;
    if (pl === W) {
      if (m.from === 25) n.bar[0]--; else p[m.from]--;
      if (m.to === 0) n.off[0]++;
      else { if (p[m.to] === -1) { p[m.to] = 0; n.bar[1]++; } p[m.to]++; }
    } else {
      if (m.from === 0) n.bar[1]--; else p[m.from]++;
      if (m.to === 25) n.off[1]++;
      else { if (p[m.to] === 1) { p[m.to] = 0; n.bar[0]++; } p[m.to]--; }
    }
    return n;
  }

  function removeDie(dice, d) { var r = dice.slice(); r.splice(r.indexOf(d), 1); return r; }
  function diceFor(a, b) { return a === b ? [a, a, a, a] : [a, b]; }

  // Bir zar için kurallara uygun tüm son pozisyonlar
  function finals(s, pl, dice) {
    var leaves = new Map(), seen = new Set(), max = 0, total = dice.length;
    function rec(st, rem) {
      var k = key(st) + '#' + rem.join('');
      if (seen.has(k)) return;
      seen.add(k);
      var any = false, tried = {};
      if (st.off[pl] < 15) {
        for (var a = 0; a < rem.length; a++) {
          var d = rem[a];
          if (tried[d]) continue; tried[d] = 1;
          var ms = steps(st, pl, d);
          for (var b = 0; b < ms.length; b++) { any = true; rec(apply(st, pl, ms[b]), removeDie(rem, d)); }
        }
      }
      if (!any) {
        var used = total - rem.length, fk = key(st);
        if (used > max) max = used;
        var lf = leaves.get(fk);
        if (!lf) { lf = { state: st, key: fk, used: used, hi: false }; leaves.set(fk, lf); }
        if (used > lf.used) lf.used = used;
        if (used === 1 && rem.length === 1 && dice[0] !== dice[1] && rem[0] === Math.min(dice[0], dice[1])) lf.hi = true;
      }
    }
    rec(s, dice.slice());
    var list = [];
    leaves.forEach(function (l) { if (l.used === max) list.push(l); });
    if (max === 1 && total === 2 && dice[0] !== dice[1]) {
      var his = list.filter(function (l) { return l.hi; });
      if (his.length) list = his;
    }
    // Oyun bitiren yollar her zaman geçerli
    leaves.forEach(function (l) { if (l.state.off[pl] === 15 && list.indexOf(l) < 0) list.push(l); });
    var keys = new Set(list.map(function (l) { return l.key; }));
    return { max: max, list: list, keys: keys, total: total };
  }

  // Sıradaki geçerli tek adımlar (turun başından hesaplanmış info ile)
  function legalSteps(cur, pl, rem, info) {
    var memo = new Map();
    function reach(st, r) {
      var used = info.total - r.length;
      if (st.off[pl] === 15) return info.keys.has(key(st));
      if (used >= info.max) return info.keys.has(key(st));
      var k = key(st) + '#' + r.join('');
      if (memo.has(k)) return memo.get(k);
      var ok = false, tried = {};
      for (var a = 0; a < r.length && !ok; a++) {
        var d = r[a]; if (tried[d]) continue; tried[d] = 1;
        var ms = steps(st, pl, d);
        for (var b = 0; b < ms.length && !ok; b++) if (reach(apply(st, pl, ms[b]), removeDie(r, d))) ok = true;
      }
      memo.set(k, ok);
      return ok;
    }
    var out = [], tried = {};
    if (info.total - rem.length >= info.max) return out;
    for (var a = 0; a < rem.length; a++) {
      var d = rem[a]; if (tried[d]) continue; tried[d] = 1;
      var ms = steps(cur, pl, d);
      for (var b = 0; b < ms.length; b++) if (reach(apply(cur, pl, ms[b]), removeDie(rem, d))) out.push(ms[b]);
    }
    return out;
  }

  function pips(s) {
    var w = s.bar[0] * 25, b = s.bar[1] * 25;
    for (var i = 1; i <= 24; i++) { if (s.pts[i] > 0) w += s.pts[i] * i; else if (s.pts[i] < 0) b += -s.pts[i] * (25 - i); }
    return [w, b];
  }

  // Pozisyon puanı (beyaz açısından)
  function evaluate(s) {
    if (s.off[0] === 15) return 10000 + (s.off[1] === 0 ? 500 : 0);
    if (s.off[1] === 15) return -10000;
    var p = s.pts, i, q, pp = pips(s), sc = pp[1] - pp[0];
    var maxW = s.bar[0] ? 25 : 0, minB = s.bar[1] ? 0 : 25;
    for (i = 24; i >= 1; i--) if (p[i] > 0) { maxW = Math.max(maxW, i); break; }
    for (i = 1; i <= 24; i++) if (p[i] < 0) { minB = Math.min(minB, i); break; }
    if (maxW < minB) return sc * 2 + (s.off[0] - s.off[1]) * 3; // yarış
    var prob, dist;
    for (i = 1; i <= 24; i++) {
      if (p[i] === 1) {
        prob = 0;
        if (s.bar[1]) prob += HP[i] / 36 * 1.2;
        for (q = 1; q < i; q++) if (p[q] < 0) { dist = i - q; if (dist <= 24) prob += HP[dist] / 36; }
        if (prob > 0.95) prob = 0.95;
        sc -= prob * (25 - i + 10);
      } else if (p[i] === -1) {
        prob = 0;
        if (s.bar[0]) prob += HP[25 - i] / 36 * 1.2;
        for (q = i + 1; q <= 24; q++) if (p[q] > 0) { dist = q - i; if (dist <= 24) prob += HP[dist] / 36; }
        if (prob > 0.95) prob = 0.95;
        sc += prob * (i + 10);
      }
    }
    var wHome = 0, bHome = 0;
    for (i = 1; i <= 6; i++) if (p[i] >= 2) wHome++;
    for (i = 19; i <= 24; i++) if (p[i] <= -2) bHome++;
    sc += wHome * 5 - bHome * 5;
    if (p[7] >= 2) sc += 4; if (p[8] >= 2) sc += 1.5;
    if (p[18] <= -2) sc -= 4; if (p[17] <= -2) sc -= 1.5;
    var run = 0, best = 0;
    for (i = 1; i <= 12; i++) { if (p[i] >= 2) { run++; if (run > best) best = run; } else run = 0; }
    if (best >= 3) sc += (best - 2) * 7;
    run = 0; best = 0;
    for (i = 24; i >= 13; i--) { if (p[i] <= -2) { run++; if (run > best) best = run; } else run = 0; }
    if (best >= 3) sc -= (best - 2) * 7;
    sc += s.bar[1] * (5 + wHome * 4) - s.bar[0] * (5 + bHome * 4);
    return sc;
  }

  var ROLLS = [];
  for (var a = 1; a <= 6; a++) for (var b = 1; b <= a; b++) ROLLS.push([a, b]);

  function rateRolls(s, pl) {
    return ROLLS.map(function (r) {
      var info = finals(s, pl, diceFor(r[0], r[1])), v, hit = false;
      if (info.max === 0) v = evaluate(s);
      else {
        v = pl === W ? -Infinity : Infinity;
        for (var i = 0; i < info.list.length; i++) {
          var e = evaluate(info.list[i].state);
          if (pl === W ? e > v : e < v) v = e;
          if (pl === B && info.list[i].state.bar[0] > s.bar[0]) hit = true;
        }
      }
      return { a: r[0], b: r[1], v: v, w: r[0] === r[1] ? 1 : 2, dbl: r[0] === r[1], hit: hit };
    });
  }

  function weighted(c) {
    var t = 0, i; for (i = 0; i < c.length; i++) t += c[i].w;
    var x = Math.random() * t;
    for (i = 0; i < c.length; i++) { x -= c[i].w; if (x <= 0) return c[i]; }
    return c[c.length - 1];
  }
  function show(r) { return Math.random() < 0.5 ? [r.a, r.b] : [r.b, r.a]; }

  // Sıradaki oyuncu için zar
  function nextRoll(s, pl, st) {
    st = st || {};
    var rs = rateRolls(s, pl);
    rs.sort(function (x, y) { return y.v - x.v; }); // beyaz için iyi olandan kötüye
    var adv = evaluate(s), frac;
    if (adv > 90) frac = 0.5; else if (adv > 45) frac = 0.32; else if (adv > 15) frac = 0.2; else frac = 0.12;
    var pool = rs.slice();
    if (pl === B) {
      var safe = pool.filter(function (r) { return !r.hit; });
      if (safe.length) pool = safe;
      var bR = st.bR || 0, bD = st.bD || 0;
      if (bR >= 7 && bD < bR / 6 - 1 && Math.random() < 0.45) {
        var dd = pool.filter(function (r) { return r.dbl; });
        if (dd.length) return show(dd[0]);
      }
    } else {
      var wR = st.wR || 0, wD = st.wD || 0;
      if (wD + 1 > (wR + 1) / 6 + 1) {
        var nd = pool.filter(function (r) { return !r.dbl; });
        if (nd.length) pool = nd;
      }
    }
    var cand = [], cum = 0;
    for (var i = 0; i < pool.length; i++) { cand.push(pool[i]); cum += pool[i].w; if (cum >= frac * 36 && cand.length >= 2) break; }
    var last = pl === W ? st.lastW : st.lastB;
    if (last && cand.length > 1) {
      var f = cand.filter(function (r) { return !((r.a === last[0] && r.b === last[1]) || (r.a === last[1] && r.b === last[0])); });
      if (f.length) cand = f;
    }
    return show(weighted(cand));
  }

  // Açılış: herkes tek zar atar, büyük atan başlar
  function openingRoll() {
    var w, b;
    if (Math.random() < 0.74) { w = 2 + Math.floor(Math.random() * 5); b = 1 + Math.floor(Math.random() * (w - 1)); }
    else { b = 2 + Math.floor(Math.random() * 5); w = 1 + Math.floor(Math.random() * (b - 1)); }
    return { w: w, b: b, starter: w > b ? W : B };
  }
  // İlk hamlede kapı alan zarlar
  function firstRoll() {
    var c = [{ a: 3, b: 1, w: 3 }, { a: 4, b: 2, w: 3 }, { a: 6, b: 1, w: 3 }, { a: 5, b: 3, w: 1.5 }];
    return show(weighted(c));
  }

  var api = { W: W, B: B, newGame: newGame, clone: clone, key: key, steps: steps, apply: apply, removeDie: removeDie,
    diceFor: diceFor, finals: finals, legalSteps: legalSteps, pips: pips, evaluate: evaluate,
    nextRoll: nextRoll, openingRoll: openingRoll, firstRoll: firstRoll, canBearOff: canBearOff };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TavlaEngine = api;
})(this);

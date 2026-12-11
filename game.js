(function () {
  'use strict';
  var E = window.TavlaEngine, W = 0, B = 1;
  var NS = 'http://www.w3.org/2000/svg';
  var SAVE = 'tavla_oyun_v1';
  var NAMES = ['1. OYUNCU', '2. OYUNCU'];
  var svg = document.getElementById('board');
  var gStatic, gDyn, G, legal = [], timer = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, at, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- Geometri ----------
  var FY0 = 45, FY1 = 755, MID = 400, R = 30;
  function ptPos(p) {
    if (p >= 13 && p <= 18) return { x: 60 + (p - 13) * 70, top: true };
    if (p >= 19) return { x: 550 + (p - 19) * 70, top: true };
    if (p >= 7) return { x: 60 + (12 - p) * 70, top: false };
    return { x: 550 + (6 - p) * 70, top: false };
  }
  function stackY(top, k, n) {
    var sp = n <= 5 ? 62 : (310 - 62) / (n - 1);
    return top ? FY0 + 31 + k * sp : FY1 - 31 - k * sp;
  }

  // ---------- Sabit tahta ----------
  function drawStatic() {
    var defs = el('defs', {}, svg);
    defs.innerHTML =
      '<linearGradient id="gFrame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5643a"/><stop offset=".5" stop-color="#8a4c26"/><stop offset="1" stop-color="#6e3818"/></linearGradient>' +
      '<linearGradient id="gField" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c2c13"/><stop offset=".5" stop-color="#6b3517"/><stop offset="1" stop-color="#5a2a12"/></linearGradient>' +
      '<linearGradient id="gBar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e3818"/><stop offset=".48" stop-color="#94552c"/><stop offset=".5" stop-color="#4a220d"/><stop offset=".52" stop-color="#94552c"/><stop offset="1" stop-color="#6e3818"/></linearGradient>' +
      '<linearGradient id="gLT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dca6"/><stop offset="1" stop-color="#d9a35a"/></linearGradient>' +
      '<linearGradient id="gLB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f6dca6"/><stop offset="1" stop-color="#d9a35a"/></linearGradient>' +
      '<linearGradient id="gDT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a4f25"/><stop offset="1" stop-color="#5e2a10"/></linearGradient>' +
      '<linearGradient id="gDB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#9a4f25"/><stop offset="1" stop-color="#5e2a10"/></linearGradient>' +
      '<linearGradient id="gGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c7420"/><stop offset=".3" stop-color="#f3d27a"/><stop offset=".6" stop-color="#d9a83a"/><stop offset="1" stop-color="#8a6418"/></linearGradient>' +
      '<radialGradient id="gCW" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ececec"/><stop offset="1" stop-color="#bdbdbd"/></radialGradient>' +
      '<radialGradient id="gCB" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#4b4b4b"/><stop offset=".6" stop-color="#1c1c1c"/><stop offset="1" stop-color="#050505"/></radialGradient>' +
      '<linearGradient id="gBtn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd677"/><stop offset=".55" stop-color="#f6b640"/><stop offset="1" stop-color="#e39a22"/></linearGradient>' +
      '<linearGradient id="gDieW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3ddd2"/></linearGradient>' +
      '<linearGradient id="gDieB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#111"/></linearGradient>' +
      '<filter id="fGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.35" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.04  0 0 0 0.55 0"/></filter>' +
      '<filter id="fSh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".55"/></filter>' +
      '<filter id="fGlow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="10" flood-color="#ffb52e" flood-opacity=".85"/></filter>' +
      '<clipPath id="cpBoard"><rect x="0" y="0" width="1060" height="800" rx="30"/></clipPath>';

    gStatic = el('g', {}, svg);
    el('rect', { x: 0, y: 0, width: 1060, height: 800, rx: 30, fill: 'url(#gFrame)', stroke: '#4a220d', 'stroke-width': 4 }, gStatic);
    el('rect', { x: 0, y: 0, width: 1060, height: 800, rx: 30, filter: 'url(#fGrain)', opacity: .5, 'clip-path': 'url(#cpBoard)' }, gStatic);
    [25, 515].forEach(function (x0) {
      el('rect', { x: x0 - 4, y: FY0 - 4, width: 428, height: 718, rx: 6, fill: '#3e1b08' }, gStatic);
      el('rect', { x: x0, y: FY0, width: 420, height: 710, fill: 'url(#gField)' }, gStatic);
      el('rect', { x: x0, y: FY0, width: 420, height: 710, filter: 'url(#fGrain)', opacity: .55 }, gStatic);
    });
    // Üçgenler
    for (var p = 1; p <= 24; p++) {
      var ps = ptPos(p), x = ps.x, light, pts;
      var col = p >= 19 ? p - 19 : p >= 13 ? p - 13 : p >= 7 ? 12 - p : 6 - p;
      light = ps.top ? (col % 2 === 0) : (col % 2 === 1);
      if (ps.top) pts = (x - 33) + ',' + FY0 + ' ' + (x + 33) + ',' + FY0 + ' ' + x + ',' + (FY0 + 300);
      else pts = (x - 33) + ',' + FY1 + ' ' + (x + 33) + ',' + FY1 + ' ' + x + ',' + (FY1 - 300);
      el('polygon', { points: pts, fill: light ? (ps.top ? 'url(#gLT)' : 'url(#gLB)') : (ps.top ? 'url(#gDT)' : 'url(#gDB)'), stroke: light ? '#b8823e' : '#3e1a08', 'stroke-width': 1.2 }, gStatic);
      el('polygon', { points: pts, filter: 'url(#fGrain)', opacity: .35 }, gStatic);
      el('text', { x: x, y: ps.top ? 32 : 784, 'text-anchor': 'middle', 'font-size': 22, 'font-family': 'Oswald,Impact,sans-serif', 'font-weight': 600, fill: '#f0c99a', opacity: .85 }, gStatic, String(p));
    }
    // Orta çubuk ve menteşeler
    el('rect', { x: 445, y: 0, width: 70, height: 800, fill: 'url(#gBar)' }, gStatic);
    el('rect', { x: 445, y: 0, width: 70, height: 800, filter: 'url(#fGrain)', opacity: .45 }, gStatic);
    [190, 500].forEach(function (y) {
      el('rect', { x: 456, y: y, width: 48, height: 110, rx: 5, fill: 'url(#gGold)', stroke: '#6b4a10', 'stroke-width': 1.5, filter: 'url(#fSh)' }, gStatic);
      el('rect', { x: 478.5, y: y - 4, width: 3, height: 118, rx: 1.5, fill: '#7a5512' }, gStatic);
      [22, 55, 88].forEach(function (dy) {
        [467, 493].forEach(function (cx) {
          el('circle', { cx: cx, cy: y + dy, r: 5, fill: '#e8c060', stroke: '#6b4a10', 'stroke-width': 1.2 }, gStatic);
          el('line', { x1: cx - 3.5, y1: y + dy + 2, x2: cx + 3.5, y2: y + dy - 2, stroke: '#6b4a10', 'stroke-width': 1.2 }, gStatic);
        });
      });
    });
    // Toplama kutuları
    el('rect', { x: 948, y: FY0, width: 90, height: 340, rx: 14, fill: '#2a1006', stroke: '#1a0802', 'stroke-width': 2 }, gStatic);
    el('rect', { x: 948, y: 415, width: 90, height: 340, rx: 14, fill: '#2a1006', stroke: '#1a0802', 'stroke-width': 2 }, gStatic);

    gDyn = el('g', {}, svg);
  }

  // ---------- Çizim ----------
  function checker(parent, x, y, pl, cls) {
    var g = el('g', { filter: 'url(#fSh)' }, parent);
    el('circle', { cx: x, cy: y, r: R, fill: pl === W ? 'url(#gCW)' : 'url(#gCB)', stroke: pl === W ? '#9a9a9a' : '#000', 'stroke-width': 1.5 }, g);
    el('circle', { cx: x, cy: y, r: R - 9, fill: 'none', stroke: pl === W ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.08)', 'stroke-width': 2 }, g);
    if (cls === 'src') el('circle', { cx: x, cy: y, r: R + 2, fill: 'none', stroke: '#ffd25a', 'stroke-width': 3, opacity: .9 }, parent);
    if (cls === 'sel') {
      el('circle', { cx: x, cy: y, r: R + 3, fill: 'none', stroke: '#ffe28a', 'stroke-width': 5, filter: 'url(#fGlow)' }, parent);
      el('circle', { cx: x, cy: y, r: R - 2, fill: 'rgba(255,200,60,.35)' }, parent);
    }
  }

  var PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function die(parent, x, y, s, v, dark, faded, rot) {
    var g = el('g', { opacity: faded ? .32 : 1, transform: rot ? 'rotate(' + rot + ' ' + x + ' ' + y + ')' : '' , filter: 'url(#fSh)' }, parent);
    el('rect', { x: x - s / 2, y: y - s / 2, width: s, height: s, rx: s * .2, fill: dark ? 'url(#gDieB)' : 'url(#gDieW)', stroke: dark ? '#000' : '#b9ae9c', 'stroke-width': 1.5 }, g);
    PIPS[v].forEach(function (q) { el('circle', { cx: x + q[0] * s * .27, cy: y + q[1] * s * .27, r: s * .09, fill: dark ? '#f3efe6' : '#1a1a1a' }, g); });
  }

  function button(parent, cx, cy, w, h, label, act, fs) {
    var g = el('g', { class: 'glowbtn', 'data-t': 'btn', 'data-a': act }, parent);
    el('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 18, fill: '#ffb52e', opacity: .35, filter: 'url(#fGlow)' }, g);
    el('rect', { class: 'face', x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 18, fill: 'url(#gBtn)', stroke: '#b8741a', 'stroke-width': 3 }, g);
    el('rect', { x: cx - w / 2 + 6, y: cy - h / 2 + 4, width: w - 12, height: h * .38, rx: 14, fill: '#fff', opacity: .18 }, g);
    el('text', { x: cx, y: cy + (fs || 50) * .36, 'text-anchor': 'middle', 'font-size': fs || 50, 'font-family': 'Oswald,Impact,sans-serif', 'font-weight': 700, fill: '#3a1d08', 'letter-spacing': 1 }, g, label);
  }
  function label(parent, x, y, txt, fs, color) {
    el('text', { x: x, y: y, 'text-anchor': 'middle', 'font-size': fs || 26, 'font-family': 'Oswald,Impact,sans-serif', 'font-weight': 600, fill: color || '#f6deb4', opacity: .95, 'letter-spacing': .5 }, parent, txt);
  }

  function render() {
    while (gDyn.firstChild) gDyn.removeChild(gDyn.firstChild);
    var s = G.s, p, n, i, ps, pl;
    legal = (G.phase === 'move') ? E.legalSteps(s, G.turn, G.rem, G.info) : [];
    var srcs = {}, dests = {};
    legal.forEach(function (m) { srcs[m.from] = 1; if (G.sel === m.from) dests[m.to] = 1; });
    var turnBar = G.turn === W ? 25 : 0, turnOff = G.turn === W ? 0 : 25;

    // Hedef vurgusu (üçgen)
    for (p = 1; p <= 24; p++) if (dests[p]) {
      ps = ptPos(p);
      var tp = ps.top ? (ps.x - 33) + ',' + FY0 + ' ' + (ps.x + 33) + ',' + FY0 + ' ' + ps.x + ',' + (FY0 + 300) : (ps.x - 33) + ',' + FY1 + ' ' + (ps.x + 33) + ',' + FY1 + ' ' + ps.x + ',' + (FY1 - 300);
      el('polygon', { points: tp, fill: '#ffd25a', class: 'pulse' }, gDyn);
    }
    if (dests[turnOff]) el('rect', { x: 950, y: G.turn === W ? 417 : FY0 + 2, width: 86, height: 336, rx: 13, fill: 'rgba(255,210,90,.25)', stroke: '#ffd25a', 'stroke-width': 4, class: 'pulse' }, gDyn);

    // Pullar
    for (p = 1; p <= 24; p++) {
      n = Math.abs(s.pts[p]); if (!n) continue;
      pl = s.pts[p] > 0 ? W : B; ps = ptPos(p);
      for (i = 0; i < n; i++) {
        var cls = (i === n - 1 && pl === G.turn) ? (G.sel === p ? 'sel' : (srcs[p] ? 'src' : '')) : '';
        checker(gDyn, ps.x, stackY(ps.top, i, n), pl, cls);
      }
    }
    // Kırık pullar (bar)
    [W, B].forEach(function (q) {
      var c = s.bar[q], sp = c <= 4 ? 62 : 186 / (c - 1), barP = q === W ? 25 : 0;
      for (i = 0; i < c; i++) {
        var y = q === W ? MID - 60 - i * sp : MID + 60 + i * sp;
        var cl = (i === c - 1 && q === G.turn) ? (G.sel === barP ? 'sel' : (srcs[barP] ? 'src' : '')) : '';
        checker(gDyn, 480, y, q, cl);
      }
    });
    // Toplanan pullar
    for (i = 0; i < s.off[W]; i++) slab(gDyn, 993, FY1 - 14 - i * 21.5, W);
    for (i = 0; i < s.off[B]; i++) slab(gDyn, 993, FY0 + 14 + i * 21.5, B);

    // Orta alan
    var RX = 725, LX = 235;
    var nm = G.turn != null ? NAMES[G.turn] : '';
    if (G.phase === 'start') {
      button(gDyn, RX, MID, 270, 100, 'ZAR AT', 'open');
      label(gDyn, LX, MID + 9, 'Kim başlayacak? Zar atın', 26);
    } else if (G.phase === 'opening') {
      die(gDyn, RX - 50, MID - 8, 70, G.opening.w, false, false);
      die(gDyn, RX + 50, MID - 8, 70, G.opening.b, true, false);
      label(gDyn, RX - 50, MID + 56, '1.', 20); label(gDyn, RX + 50, MID + 56, '2.', 20);
      label(gDyn, LX, MID + 10, NAMES[G.opening.starter] + ' BAŞLIYOR', 30, '#ffd25a');
    } else if (G.phase === 'roll') {
      button(gDyn, RX, MID, 270, 100, 'ZAR AT', 'roll');
      label(gDyn, LX, MID + 10, 'Sıra: ' + nm, 28);
    } else if (G.phase === 'rolling' && G.turn == null) {
      die(gDyn, RX - 50, MID - 8, 70, G.anim[0], false, false, G.anim[2]);
      die(gDyn, RX + 50, MID - 8, 70, G.anim[1], true, false, -G.anim[2]);
    } else if (G.phase === 'rolling') {
      die(gDyn, RX - 45, MID, 68, G.anim[0], G.turn === B, false, G.anim[2]);
      die(gDyn, RX + 45, MID, 68, G.anim[1], G.turn === B, false, -G.anim[2]);
      label(gDyn, LX, MID + 10, 'Sıra: ' + nm, 28);
    } else if (G.phase === 'move' || G.phase === 'done' || G.phase === 'nomove') {
      drawDice(RX);
      if (G.phase === 'done') button(gDyn, LX, MID, 220, 84, 'ONAYLA', 'confirm', 42);
      else if (G.phase === 'nomove') label(gDyn, LX, MID + 9, 'Oynanacak hamle yok', 28, '#ffd25a');
      else label(gDyn, LX, MID + 9, nm + ' oynuyor', 26);
    } else if (G.phase === 'over') {
      label(gDyn, RX, MID + 12, NAMES[G.winner] + ' KAZANDI', 36, '#ffd25a');
      button(gDyn, LX, MID, 250, 84, 'YENİ OYUN', 'new', 40);
    }

    // Tıklama alanları
    for (p = 1; p <= 24; p++) {
      ps = ptPos(p);
      el('rect', { x: ps.x - 35, y: ps.top ? FY0 : MID + 5, width: 70, height: 350, fill: 'transparent', class: 'hit', 'data-t': 'pt', 'data-p': p }, gDyn);
    }
    el('rect', { x: 445, y: FY0, width: 70, height: 710, fill: 'transparent', class: 'hit', 'data-t': 'bar' }, gDyn);
    el('rect', { x: 948, y: FY0, width: 90, height: 710, fill: 'transparent', class: 'hit', 'data-t': 'off' }, gDyn);
    // Butonları tıklama alanlarının üstüne taşı
    Array.prototype.slice.call(gDyn.querySelectorAll('[data-t="btn"]')).forEach(function (b) { gDyn.appendChild(b); });

    updateHeader();
  }

  function slab(parent, cx, cy, pl) {
    el('rect', { x: cx - 38, y: cy - 9, width: 76, height: 18, rx: 6, fill: pl === W ? '#efefef' : '#1c1c1c', stroke: pl === W ? '#9a9a9a' : '#000', 'stroke-width': 1.5 }, parent);
    el('rect', { x: cx - 34, y: cy - 7, width: 68, height: 5, rx: 2.5, fill: pl === W ? '#fff' : '#444', opacity: .7 }, parent);
  }

  function drawDice(RX) {
    var r = G.roll, dark = G.turn === B, rem = G.rem.slice();
    if (r[0] === r[1]) {
      var usedN = 4 - rem.length;
      for (var i = 0; i < 4; i++) die(gDyn, RX - 96 + i * 64, MID, 54, r[0], dark, i < usedN);
    } else {
      [r[0], r[1]].forEach(function (v, i) {
        var k = rem.indexOf(v), faded = k < 0;
        if (!faded) rem.splice(k, 1);
        die(gDyn, RX - 45 + i * 90, MID, 68, v, dark, faded);
      });
    }
  }

  function updateHeader() {
    var pp = E.pips(G.s);
    $('pip0').textContent = pp[0]; $('pip1').textContent = pp[1];
    $('sc0').textContent = G.score[0]; $('sc1').textContent = G.score[1];
    [0, 1].forEach(function (q) {
      var e = $('pl' + q);
      e.classList.toggle('active', G.turn === q && G.phase !== 'over');
      e.classList.toggle('idle', G.turn != null && G.turn !== q && G.phase !== 'over');
    });
    $('bUndo').disabled = !((G.phase === 'move' || G.phase === 'done') && G.hist.length);
    $('bSnd').classList.toggle('off', !G.sound);
  }

  // ---------- Ses ----------
  var actx = null;
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } return actx; }
  function click(t0, freq, dur, vol) {
    var c = ac(); if (!c) return;
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    var g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(c.currentTime + t0);
  }
  function snd(type) {
    if (!G.sound) return;
    var c = ac(); if (!c) return; if (c.state === 'suspended') c.resume();
    if (type === 'move') { click(0, 900, .07, 1.4); click(.015, 2200, .04, .5); }
    else if (type === 'hit') { click(0, 700, .09, 1.8); click(.05, 1500, .06, .9); }
    else if (type === 'dice') { for (var i = 0; i < 7; i++) click(i * .06 + Math.random() * .03, 2400 + Math.random() * 1500, .035, .8); }
    else if (type === 'win') {
      [523, 659, 784, 1046].forEach(function (fq, i) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = fq;
        g.gain.setValueAtTime(0, c.currentTime + i * .14); g.gain.linearRampToValueAtTime(.18, c.currentTime + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + i * .14 + .5);
        o.connect(g); g.connect(c.destination); o.start(c.currentTime + i * .14); o.stop(c.currentTime + i * .14 + .55);
      });
    }
  }

  // ---------- Durum ----------
  function fresh(score, sound) {
    return { s: E.newGame(), turn: null, phase: 'start', roll: null, rem: [], start: null, hist: [], sel: null,
      stats: { wR: 0, wD: 0, bR: 0, bD: 0, lastW: null, lastB: null }, score: score || [0, 0],
      sound: sound !== false, opening: null, wFirst: false, winner: null };
  }
  function save() {
    try {
      var o = {}; for (var k in G) if (k !== 'info' && k !== 'anim') o[k] = G[k];
      localStorage.setItem(SAVE, JSON.stringify(o));
    } catch (e) { }
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(SAVE));
      if (!o || !o.s) return null;
      if (o.phase === 'rolling') o.phase = 'roll';
      if (o.phase === 'opening') { o.turn = o.opening.starter; o.phase = 'roll'; }
      if (o.phase === 'move' || o.phase === 'done' || o.phase === 'nomove') o.info = E.finals(o.start, o.turn, E.diceFor(o.roll[0], o.roll[1]));
      if (o.phase === 'nomove') { o.turn ^= 1; o.phase = 'roll'; o.roll = null; }
      return o;
    } catch (e) { return null; }
  }

  // ---------- Akış ----------
  function openingRoll() {
    var o = E.openingRoll();
    G.phase = 'rolling'; G.turn = null; snd('dice');
    animate(function () {
      G.opening = o; G.phase = 'opening'; render();
      timer = setTimeout(function () {
        G.turn = o.starter; G.wFirst = o.starter === W; G.phase = 'roll'; save(); render();
      }, 1800);
    });
  }

  function animate(done) {
    var k = 0;
    clearInterval(timer);
    timer = setInterval(function () {
      G.anim = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), Math.floor(Math.random() * 40 - 20)];
      render();
      if (++k >= 8) { clearInterval(timer); done(); }
    }, 65);
  }

  function rollDice() {
    var pl = G.turn, r;
    if (pl === W && G.wFirst) r = E.firstRoll(); else r = E.nextRoll(G.s, pl, G.stats);
    G.wFirst = false;
    var st = G.stats, dbl = r[0] === r[1];
    if (pl === W) { st.wR++; if (dbl) st.wD++; st.lastW = r; } else { st.bR++; if (dbl) st.bD++; st.lastB = r; }
    G.phase = 'rolling'; G.sel = null; snd('dice');
    animate(function () {
      G.roll = r; G.rem = E.diceFor(r[0], r[1]); G.start = E.clone(G.s); G.hist = [];
      G.info = E.finals(G.s, pl, G.rem);
      if (G.info.max === 0) {
        G.phase = 'nomove'; save(); render();
        timer = setTimeout(endTurn, 1700);
      } else {
        G.phase = 'move'; autoSelect(); save(); render();
      }
    });
  }

  function autoSelect() {
    var l = E.legalSteps(G.s, G.turn, G.rem, G.info), f = {};
    l.forEach(function (m) { f[m.from] = 1; });
    var ks = Object.keys(f);
    G.sel = ks.length === 1 ? +ks[0] : null;
  }

  function endTurn() {
    clearTimeout(timer);
    G.turn ^= 1; G.phase = 'roll'; G.roll = null; G.rem = []; G.sel = null; G.hist = [];
    save(); render();
  }

  function doStep(from, to) {
    var c = legal.filter(function (m) { return m.from === from && m.to === to; });
    if (!c.length) return;
    c.sort(function (a, b) { return a.d - b.d; });
    var m = c[0], before = G.s.bar[G.turn ^ 1];
    G.hist.push({ s: G.s, rem: G.rem.slice() });
    G.s = E.apply(G.s, G.turn, m);
    G.rem = E.removeDie(G.rem, m.d);
    snd(G.s.bar[G.turn ^ 1] > before ? 'hit' : 'move');
    if (G.s.off[G.turn] === 15) return gameOver(G.turn);
    if (G.info.total - G.rem.length >= G.info.max) { G.phase = 'done'; G.sel = null; }
    else autoSelect();
    save(); render();
  }

  function gameOver(w) {
    var loser = w ^ 1, mars = G.s.off[loser] === 0, pts = mars ? 2 : 1;
    G.score[w] += pts; G.winner = w; G.phase = 'over'; G.sel = null;
    save(); render(); snd('win');
    modal(NAMES[w] + ' KAZANDI!', mars ? 'MARS! +2 puan' : '+1 puan', [
      { t: 'YENİ OYUN', f: newGame },
      { t: 'KAPAT', sec: true, f: hideModal }
    ]);
  }

  function newGame() {
    clearTimeout(timer); clearInterval(timer);
    hideModal();
    G = fresh(G.score, G.sound); save(); render();
  }

  function modal(title, text, btns) {
    $('mTitle').textContent = title; $('mText').textContent = text;
    var bx = $('mBtns'); bx.innerHTML = '';
    btns.forEach(function (b) {
      var e = document.createElement('button'); e.textContent = b.t; if (b.sec) e.className = 'sec';
      e.onclick = b.f; bx.appendChild(e);
    });
    $('modal').classList.remove('hidden');
  }
  function hideModal() { $('modal').classList.add('hidden'); }

  // ---------- Girdi ----------
  svg.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-t]'); if (!t) return;
    var type = t.getAttribute('data-t');
    if (type === 'btn') {
      var a = t.getAttribute('data-a');
      if (a === 'open' && G.phase === 'start') openingRoll();
      else if (a === 'roll' && G.phase === 'roll') rollDice();
      else if (a === 'confirm' && G.phase === 'done') endTurn();
      else if (a === 'new') newGame();
      return;
    }
    if (G.phase === 'roll' && type !== 'btn') return;
    if (G.phase !== 'move') return;
    var p;
    if (type === 'pt') p = +t.getAttribute('data-p');
    else if (type === 'bar') p = G.turn === W ? 25 : 0;
    else if (type === 'off') p = G.turn === W ? 0 : 25;
    if (G.sel != null && legal.some(function (m) { return m.from === G.sel && m.to === p; })) return doStep(G.sel, p);
    if (legal.some(function (m) { return m.from === p; })) G.sel = (G.sel === p ? null : p);
    else G.sel = null;
    render();
  });
  // Çift tıklama: tek hedef varsa direkt oyna
  svg.addEventListener('dblclick', function (ev) {
    var t = ev.target.closest('[data-t="pt"],[data-t="bar"]'); if (!t || G.phase !== 'move') return;
    var p = t.getAttribute('data-t') === 'bar' ? (G.turn === W ? 25 : 0) : +t.getAttribute('data-p');
    var ds = legal.filter(function (m) { return m.from === p; });
    if (ds.length) { ds.sort(function (a, b) { return b.d - a.d; }); doStep(p, ds[0].to); }
  });

  $('bUndo').onclick = function () {
    if (!(G.phase === 'move' || G.phase === 'done') || !G.hist.length) return;
    var h = G.hist.pop(); G.s = h.s; G.rem = h.rem; G.phase = 'move'; autoSelect(); save(); render();
  };
  $('bNew').onclick = function () {
    if (G.phase === 'start' || G.phase === 'over') return newGame();
    modal('YENİ OYUN', 'Mevcut oyun bitirilip yeni oyun başlasın mı?', [
      { t: 'EVET', f: newGame }, { t: 'HAYIR', sec: true, f: hideModal }
    ]);
  };
  $('bSnd').onclick = function () { G.sound = !G.sound; save(); updateHeader(); if (G.sound) snd('move'); };
  document.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key === 'Enter') {
      if (!$('modal').classList.contains('hidden')) return;
      e.preventDefault();
      if (G.phase === 'start') openingRoll(); else if (G.phase === 'roll') rollDice(); else if (G.phase === 'done') endTurn();
    }
  });

  drawStatic();
  G = load() || fresh();
  render();
  if (G.phase === 'over') modal(NAMES[G.winner] + ' KAZANDI!', '', [{ t: 'YENİ OYUN', f: newGame }, { t: 'KAPAT', sec: true, f: hideModal }]);
})();

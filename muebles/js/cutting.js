/* Planificación básica de cortes rectangulares (demostración).
   Algoritmos heurísticos:
   - "maxrects": MaxRects con criterio Best Short Side Fit (cortes libres, no necesariamente guillotina).
   - "guillotina": Guillotine Best Area Fit con división por el eje sobrante más corto: cada corte atraviesa
     de lado a lado el rectángulo libre, como en una seccionadora.
   El espesor de corte (sierra) se reserva sumándolo a cada pieza; los márgenes se descuentan del borde.
   Veta: una pieza con veta no se rota (su largo sigue el largo de la lámina). No es una optimización
   matemáticamente óptima ni un plano industrial certificado. */
(function (g) {
  'use strict';

  function fits(r, w, h) { return w <= r.w + 1e-9 && h <= r.h + 1e-9; }
  function overlap(a, b) { return a.x < b.x + b.w - 1e-9 && a.x + a.w > b.x + 1e-9 && a.y < b.y + b.h - 1e-9 && a.y + a.h > b.y + 1e-9; }
  function contains(a, b) { return b.x >= a.x - 1e-9 && b.y >= a.y - 1e-9 && b.x + b.w <= a.x + a.w + 1e-9 && b.y + b.h <= a.y + a.h + 1e-9; }

  function Bin(W, H, algo) { this.W = W; this.H = H; this.algo = algo; this.free = [{ x: 0, y: 0, w: W, h: H }]; this.used = []; }

  // Devuelve la mejor posición para (w, h) con o sin rotación.
  Bin.prototype.find = function (w, h, canRotate) {
    var best = null;
    var self = this;
    [[w, h, false], canRotate && w !== h ? [h, w, true] : null].forEach(function (o) {
      if (!o) return;
      self.free.forEach(function (r, i) {
        if (!fits(r, o[0], o[1])) return;
        var s1, s2;
        if (self.algo === 'guillotina') { s1 = r.w * r.h - o[0] * o[1]; s2 = Math.min(r.w - o[0], r.h - o[1]); }
        else { var lw = r.w - o[0], lh = r.h - o[1]; s1 = Math.min(lw, lh); s2 = Math.max(lw, lh); }
        if (!best || s1 < best.s1 || (s1 === best.s1 && s2 < best.s2)) best = { i: i, x: r.x, y: r.y, w: o[0], h: o[1], rot: o[2], s1: s1, s2: s2 };
      });
    });
    return best;
  };

  Bin.prototype.place = function (p) {
    var rect = { x: p.x, y: p.y, w: p.w, h: p.h };
    if (this.algo === 'guillotina') {
      var r = this.free.splice(p.i, 1)[0];
      var lw = r.w - p.w, lh = r.h - p.h;
      // División por el eje sobrante más corto (Shorter Leftover Axis).
      var horizontal = lw < lh;
      var a, b;
      if (horizontal) { a = { x: r.x + p.w, y: r.y, w: lw, h: p.h }; b = { x: r.x, y: r.y + p.h, w: r.w, h: lh }; }
      else { a = { x: r.x + p.w, y: r.y, w: lw, h: r.h }; b = { x: r.x, y: r.y + p.h, w: p.w, h: lh }; }
      if (a.w > 0 && a.h > 0) this.free.push(a);
      if (b.w > 0 && b.h > 0) this.free.push(b);
    } else {
      var next = [];
      this.free.forEach(function (f) {
        if (!overlap(f, rect)) { next.push(f); return; }
        if (rect.x > f.x) next.push({ x: f.x, y: f.y, w: rect.x - f.x, h: f.h });
        if (rect.x + rect.w < f.x + f.w) next.push({ x: rect.x + rect.w, y: f.y, w: f.x + f.w - rect.x - rect.w, h: f.h });
        if (rect.y > f.y) next.push({ x: f.x, y: f.y, w: f.w, h: rect.y - f.y });
        if (rect.y + rect.h < f.y + f.h) next.push({ x: f.x, y: rect.y + rect.h, w: f.w, h: f.y + f.h - rect.y - rect.h });
      });
      this.free = next.filter(function (a, i) { return !next.some(function (b, j) { return i !== j && contains(b, a) && (!contains(a, b) || j < i); }); });
    }
    this.used.push(rect);
  };

  /* opts = { sheet: { L, W }, kerf, margin, algorithm, minOffcut: { L, W }, pieces: [{ id, name, L, W, qty, grain, rotate, color }] }
     L = largo (eje X de la lámina), W = ancho (eje Y). */
  function optimize(opts) {
    var L = Number(opts.sheet.L), W = Number(opts.sheet.W), k = Math.max(0, Number(opts.kerf) || 0), m = Math.max(0, Number(opts.margin) || 0);
    var algo = opts.algorithm === 'guillotina' ? 'guillotina' : 'maxrects';
    var binW = L - 2 * m + k, binH = W - 2 * m + k;
    var items = [];
    (opts.pieces || []).forEach(function (p) {
      var q = Math.max(0, Math.floor(Number(p.qty) || 0));
      for (var i = 0; i < q; i++) items.push({ ref: p, n: i + 1, L: Number(p.L), W: Number(p.W), canRotate: !!p.rotate && !p.grain });
    });
    items.sort(function (a, b) { return Math.max(b.L, b.W) - Math.max(a.L, a.W) || b.L * b.W - a.L * a.W; });
    var bins = [], unplaced = [];
    items.forEach(function (it) {
      if (!(it.L > 0 && it.W > 0)) { unplaced.push({ piece: it.ref, n: it.n, reason: 'Medidas inválidas' }); return; }
      var w = it.L + k, h = it.W + k, best = null, bi = -1;
      bins.forEach(function (b, i) { var f = b.find(w, h, it.canRotate); if (f && (!best || f.s1 < best.s1)) { best = f; bi = i; } });
      if (!best) {
        var nb = new Bin(binW, binH, algo), f = nb.find(w, h, it.canRotate);
        if (!f) { unplaced.push({ piece: it.ref, n: it.n, reason: it.ref.grain && it.W + 2 * m > W ? 'No entra respetando la veta' : 'Mayor que la lámina útil' }); return; }
        bins.push(nb); best = f; bi = bins.length - 1;
      }
      var b = bins[bi];
      b.place(best);
      (b.items = b.items || []).push({ id: it.ref.id, name: it.ref.name, n: it.n, color: it.ref.color, grain: !!it.ref.grain, x: m + best.x, y: m + best.y, w: best.rot ? it.W : it.L, h: best.rot ? it.L : it.W, rotated: best.rot });
    });

    var minL = (opts.minOffcut && Number(opts.minOffcut.L)) || 300, minW = (opts.minOffcut && Number(opts.minOffcut.W)) || 100;
    var sheetArea = L * W, totPieces = 0, totOff = 0;
    var sheets = bins.map(function (b, i) {
      var area = b.items.reduce(function (s, p) { return s + p.w * p.h; }, 0);
      // Retazos aprovechables: rectángulos libres sin solaparse, descontando el corte de sierra.
      var cands = b.free.map(function (r) { return { x: m + r.x, y: m + r.y, w: r.w - k, h: r.h - k }; })
        .filter(function (r) { var a = Math.max(r.w, r.h), c = Math.min(r.w, r.h); return a >= minL && c >= minW; })
        .sort(function (a, b2) { return b2.w * b2.h - a.w * a.h; });
      var offcuts = [];
      cands.forEach(function (c) { if (!offcuts.some(function (o) { return overlap(o, c); })) offcuts.push(c); });
      var offArea = offcuts.reduce(function (s, o) { return s + o.w * o.h; }, 0);
      totPieces += area; totOff += offArea;
      return { index: i + 1, placements: b.items, offcuts: offcuts, usedArea: area, freeArea: sheetArea - area, offcutArea: offArea, utilization: area / sheetArea };
    });
    var total = sheets.length * sheetArea;
    return {
      algorithm: algo, sheet: { L: L, W: W }, kerf: k, margin: m, sheets: sheets, unplaced: unplaced,
      stats: {
        sheets: sheets.length, pieces: items.length - unplaced.length, totalArea: total, usedArea: totPieces,
        freeArea: total - totPieces, offcutArea: totOff, wasteArea: total - totPieces - totOff,
        utilization: total ? totPieces / total : 0, waste: total ? (total - totPieces - totOff) / total : 0
      }
    };
  }

  // Verifica límites y superposición (incluido el espesor de corte entre piezas).
  function validate(res) {
    var errors = [], L = res.sheet.L, W = res.sheet.W, m = res.margin, k = res.kerf;
    res.sheets.forEach(function (s) {
      s.placements.forEach(function (p, i) {
        if (p.x < m - 1e-6 || p.y < m - 1e-6 || p.x + p.w > L - m + 1e-6 || p.y + p.h > W - m + 1e-6) errors.push('Lámina ' + s.index + ': ' + p.name + ' excede los límites');
        if (p.grain && p.rotated) errors.push('Lámina ' + s.index + ': ' + p.name + ' rotada contra la veta');
        for (var j = i + 1; j < s.placements.length; j++) {
          var q = s.placements[j];
          var h2 = k / 2 - 1e-6;
          if (overlap({ x: p.x - h2, y: p.y - h2, w: p.w + 2 * h2, h: p.h + 2 * h2 }, { x: q.x - h2, y: q.y - h2, w: q.w + 2 * h2, h: q.h + 2 * h2 })) errors.push('Lámina ' + s.index + ': ' + p.name + ' se superpone con ' + q.name);
        }
      });
    });
    return errors;
  }

  // Retazos compatibles con una pieza (material, color, espesor, veta y rotación).
  function matchOffcuts(offcuts, piece) {
    return offcuts.filter(function (o) {
      if (o.status !== 'disponible') return false;
      if (piece.materialId && o.materialId !== piece.materialId) return false;
      if (piece.T && Number(o.T) !== Number(piece.T)) return false;
      var direct = o.L >= piece.L && o.W >= piece.W;
      var rotated = o.W >= piece.L && o.L >= piece.W;
      return direct || (rotated && piece.rotate && !piece.grain);
    }).sort(function (a, b) { return a.L * a.W - b.L * b.W; });
  }

  var api = { optimize: optimize, validate: validate, matchOffcuts: matchOffcuts };
  g.MP = g.MP || {};
  g.MP.cutting = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

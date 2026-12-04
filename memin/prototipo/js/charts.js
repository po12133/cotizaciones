/* MEMIN ONLINE — gráficos SVG livianos (barras, barras horizontales, dona) sin dependencias externas. */
(function (g) {
  'use strict';
  var M = g.MI = g.MI || {};
  var esc = function (s) { return M.esc(s); };
  var PALETTE = ['#3D4498', '#B8478F', '#E9A23B', '#3E9E7A', '#7A7FD1', '#E07A5F', '#8E7CC3', '#5DA9C9', '#C9A227', '#9AA0B5'];

  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))); var n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
  function short(v) { return v >= 1000 ? (Math.round(v / 100) / 10).toString().replace('.', ',') + ' mil' : String(Math.round(v)); }

  // Columnas verticales: data = [{label, value, title}]
  function bars(data, o) {
    o = o || {};
    var W = 640, H = o.height || 220, pl = 44, pb = 28, pt = 12, pr = 8;
    var max = niceMax(Math.max.apply(null, data.map(function (d) { return d.value; }).concat([0])));
    var bw = (W - pl - pr) / Math.max(data.length, 1);
    var grid = '';
    for (var i = 0; i <= 4; i++) {
      var y = pt + (H - pt - pb) * (1 - i / 4);
      grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#ECE8D5"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#5B5F86">' + short(max * i / 4) + '</text>';
    }
    var every = Math.ceil(data.length / 14);
    var cols = data.map(function (d, k) {
      var h = (H - pt - pb) * d.value / max;
      var x = pl + k * bw + bw * 0.18;
      return '<g><title>' + esc(d.title || (d.label + ': ' + d.value)) + '</title><rect x="' + x + '" y="' + (H - pb - h) + '" width="' + (bw * 0.64) + '" height="' + Math.max(h, d.value ? 2 : 0) + '" rx="3" fill="' + (d.color || o.color || PALETTE[0]) + '"/>' +
        (k % every === 0 ? '<text x="' + (x + bw * 0.32) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="11" fill="#5B5F86">' + esc(d.label) + '</text>' : '') + '</g>';
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Gráfico de barras') + '">' + grid + cols + '</svg>';
  }

  // Barras horizontales con etiqueta y valor formateado
  function hbars(data, o) {
    o = o || {};
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    return '<div class="hbars" role="list" aria-label="' + esc(o.label || '') + '">' + data.map(function (d, i) {
      return '<div class="hbar" role="listitem"><span class="hb-l">' + esc(d.label) + '</span><span class="hb-t"><i style="width:' + Math.max(2, d.value / max * 100) + '%;background:' + (d.color || PALETTE[i % PALETTE.length]) + '"></i></span><b class="hb-v">' + esc(o.fmt ? o.fmt(d.value) : d.value) + '</b></div>';
    }).join('') + '</div>';
  }

  // Dona con leyenda
  function donut(data, o) {
    o = o || {};
    var total = data.reduce(function (s, d) { return s + d.value; }, 0) || 1;
    var r = 52, c = 2 * Math.PI * r, off = 0;
    var arcs = data.map(function (d, i) {
      var len = c * d.value / total;
      var s = '<circle r="' + r + '" cx="70" cy="70" fill="none" stroke="' + (d.color || PALETTE[i % PALETTE.length]) + '" stroke-width="22" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"><title>' + esc(d.label + ': ' + d.value) + '</title></circle>';
      off += len; return s;
    }).join('');
    return '<div class="donut"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="' + esc(o.label || 'Gráfico circular') + '">' + arcs +
      '<text x="70" y="68" text-anchor="middle" font-size="20" font-weight="700" fill="#1F2350">' + esc(o.center != null ? o.center : total) + '</text><text x="70" y="86" text-anchor="middle" font-size="10" fill="#5B5F86">' + esc(o.centerLabel || 'total') + '</text></svg>' +
      '<ul class="legend">' + data.map(function (d, i) { return '<li><i style="background:' + (d.color || PALETTE[i % PALETTE.length]) + '"></i>' + esc(d.label) + '<b>' + esc(o.fmt ? o.fmt(d.value) : d.value) + ' · ' + Math.round(d.value / total * 100) + '%</b></li>'; }).join('') + '</ul></div>';
  }

  M.charts = { bars: bars, hbars: hbars, donut: donut, PALETTE: PALETTE };
})(window);

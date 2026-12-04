/* MEMIN ONLINE — utilidades comunes de la tienda pública (tarjetas de sucursal, horarios, PWA). */
(function (g) {
  'use strict';
  var M = g.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  var DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  var shop = M.shop = {};

  shop.hoursTable = function (b) {
    var today = new Date().getDay();
    return '<table class="hours">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var h = b.hours[d];
      return '<tr' + (d === today ? ' class="today"' : '') + '><td>' + DAYS[d] + '</td><td style="text-align:right">' + (h ? h[0] + ' – ' + h[1] : 'Cerrado') + '</td></tr>';
    }).join('') + '</table>';
  };

  shop.branchCard = function (b, opts) {
    opts = opts || {};
    var st = S.branchStatus(b);
    var current = S.prefs().branchId === b.id;
    return '<article class="bcard' + (current ? ' current' : '') + '" id="suc-' + b.id + '">' +
      '<div class="row" style="justify-content:space-between;align-items:flex-start"><h3>' + esc(b.name) + '</h3><span class="badge ' + (st.open ? 'ok' : 'danger') + '">' + esc(st.label) + '</span></div>' +
      '<p class="small muted" style="margin:0">' + icon('map-pin', { size: 14, cls: 'inl' }) + ' ' + esc(b.address) + '</p>' +
      '<dl><dt>Modalidades</dt><dd>' + [b.modes.pickup ? 'Recojo en tienda' : '', b.modes.delivery ? 'Delivery' : ''].filter(Boolean).join(' · ') + '</dd>' +
      '<dt>Tiempo estimado</dt><dd>Recojo ' + b.prepMin + ' min' + (b.modes.delivery ? ' · Delivery ' + b.deliveryMin + ' min' : '') + '</dd>' +
      '<dt>Pedido mínimo</dt><dd>' + money(b.minOrder) + '</dd>' +
      (b.modes.delivery ? '<dt>Tarifa delivery</dt><dd>' + money(b.deliveryFee) + '</dd>' : '') +
      '<dt>Teléfono</dt><dd>' + esc(b.phone) + '</dd></dl>' +
      (opts.hours ? shop.hoursTable(b) : '') +
      '<div class="row wrap" style="margin-top:auto">' +
      (current ? '<span class="badge solid">' + icon('check', { size: 12 }) + 'Sucursal elegida</span>' : '<button class="btn sm" data-pick="' + b.id + '">Elegir esta sucursal</button>') +
      '<a class="btn sm ghost" href="' + esc(b.mapUrl) + '" target="_blank" rel="noopener">' + icon('navigation', { size: 16 }) + 'Cómo llegar</a></div></article>';
  };

  // Bloque reutilizable con sucursal + modalidad + totales (también lo usa checkout)
  M.shop.summaryHtml = function (t, opts) {
    opts = opts || {};
    var b = t.branch, prefs = S.prefs();
    var st = b ? S.branchStatus(b) : null;
    return '<h2>Resumen</h2>' +
      (opts.compact ? '' : '<div class="field"><span>Sucursal</span><button type="button" class="branch-chip" data-branch-picker style="margin:0;max-width:none;width:100%">' + icon('map-pin', { size: 16 }) + '<span class="bc-text"><b>' + esc(b ? b.name : 'Elegir') + '</b><small class="' + (st && st.open ? 'open' : 'closed') + '"><i class="dot"></i>' + esc(st ? st.label : '') + '</small></span>' + icon('chevron-down', { size: 16 }) + '</button></div>' +
        '<div class="field"><span>Modalidad de entrega</span><div class="seg" role="group" aria-label="Modalidad de entrega">' +
        '<button type="button" data-mode="pickup" aria-pressed="' + (t.mode === 'pickup') + '"' + (b && !b.modes.pickup ? ' disabled' : '') + '>' + icon('store', { size: 16 }) + 'Recojo</button>' +
        '<button type="button" data-mode="delivery" aria-pressed="' + (t.mode === 'delivery') + '"' + (b && !b.modes.delivery ? ' disabled' : '') + '>' + icon('bike', { size: 16 }) + 'Delivery</button></div>' +
        (b && !b.modes.delivery ? '<span class="hint">Esta sucursal no tiene delivery.</span>' : '') + '</div>' +
        '<div class="field"><span>Cupón de descuento</span><div class="coupon"><input class="input" id="coupon" value="' + esc(prefs.coupon) + '" placeholder="Ej.: BIENVENIDO10" autocomplete="off" aria-describedby="coupon-msg"><button type="button" class="btn secondary" data-apply>' + (t.coupon.ok ? 'Cambiar' : 'Aplicar') + '</button></div>' +
        '<span id="coupon-msg" class="' + (t.coupon.ok ? 'hint' : 'err') + '">' + (t.coupon.ok ? icon('circle-check', { size: 14, cls: 'inl' }) + ' ' + esc(t.coupon.msg) + ' <button type="button" class="btn xs ghost" data-rmcoupon>Quitar</button>' : esc(t.coupon.msg || '')) + '</span></div>') +
      '<div class="sum-row"><span>Subtotal (' + t.count + ' producto' + (t.count === 1 ? '' : 's') + ')</span><span class="num">' + money(t.subtotal) + '</span></div>' +
      t.promoLines.map(function (pl) { return '<div class="sum-row disc"><span>' + esc(pl.label) + '</span><span class="num">-' + money(pl.amount) + '</span></div>'; }).join('') +
      (t.couponDiscount ? '<div class="sum-row disc"><span>Cupón ' + esc(t.coupon.coupon.code) + '</span><span class="num">-' + money(t.couponDiscount) + '</span></div>' : '') +
      (t.mode === 'delivery' ? '<div class="sum-row"><span>Delivery</span><span class="num">' + money(t.deliveryFee) + '</span></div>' : '<div class="sum-row"><span>Recojo en tienda</span><span>Gratis</span></div>') +
      '<div class="sum-row total"><span>Total</span><span class="num" data-total>' + money(t.total) + '</span></div>' +
      (b ? '<p class="small muted" style="margin:6px 0 0">' + icon('timer', { size: 14, cls: 'inl' }) + ' Tiempo estimado: ' + t.eta + ' min · Pedido mínimo ' + money(b.minOrder) + '</p>' : '');
  };
  M.shop.bindSummary = function (rerender) {
    document.addEventListener('click', function (e) {
      var m = e.target.closest('[data-mode]');
      if (m && !m.disabled) { S.setPrefs({ mode: m.dataset.mode }); rerender(); }
      if (e.target.closest('[data-apply]')) { var v = ui.$('#coupon').value.trim().toUpperCase(); S.setPrefs({ coupon: v }); rerender(); var t = S.cartTotals(S.cart()); if (v) ui.toast(t.coupon.ok ? 'Cupón aplicado' : t.coupon.msg, t.coupon.ok ? 'ok' : 'warn'); }
      if (e.target.closest('[data-rmcoupon]')) { S.setPrefs({ coupon: '' }); rerender(); }
    });
    document.addEventListener('keydown', function (e) { if (e.target.id === 'coupon' && e.key === 'Enter') { e.preventDefault(); ui.$('[data-apply]').click(); } });
  };

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]');
    if (b) { M.ui.selectBranch(b.dataset.pick); }
  });

  // PWA básica: instalable y con respaldo sin conexión para las páginas ya visitadas
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !navigator.webdriver) {
    g.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* opcional */ }); });
  }
})(window);

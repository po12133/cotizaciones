/* MEMIN ONLINE — simulación del pago QR (PagosYA Embedded). QR ficticio, no pagable. Ninguna solicitud real. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('carrito.html');
  var id = ui.param('pedido');
  var tick = null, redirecting = false;

  // Patrón visual con aspecto de QR (NO es un QR válido: no se puede escanear ni pagar)
  function fakeQr(seed) {
    var n = 29, cell = 10, h = 0, out = '';
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    var rnd = function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    var finder = function (x, y) { return '<rect x="' + x * cell + '" y="' + y * cell + '" width="70" height="70" fill="#1F2350"/><rect x="' + (x * cell + 10) + '" y="' + (y * cell + 10) + '" width="50" height="50" fill="#fff"/><rect x="' + (x * cell + 20) + '" y="' + (y * cell + 20) + '" width="30" height="30" fill="#1F2350"/>'; };
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      var center = x > 11 && x < 17 && y > 11 && y < 17;
      if (!inFinder && !center && rnd() < 0.48) out += '<rect x="' + x * cell + '" y="' + y * cell + '" width="' + cell + '" height="' + cell + '"/>';
    }
    return '<svg viewBox="0 0 290 290" role="img" aria-label="Código QR de demostración, no pagable"><rect width="290" height="290" fill="#fff"/><g fill="#1F2350">' + out + '</g>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) +
      '<rect x="117" y="117" width="56" height="56" rx="12" fill="#3D4498"/><text x="145" y="151" text-anchor="middle" font-family="Fredoka,Arial" font-weight="700" font-size="20" fill="#F5F1DB">M</text></svg>';
  }

  function render() {
    var o = S.order(id);
    if (!o) { ui.$('#pay').innerHTML = ui.empty('qr-code', 'Pedido no encontrado', 'Revisa el enlace o vuelve a la tienda.', '<a class="btn" href="index.html">Ir al inicio</a>'); M.paintIcons(); return; }
    var p = o.payment, b = S.branch(o.branchId);
    var confirmed = p.status === 'confirmed';
    var expired = p.status === 'expired';
    var stateTxt = { pending: 'Esperando pago', processing: 'Pago en proceso de confirmación', confirmed: 'Pago confirmado', rejected: 'Pago rechazado', expired: 'QR expirado' }[p.status];
    ui.$('#pay').innerHTML = '<div class="pay">' +
      '<section class="qr-card" aria-labelledby="qr-title">' +
      '<h2 id="qr-title" class="sr-only">Código QR</h2>' +
      '<div class="row" style="justify-content:space-between"><span class="small muted">Pedido <b>#' + esc(o.id) + '</b></span>' + ui.payBadge(p.status) + '</div>' +
      '<div class="qr-amount num" style="margin-top:10px">' + money(o.total) + '</div><p class="small muted" style="margin:0">Monto exacto del pedido</p>' +
      '<div class="qr-box' + (expired ? ' expired' : '') + (confirmed ? ' paid' : '') + '">' + fakeQr(p.txId) +
      '<div class="stamp"><span>' + (confirmed ? 'PAGADO' : expired ? 'QR EXPIRADO' : 'DEMOSTRACIÓN · NO PAGABLE') + '</span></div></div>' +
      (confirmed ? '' : '<div class="timer" id="timer" aria-live="off">' + icon('timer', { size: 16 }) + '<span>--:--</span></div>') +
      '<p id="state" class="small" style="margin:10px 0 0;font-weight:800" role="status">' + esc(stateTxt) + '</p>' +
      '<dl class="pay-meta"><dt>Transacción</dt><dd>' + esc(p.txId) + '</dd><dt>Pedido</dt><dd>#' + esc(o.id) + '</dd><dt>Comercio</dt><dd>MEMIN · ' + esc(b ? b.name : '') + '</dd><dt>Método</dt><dd>QR interbancario vía PagosYA (simulado)</dd></dl>' +
      (confirmed ? '<a class="btn block" href="confirmacion.html?pedido=' + o.id + '&t=' + o.track + '">Ver confirmación' + icon('arrow-right') + '</a>' :
        '<button class="btn secondary block" data-regen>' + icon('refresh-cw') + 'Generar un QR nuevo</button>') +
      '</section>' +
      '<div class="stack">' +
      '<section class="form-card"><h2>' + icon('smartphone') + '¿Cómo pago?</h2><ol class="howto">' +
      '<li>Abre la app de tu banco y elige pagar con QR.</li><li>Escanea el código o descárgalo y súbelo desde tu galería.</li><li>Confirma el pago por el monto exacto: <b>' + money(o.total) + '</b>.</li><li>No cierres esta página: el pago se confirma solo, en segundos.</li></ol>' +
      '<p class="tiny muted" style="margin:10px 0 0">En la versión definitiva, el QR lo genera la API de PagosYA por el monto exacto y la confirmación llega por webhook firmado. Según PagosYA, valida QR de bancos a través de Red Enlace; la lista final de bancos se confirmará al activar la cuenta.</p></section>' +
      '<section class="demo-ctrl" aria-labelledby="demo-title"><h3 id="demo-title">' + icon('mouse-pointer-click') + 'Controles de demostración</h3>' +
      '<p class="small" style="margin-bottom:10px">Simulan la respuesta de la pasarela. No se realiza ningún cobro.</p>' +
      '<div class="grid2"><button class="btn ok sm" data-sim="success">' + icon('circle-check', { size: 16 }) + 'Pago exitoso</button><button class="btn sm secondary" data-sim="pending">' + icon('clock', { size: 16 }) + 'Pago pendiente</button>' +
      '<button class="btn sm danger" data-sim="rejected">' + icon('circle-x', { size: 16 }) + 'Pago rechazado</button><button class="btn sm secondary" data-sim="expired">' + icon('timer', { size: 16 }) + 'Pago expirado</button></div>' +
      '<p class="tiny muted" style="margin:10px 0 0">Si repites "Pago exitoso", el sistema detecta la transacción ya procesada y no duplica el pedido ni las notificaciones (idempotencia).</p></section>' +
      '<section class="form-card"><h2>' + icon('receipt') + 'Tu pedido</h2><div class="mini-lines">' + o.items.map(function (l) { return '<div><span>' + l.qty + ' × ' + esc(l.name) + '<small>' + esc(l.labels.map(function (x) { return x.label; }).join(' · ')) + '</small></span><b class="num">' + money(l.total) + '</b></div>'; }).join('') +
      (o.promoDiscount ? '<div><span>Promociones</span><b class="num">-' + money(o.promoDiscount) + '</b></div>' : '') + (o.couponDiscount ? '<div><span>Cupón ' + esc(o.couponCode) + '</span><b class="num">-' + money(o.couponDiscount) + '</b></div>' : '') +
      (o.mode === 'delivery' ? '<div><span>Delivery</span><b class="num">' + money(o.deliveryFee) + '</b></div>' : '') + '<div><span><b>Total</b></span><b class="num">' + money(o.total) + '</b></div></div></section>' +
      '</div></div>';
    M.paintIcons();
    startTimer();
  }

  function startTimer() {
    clearInterval(tick);
    var o = S.order(id);
    var el = ui.$('#timer');
    if (!o || !el) return;
    var upd = function () {
      var o2 = S.order(id);
      if (!o2) return;
      var p = o2.payment;
      var left = Math.max(0, Math.floor((new Date(p.expiresAt) - Date.now()) / 1000));
      if (p.status === 'expired') left = 0;
      el.querySelector('span').textContent = S.util.pad(Math.floor(left / 60)) + ':' + S.util.pad(left % 60);
      el.classList.toggle('low', left < 60);
      if (left === 0) {
        clearInterval(tick);
        if (p.status === 'pending' || p.status === 'processing') { S.simulatePayment(id, 'expired'); render(); }
      }
    };
    upd();
    tick = setInterval(upd, 1000);
  }

  function goConfirm(o) {
    if (redirecting) return;
    redirecting = true;
    ui.toast('¡Pago confirmado! Preparando tu pedido…');
    setTimeout(function () { location.href = 'confirmacion.html?pedido=' + o.id + '&t=' + o.track; }, 1100);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sim]');
    if (b) {
      var r = S.simulatePayment(id, b.dataset.sim);
      if (r.duplicate) { ui.toast(r.msg || 'Pago ya procesado: no se duplicó nada', 'info'); return; }
      if (!r.ok) { ui.toast(r.msg || 'No se pudo simular', 'warn'); render(); return; }
      render();
      if (b.dataset.sim === 'success') goConfirm(r.order);
      else ui.toast({ pending: 'El banco está procesando el pago…', rejected: 'El banco rechazó el pago. Puedes intentarlo con un QR nuevo.', expired: 'El QR expiró. Genera uno nuevo.' }[b.dataset.sim], b.dataset.sim === 'pending' ? 'info' : 'warn');
    }
    if (e.target.closest('[data-regen]')) {
      var rr = S.regenerateQr(id);
      if (rr.ok) { ui.toast('Nuevo QR generado. Tienes ' + S.db.settings.pagosya.expirationMin + ' minutos para pagar.'); render(); }
    }
  });

  render();
  S.onChange(function (m) {
    if (m.type !== 'db' || m.orderId !== id || m.local) return;
    var o = S.order(id);
    render();
    if (o && o.payment.status === 'confirmed') goConfirm(o);
  });
})();

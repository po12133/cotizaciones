/* MEMIN ONLINE — checkout sin registro: datos del cliente, entrega, consentimientos y resumen. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('carrito.html');
  var DRAFT = 'memin:checkout-draft';
  var draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(DRAFT) || localStorage.getItem('memin:customer') || '{}'); } catch (e) { draft = {}; }

  function field(name, label, attrs, hint) {
    return '<label class="field"><span>' + label + '</span><input class="input" name="' + name + '" value="' + esc(draft[name] || '') + '" ' + attrs + '>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '<span class="err" data-err="' + name + '"></span></label>';
  }

  function render() {
    var cart = S.cart();
    if (!cart.length) {
      ui.$('#co').innerHTML = ui.empty('shopping-bag', 'No hay productos para pagar', 'Agrega productos al carrito para continuar.', '<a class="btn" href="menu.html">Ver menú</a>');
      M.paintIcons(); return;
    }
    var t = S.cartTotals(cart);
    var delivery = t.mode === 'delivery';
    var waMod = S.db.settings.modules.waClients;
    ui.$('#co').innerHTML = '<form id="form" class="cart-layout" novalidate><div>' +
      '<section class="form-card"><h2>' + icon('user') + 'Tus datos</h2><p class="small muted">No necesitas crear una cuenta.</p>' +
      field('name', 'Nombre completo *', 'autocomplete="name" required maxlength="60"') +
      '<div class="two">' + field('phone', 'Número de WhatsApp *', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="7XXXXXXX" required', 'Lo usamos para coordinar la entrega.') +
      field('email', 'Correo electrónico (opcional)', 'type="email" inputmode="email" autocomplete="email" placeholder="tucorreo@ejemplo.com"', 'Te enviaremos la confirmación y cada cambio de estado.') + '</div></section>' +
      '<section class="form-card"><h2>' + icon(delivery ? 'bike' : 'store') + 'Entrega</h2>' +
      '<p class="small" style="margin-bottom:12px">Sucursal: <b>' + esc(t.branch ? t.branch.name : '') + '</b> · ' + (delivery ? 'Delivery' : 'Recojo en tienda') + ' · <a href="carrito.html">Cambiar</a></p>' +
      (delivery ? field('address', 'Dirección de entrega *', 'autocomplete="street-address" required maxlength="120" placeholder="Calle, número, zona"') + field('reference', 'Referencia de ubicación', 'maxlength="100" placeholder="Ej.: portón negro, frente a la plaza"') : '<div class="notice">' + icon('map-pin') + '<p>Recoges en <b>' + esc(t.branch.address) + '</b>. Te avisaremos cuando esté listo.</p></div>') +
      '<label class="field" style="margin-top:12px"><span>Observaciones del pedido</span><textarea class="textarea" name="notes" maxlength="200" placeholder="Algo que debamos saber">' + esc(draft.notes || '') + '</textarea></label></section>' +
      '<section class="form-card"><h2>' + icon('shield-check') + 'Consentimientos</h2>' +
      '<label class="check"><input type="checkbox" name="terms" required' + (draft.terms ? ' checked' : '') + '><span>Acepto los <a href="legal.html#terminos" target="_blank">Términos y condiciones</a>, la <a href="legal.html#compras" target="_blank">Política de compra</a> y la <a href="legal.html#privacidad" target="_blank">Política de privacidad</a>. *</span></label><span class="err" data-err="terms"></span>' +
      (waMod ? '<label class="check" style="margin-top:10px"><input type="checkbox" name="waConsent"' + (draft.waConsent ? ' checked' : '') + '><span>Quiero recibir avisos del estado de mi pedido por WhatsApp (mensajes transaccionales, no publicitarios).</span></label>' : '') +
      '<p class="tiny muted" style="margin:10px 0 0">Si indicas tu correo, solo lo usaremos para notificaciones de este pedido.</p></section>' +
      '</div><aside class="summary">' + M.shop.summaryHtml(t, { compact: true }) +
      '<div class="mini-lines" style="margin:12px 0">' + t.okLines.map(function (l) { return '<div><span>' + l.qty + ' × ' + esc(l.product.name) + '<small>' + esc(l.labels.map(function (x) { return x.label; }).join(' · ')) + '</small></span><b class="num">' + money(l.total) + '</b></div>'; }).join('') + '</div>' +
      t.warnings.map(function (w) { return '<div class="notice warn" style="margin-top:8px">' + icon('triangle-alert') + '<p>' + esc(w) + '</p></div>'; }).join('') +
      t.blockers.map(function (b) { return '<div class="notice danger" style="margin-top:8px">' + icon('circle-x') + '<p>' + esc(b) + '</p></div>'; }).join('') +
      '<button class="btn block" style="margin-top:14px" type="submit" id="pay"' + (t.blockers.length ? ' disabled' : '') + '>' + icon('qr-code') + 'Pagar ' + money(t.total) + ' con QR</button>' +
      '<p class="tiny muted center" style="margin:8px 0 0">Generaremos un QR por el monto exacto de tu pedido.</p></aside></form>';
    M.paintIcons();
  }

  function validate(f) {
    var err = {};
    var name = f.name.value.trim();
    var phone = f.phone.value.replace(/[\s-]/g, '');
    if (name.length < 3) err.name = 'Escribe tu nombre completo.';
    if (!/^(\+?591)?[67]\d{7}$/.test(phone)) err.phone = 'Ingresa un número de WhatsApp boliviano de 8 dígitos (empieza con 6 o 7).';
    if (f.email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) err.email = 'El correo no parece válido.';
    if (f.address && f.address.value.trim().length < 6) err.address = 'Indica la dirección de entrega.';
    if (!f.terms.checked) err.terms = 'Debes aceptar los términos para continuar.';
    ui.$$('[data-err]').forEach(function (el) { el.textContent = err[el.dataset.err] || ''; });
    ui.$$('.input', f).forEach(function (el) { el.classList.toggle('invalid', !!err[el.name]); el.setAttribute('aria-invalid', !!err[el.name]); });
    return err;
  }

  document.addEventListener('input', function (e) {
    var f = e.target.form; if (!f || f.id !== 'form') return;
    ['name', 'phone', 'email', 'address', 'reference', 'notes'].forEach(function (k) { if (f[k]) draft[k] = f[k].value; });
    draft.terms = f.terms.checked; if (f.waConsent) draft.waConsent = f.waConsent.checked;
    sessionStorage.setItem(DRAFT, JSON.stringify(draft));
  });
  document.addEventListener('change', function (e) { if (e.target.type === 'checkbox') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'form') return;
    e.preventDefault();
    var f = e.target;
    var err = validate(f);
    var keys = Object.keys(err);
    if (keys.length) { var el = f[keys[0]]; if (el && el.focus) el.focus(); ui.toast('Revisa los datos marcados', 'warn'); return; }
    var btn = ui.$('#pay');
    btn.classList.add('is-loading'); btn.innerHTML = icon('loader-circle') + 'Generando QR…';
    var prefs = S.prefs();
    setTimeout(function () {
      var r = S.createOrder({
        name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), branchId: prefs.branchId, mode: prefs.mode,
        address: f.address ? f.address.value.trim() : '', reference: f.reference ? f.reference.value.trim() : '', notes: f.notes.value.trim(),
        waConsent: f.waConsent ? f.waConsent.checked : false
      });
      if (!r.ok) { ui.toast(r.errors[0], 'error'); render(); return; }
      localStorage.setItem('memin:customer', JSON.stringify({ name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim() }));
      sessionStorage.removeItem(DRAFT);
      S.clearCart();
      location.href = 'pago.html?pedido=' + encodeURIComponent(r.order.id);
    }, 600);
  });

  render();
  S.onChange(function (m) { if (m.type === 'db' && !document.activeElement.closest('#form')) render(); });
})();

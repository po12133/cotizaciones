/* MEMIN ONLINE — componentes de interfaz compartidos (toasts, modales, estructura de la tienda, tarjetas). */
(function (g) {
  'use strict';
  var M = g.MI = g.MI || {};
  var S = M.store;
  var esc = M.esc, money = M.money, icon = M.icon;
  var ui = M.ui = {};

  ui.$ = function (sel, root) { return (root || document).querySelector(sel); };
  ui.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  ui.param = function (k) { return new URLSearchParams(location.search).get(k); };

  /* Toasts */
  ui.toast = function (msg, type) {
    var box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok');
    t.innerHTML = icon(type === 'error' ? 'circle-x' : type === 'warn' ? 'triangle-alert' : type === 'info' ? 'info' : 'circle-check', { size: 18 }) + '<span>' + esc(msg) + '</span>';
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, type === 'error' ? 5200 : 3200);
  };

  /* Modales */
  ui.modal = function (opts) {
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '') + '">' +
      '<div class="modal-head"><h3>' + esc(opts.title || '') + '</h3><button class="btn ghost sm icon" data-close aria-label="Cerrar">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' + (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') + '</div>';
    var last = document.activeElement;
    function close() { wrap.remove(); document.removeEventListener('keydown', onKey); if (last && last.focus) last.focus(); if (opts.onClose) opts.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    wrap.addEventListener('click', function (e) { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    var f = wrap.querySelector('input,select,textarea,button:not([data-close])');
    if (f) setTimeout(function () { f.focus(); }, 50);
    if (opts.onOpen) opts.onOpen(wrap.querySelector('.modal'), close);
    return { el: wrap.querySelector('.modal'), close: close };
  };
  ui.confirm = function (title, text, okLabel, danger) {
    return new Promise(function (res) {
      var done = false;
      var m = ui.modal({
        title: title, body: '<p>' + esc(text) + '</p>',
        foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn ' + (danger ? 'danger' : '') + '" data-ok>' + esc(okLabel || 'Confirmar') + '</button>',
        onClose: function () { if (!done) res(false); }
      });
      m.el.querySelector('[data-ok]').addEventListener('click', function () { done = true; m.close(); res(true); });
    });
  };

  ui.reveal = function (root) {
    var els = ui.$$('.reveal:not(.in)', root);
    if (!('IntersectionObserver' in g)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) { entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  };

  ui.share = function (title, url) {
    url = new URL(url, location.href).href;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () { /* cancelado */ }); return; }
    ui.copy(url, 'Enlace copiado');
  };
  ui.copy = function (text, msg) {
    var ok = function () { ui.toast(msg || 'Copiado'); };
    if (navigator.clipboard && g.isSecureContext) navigator.clipboard.writeText(text).then(ok, function () { fallback(); });
    else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { ui.toast('No se pudo copiar', 'error'); } t.remove(); }
  };

  ui.statusBadge = function (st, order) {
    var m = S.STATUS[st] || { tone: 'muted', icon: 'circle' };
    return '<span class="badge ' + m.tone + '">' + icon(m.icon, { size: 13 }) + esc(S.statusLabel(st, order)) + '</span>';
  };
  ui.payBadge = function (st) { var m = S.PAY[st] || { label: st, tone: 'muted' }; return '<span class="badge ' + m.tone + '">' + esc(m.label) + '</span>'; };

  ui.resetDemo = function () {
    ui.confirm('Restablecer la demostración', 'Se borrarán los pedidos de prueba, el carrito y los cambios, y se cargarán de nuevo los datos de demostración.', 'Restablecer').then(function (ok) {
      if (!ok) return;
      S.reset();
      ui.toast('Datos de demostración restablecidos');
      setTimeout(function () { location.reload(); }, 500);
    });
  };

  /* ---------- Tienda: estructura común ---------- */
  var NAV = [
    ['index.html', 'Inicio', 'house'], ['menu.html', 'Menú', 'cup-soda'], ['promociones.html', 'Promos', 'badge-percent'],
    ['seguimiento.html', 'Mis pedidos', 'receipt'], ['carrito.html', 'Carrito', 'shopping-bag']
  ];
  ui.storeShell = function (active) {
    S.captureUtm();
    var head = document.getElementById('site-head');
    if (head) {
      head.outerHTML = '<div class="demo-bar">' + icon('info', { size: 14 }) + '<span>Prototipo de demostración: productos, precios y sucursales son ficticios. No se procesan pagos reales.</span>' +
        '<a href="../index.html">Presentación</a><button type="button" data-reset>Restablecer datos</button></div>' +
        '<header class="site-head" id="site-head"><div class="wrap head-in">' +
        '<a class="logo" href="index.html" aria-label="MEMIN, inicio"><img src="../recursos/logos/memin-provisional.svg" alt="MEMIN" width="132" height="44"></a>' +
        '<nav class="main-nav" aria-label="Principal">' + NAV.slice(0, 4).concat([['sucursales.html', 'Sucursales', 'store']]).map(function (n) { return '<a href="' + n[0] + '"' + (active === n[0] ? ' aria-current="page"' : '') + '>' + n[1] + '</a>'; }).join('') + '</nav>' +
        '<button type="button" class="branch-chip" data-branch-picker aria-label="Cambiar sucursal"></button>' +
        '<a class="cart-btn" href="carrito.html" aria-label="Carrito">' + icon('shopping-bag', { size: 22 }) + '<span class="cart-count" data-cart-count>0</span></a>' +
        '</div></header>';
    }
    var nav = document.createElement('nav');
    nav.className = 'bottom-nav';
    nav.setAttribute('aria-label', 'Navegación inferior');
    nav.innerHTML = NAV.map(function (n) { return '<a href="' + n[0] + '"' + (active === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[2], { size: 22 }) + '<span>' + n[1] + '</span>' + (n[0] === 'carrito.html' ? '<b class="cart-count" data-cart-count>0</b>' : '') + '</a>'; }).join('');
    document.body.appendChild(nav);
    var foot = document.getElementById('site-foot');
    if (foot) foot.outerHTML = footer();
    var wa = document.createElement('button');
    wa.type = 'button'; wa.className = 'wa-float'; wa.setAttribute('aria-label', 'Escribir por WhatsApp'); wa.innerHTML = icon('brand-whatsapp', { size: 28 });
    wa.addEventListener('click', waModal);
    document.body.appendChild(wa);
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-branch-picker]')) ui.branchPicker();
      if (e.target.closest('[data-reset]')) ui.resetDemo();
    });
    ui.refreshShell();
    S.onChange(function () { ui.refreshShell(); });
    M.paintIcons();
  };
  ui.refreshShell = function () {
    var n = S.cartCount();
    ui.$$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.classList.toggle('zero', !n); });
    var chip = ui.$('.branch-chip');
    if (chip) {
      var b = S.branch(S.prefs().branchId), st = S.branchStatus(b);
      chip.innerHTML = icon('map-pin', { size: 16 }) + '<span class="bc-text"><b>' + esc(b ? b.name : 'Elegir sucursal') + '</b><small class="' + (st.open ? 'open' : 'closed') + '"><i class="dot"></i>' + esc(st.label) + '</small></span>' + icon('chevron-down', { size: 16 });
    }
  };
  function footer() {
    var s = S.db.settings;
    return '<footer class="site-foot"><div class="wrap foot-grid">' +
      '<div><img src="../recursos/logos/memin-blanco.svg" alt="MEMIN" width="150" height="50"><p class="foot-tag">' + esc(s.tagline) + '. Bubble tea y perlas explosivas en ' + esc(s.city) + '.</p>' +
      '<div class="socials"><a href="' + esc(s.instagram) + '" target="_blank" rel="noopener" aria-label="Instagram de MEMIN">' + icon('brand-instagram') + '</a><a href="' + esc(s.tiktok) + '" target="_blank" rel="noopener" aria-label="TikTok de MEMIN">' + icon('brand-tiktok') + '</a><button type="button" data-wa aria-label="WhatsApp de MEMIN">' + icon('brand-whatsapp') + '</button></div></div>' +
      '<div><h4>Pide</h4><a href="menu.html">Menú completo</a><a href="promociones.html">Promociones y combos</a><a href="seguimiento.html">Seguir mi pedido</a><a href="sucursales.html">Sucursales y horarios</a></div>' +
      '<div><h4>Ayuda</h4><a href="index.html#faq">Preguntas frecuentes</a><a href="legal.html#compras">Políticas de compra</a><a href="legal.html#privacidad">Política de privacidad</a><a href="legal.html#terminos">Términos y condiciones</a></div>' +
      '<div><h4>Contacto</h4><p class="small">WhatsApp ' + esc(s.whatsapp) + '<br>' + esc(s.email) + '<br>' + esc(s.city) + '</p><p class="tiny muted-l">Correo y direcciones de demostración.</p></div>' +
      '</div><div class="wrap foot-bottom"><span>© ' + new Date().getFullYear() + ' MEMIN · Prototipo de MEMIN Online</span><span>Desarrollado por <a href="https://soft.amicornios.com" target="_blank" rel="noopener">Amicornios Soft</a></span></div></footer>';
  }
  function waModal() {
    var s = S.db.settings;
    var num = s.whatsapp.replace(/\D/g, '');
    ui.modal({
      title: 'Escríbenos por WhatsApp',
      body: '<p>En la plataforma final, este botón abre una conversación con MEMIN al <strong>' + esc(s.whatsapp) + '</strong> y adjunta tu carrito si tienes uno.</p><div class="notice warn">' + icon('info') + '<p>Es un prototipo: para no molestar a MEMIN con mensajes de prueba, el chat real solo se abre si lo confirmas. El número debe verificarse con MEMIN antes de publicar.</p></div>',
      foot: '<button class="btn secondary" data-close>Cerrar</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + num + '?text=' + encodeURIComponent('Hola MEMIN, tengo una consulta') + '">' + icon('brand-whatsapp') + 'Abrir WhatsApp real</a>'
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-wa]')) waModal(); });

  ui.branchPicker = function (onDone) {
    var prefs = S.prefs();
    var body = S.db.branches.filter(function (b) { return b.active; }).map(function (b) {
      var st = S.branchStatus(b);
      return '<label class="branch-opt' + (prefs.branchId === b.id ? ' sel' : '') + '"><input type="radio" name="br" value="' + b.id + '"' + (prefs.branchId === b.id ? ' checked' : '') + '>' +
        '<span class="bo-main"><b>' + esc(b.name) + '</b><small>' + esc(b.address) + '</small>' +
        '<span class="row wrap" style="gap:6px;margin-top:6px"><span class="badge ' + (st.open ? 'ok' : 'danger') + '">' + esc(st.label) + '</span>' +
        (b.modes.pickup ? '<span class="badge muted">' + icon('store', { size: 12 }) + 'Recojo</span>' : '') + (b.modes.delivery ? '<span class="badge muted">' + icon('bike', { size: 12 }) + 'Delivery ' + money(b.deliveryFee) + '</span>' : '') +
        '<span class="badge muted">Mínimo ' + money(b.minOrder) + '</span></span></span></label>';
    }).join('');
    var m = ui.modal({ title: 'Elige tu sucursal', body: '<div class="branch-list">' + body + '</div>', foot: '<button class="btn" data-ok>Usar esta sucursal</button>' });
    m.el.querySelector('[data-ok]').addEventListener('click', function () {
      var v = (m.el.querySelector('input[name=br]:checked') || {}).value;
      if (!v) return;
      ui.selectBranch(v);
      m.close();
      if (onDone) onDone(v);
    });
  };
  ui.selectBranch = function (id) {
    var b = S.branch(id);
    var patch = { branchId: id };
    if (S.prefs().mode === 'delivery' && !b.modes.delivery) patch.mode = 'pickup';
    S.setPrefs(patch);
    var bad = S.cart().map(function (l) { return S.product(l.productId); }).filter(function (p) { return p && !S.availableIn(p, id); });
    var st = S.branchStatus(b);
    if (bad.length) ui.toast('Atención: ' + bad.map(function (p) { return p.name; }).join(', ') + ' no está disponible en ' + b.name + '.', 'warn');
    else if (!st.open) ui.toast(b.name + ': ' + st.label + '.', 'warn');
    else ui.toast('Sucursal: ' + b.name);
  };

  ui.productCard = function (p, branchId) {
    var pr = S.priceFrom(p, branchId);
    var two = S.has2x1(p, branchId);
    var avail = S.availableIn(p, branchId);
    var badges = [];
    if (p.soldOut) badges.push('<span class="badge danger">Agotado</span>');
    else if (!avail && branchId) badges.push('<span class="badge muted">No disponible aquí</span>');
    if (pr.promo) badges.push('<span class="badge pink">' + esc(pr.promo.type === 'percent' ? '-' + pr.promo.value + '%' : '-' + money(pr.promo.value)) + '</span>');
    if (two) badges.push('<span class="badge pink">2x1</span>');
    if (p.isNew) badges.push('<span class="badge solid">Nuevo</span>');
    var hasOpts = S.groupsOf(p).length > 0;
    return '<article class="pcard' + (!avail ? ' unavailable' : '') + '">' +
      '<a class="pimg" href="producto.html?id=' + p.id + '" tabindex="-1" aria-hidden="true"><img src="' + esc(p.img) + '" alt="" loading="lazy" width="300" height="300"><span class="pbadges">' + badges.join('') + '</span></a>' +
      '<div class="pbody"><h3><a href="producto.html?id=' + p.id + '">' + esc(p.name) + '</a></h3><p class="pdesc">' + esc(p.desc) + '</p>' +
      '<div class="prow"><span class="price">' + (hasOpts ? '<small>desde</small>' : '') + money(pr.unit) + (pr.promo ? ' <s>' + money(pr.before) + '</s>' : '') + '</span>' +
      (avail ? '<a class="btn sm icon add" href="producto.html?id=' + p.id + '" aria-label="Agregar ' + esc(p.name) + '">' + icon('plus') + '</a>' : '') + '</div></div></article>';
  };

  ui.empty = function (ico, title, text, action) {
    return '<div class="empty-state">' + icon(ico, { size: 44 }) + '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (action || '') + '</div>';
  };
})(window);

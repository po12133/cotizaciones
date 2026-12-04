/* MEMIN ONLINE — Motor del prototipo.
   Persistencia simulada en localStorage, sincronización entre pestañas (BroadcastChannel + evento storage),
   catálogo, precios, carrito, pedidos, pagos QR simulados (idempotentes), notificaciones simuladas y estadísticas.
   Nada de esto envía datos a servidores: es una demostración. */
(function (g) {
  'use strict';
  var KEY = 'memin:db', CART = 'memin:cart', PREFS = 'memin:prefs', MINE = 'memin:my-orders', UTM = 'memin:utm';
  var DATA_VERSION = 4;
  var D = g.MEMIN_DATA;
  var M = g.MI = g.MI || {};
  var S = M.store = { db: null };
  var TAB = Math.random().toString(36).slice(2);
  var bc = null;
  try { bc = 'BroadcastChannel' in g ? new BroadcastChannel('memin-online') : null; } catch (e) { bc = null; }
  var listeners = [];

  /* ---------- utilidades ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function money(n) {
    n = Math.round((Number(n) || 0) * 100) / 100;
    var neg = n < 0; n = Math.abs(n);
    var int = Math.floor(n + 1e-9), dec = Math.round((n - int) * 100);
    var s = String(int).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (dec) s += ',' + String(dec).padStart(2, '0');
    return (neg ? '-' : '') + s + ' Bs';
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid(p) { return (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function code(n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtTime(d) { d = new Date(d); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  var MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function fmtDate(d) { d = new Date(d); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function fmtDateTime(d) { return fmtDate(d) + ', ' + fmtTime(d); }
  function sameDay(a, b) { a = new Date(a); b = new Date(b); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function ago(d) {
    var m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (m < 1) return 'hace un momento';
    if (m < 60) return 'hace ' + m + ' min';
    var h = Math.floor(m / 60); if (h < 24) return 'hace ' + h + ' h';
    return fmtDate(d);
  }
  function toMin(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (M.ui && M.ui.toast) M.ui.toast('No se pudo guardar: el almacenamiento del navegador está lleno. Restablece la demo.', 'error'); return false; } }

  S.util = { clone: clone, money: money, round2: round2, esc: esc, uid: uid, code: code, fmtTime: fmtTime, fmtDate: fmtDate, fmtDateTime: fmtDateTime, sameDay: sameDay, ago: ago, pad: pad };
  M.money = money; M.esc = esc;

  /* ---------- estados ---------- */
  var STATUS = {
    pending_payment: { label: 'Pendiente de pago', icon: 'clock', tone: 'warn' },
    paid: { label: 'Pago confirmado', icon: 'badge-check', tone: 'info' },
    received: { label: 'Pedido recibido', icon: 'inbox', tone: 'info' },
    preparing: { label: 'En preparación', icon: 'chef-hat', tone: 'brand' },
    ready: { label: 'Listo para recoger', icon: 'package', tone: 'ok' },
    on_the_way: { label: 'En camino', icon: 'bike', tone: 'brand' },
    delivered: { label: 'Entregado', icon: 'circle-check', tone: 'ok' },
    cancelled: { label: 'Cancelado', icon: 'circle-x', tone: 'danger' }
  };
  var PAY = {
    pending: { label: 'Pendiente', tone: 'warn' }, processing: { label: 'Procesando', tone: 'warn' }, confirmed: { label: 'Confirmado', tone: 'ok' },
    rejected: { label: 'Rechazado', tone: 'danger' }, expired: { label: 'Expirado', tone: 'muted' }
  };
  S.STATUS = STATUS; S.PAY = PAY;
  S.statusLabel = function (st, order) {
    if (st === 'ready' && order && order.mode === 'delivery') return 'Listo para despacho';
    return (STATUS[st] || { label: st }).label;
  };
  S.flow = function (order) {
    return order.mode === 'delivery'
      ? ['pending_payment', 'paid', 'received', 'preparing', 'ready', 'on_the_way', 'delivered']
      : ['pending_payment', 'paid', 'received', 'preparing', 'ready', 'delivered'];
  };
  S.nextStatus = function (order) {
    if (order.status === 'cancelled' || order.status === 'delivered') return null;
    var f = S.flow(order), i = f.indexOf(order.status);
    return i >= 0 && i < f.length - 1 ? f[i + 1] : null;
  };

  /* ---------- persistencia y sincronización ---------- */
  S.load = function () {
    var db = lsGet(KEY, null);
    if (!db || !db.meta || db.meta.version !== DATA_VERSION) { S.reset(true); return S.db; }
    S.db = db; return db;
  };
  S.reload = function () { var db = lsGet(KEY, null); if (db && db.meta && db.meta.version === DATA_VERSION) S.db = db; return S.db; };
  S.save = function (reason, extra) {
    S.db.meta.updatedAt = new Date().toISOString();
    var ok = lsSet(KEY, S.db);
    var msg = Object.assign({ type: 'db', reason: reason || 'update', tab: TAB }, extra || {});
    if (bc) bc.postMessage(msg);
    emit(Object.assign({}, msg, { local: true }));
    return ok;
  };
  S.onChange = function (cb) { listeners.push(cb); };
  function emit(msg) { listeners.forEach(function (cb) { try { cb(msg); } catch (e) { setTimeout(function () { throw e; }); } }); }
  if (bc) bc.onmessage = function (e) { if (!e.data || e.data.tab === TAB) return; S.reload(); emit(e.data); };
  g.addEventListener && g.addEventListener('storage', function (e) {
    if (e.key === KEY && !bc) { S.reload(); emit({ type: 'db', reason: 'storage' }); }
    if (e.key === KEY && e.newValue === null) { S.load(); emit({ type: 'db', reason: 'reset' }); }
    if (e.key === CART || e.key === PREFS) emit({ type: 'cart', reason: 'storage' });
  });

  /* ---------- catálogo ---------- */
  S.product = function (id) { return S.db.products.find(function (p) { return p.id === id; }); };
  S.category = function (id) { return S.db.categories.find(function (c) { return c.id === id; }); };
  S.branch = function (id) { return S.db.branches.find(function (b) { return b.id === id; }); };
  S.customer = function (id) { return S.db.customers.find(function (c) { return c.id === id; }); };
  S.order = function (id) { return S.db.orders.find(function (o) { return o.id === id; }); };
  S.groupsOf = function (p) { return (p.groups || []).map(function (gid) { return S.db.optionGroups[gid]; }).filter(Boolean); };
  S.categories = function () { return S.db.categories.filter(function (c) { return c.active; }).sort(function (a, b) { return a.order - b.order; }); };

  S.branchStatus = function (b, at) {
    at = at ? new Date(at) : new Date();
    if (!b || !b.active) return { open: false, reason: 'inactive', label: 'Sucursal no disponible' };
    if (S.db.settings.paused) return { open: false, reason: 'paused', label: 'Pedidos online en pausa' };
    if (b.paused) return { open: false, reason: 'paused', label: 'Recepción de pedidos pausada' };
    if (b.closed) return { open: false, reason: 'closed', label: 'Cerrada temporalmente' };
    var h = b.hours[at.getDay()];
    var now = at.getHours() * 60 + at.getMinutes();
    var within = !!(h && now >= toMin(h[0]) && now < toMin(h[1]));
    if (within) return { open: true, label: 'Abierto hasta las ' + h[1], within: true };
    if (S.db.settings.demoForceOpen) return { open: true, label: 'Abierto (modo demostración)', within: false, demo: true };
    if (h && now < toMin(h[0])) return { open: false, reason: 'hours', label: 'Cerrado · abre a las ' + h[0] };
    return { open: false, reason: 'hours', label: 'Cerrado por hoy' };
  };
  S.availableIn = function (p, branchId) { return !!p && p.active && !p.soldOut && (!branchId || p.branches.indexOf(branchId) >= 0); };

  S.activePromos = function (branchId, at) {
    at = at ? new Date(at) : new Date();
    return S.db.promotions.filter(function (pr) {
      return pr.active && new Date(pr.from) <= at && new Date(pr.to) >= at && (!branchId || pr.branches.indexOf(branchId) >= 0);
    });
  };
  function promoTargets(pr, p) { return pr.target.product ? pr.target.product === p.id : pr.target.category === p.category; }
  // Descuento por unidad (porcentaje o fijo). El 2x1 se calcula sobre el carrito.
  S.unitPromo = function (p, branchId) {
    var best = null;
    S.activePromos(branchId).forEach(function (pr) {
      if ((pr.type === 'percent' || pr.type === 'fixed') && promoTargets(pr, p)) best = best || { type: pr.type, value: pr.value, label: pr.name, promoId: pr.id };
    });
    if (!best && p.discount && p.discount.value) best = { type: p.discount.type, value: p.discount.value, label: p.discount.type === 'percent' ? '-' + p.discount.value + '%' : '-' + money(p.discount.value) };
    return best;
  };
  S.has2x1 = function (p, branchId) { return S.activePromos(branchId).some(function (pr) { return pr.type === '2x1' && promoTargets(pr, p); }); };
  S.isPromo = function (p, branchId) { return !!S.unitPromo(p, branchId) || S.has2x1(p, branchId); };

  S.defaultSelection = function (p) {
    var sel = {};
    S.groupsOf(p).forEach(function (gr) {
      if (gr.type === 'single') sel[gr.id] = gr.required ? (gr.def || gr.choices[0].id) : null;
      else sel[gr.id] = [];
    });
    return sel;
  };
  S.validateSelection = function (p, sel) {
    var errors = {};
    S.groupsOf(p).forEach(function (gr) {
      var v = sel[gr.id];
      if (gr.type === 'single' && gr.required && !v) errors[gr.id] = 'Elige una opción';
      if (gr.type === 'multi') {
        v = v || [];
        if (gr.required && v.length < (gr.min || 1)) errors[gr.id] = 'Elige al menos ' + (gr.min || 1);
        if (gr.max && v.length > gr.max) errors[gr.id] = 'Máximo ' + gr.max;
      }
    });
    return errors;
  };
  S.selectionLabels = function (p, sel) {
    var out = [];
    S.groupsOf(p).forEach(function (gr) {
      var v = sel[gr.id];
      var ids = gr.type === 'single' ? (v ? [v] : []) : (v || []);
      ids.forEach(function (id) {
        var c = gr.choices.find(function (x) { return x.id === id; });
        if (c) out.push({ group: gr.name, groupId: gr.id, label: c.label, price: c.price });
      });
    });
    return out;
  };
  S.unitPrice = function (p, sel, branchId) {
    var opts = S.selectionLabels(p, sel).reduce(function (s, x) { return s + x.price; }, 0);
    var before = p.price + opts;
    var promo = S.unitPromo(p, branchId);
    var unit = before;
    if (promo) unit = promo.type === 'percent' ? round2(before * (1 - promo.value / 100)) : Math.max(0, before - promo.value);
    return { base: p.price, options: opts, before: before, unit: round2(unit), promo: promo };
  };
  S.priceFrom = function (p, branchId) { return S.unitPrice(p, S.defaultSelection(p), branchId); };

  // Línea "congelada" (snapshot) para guardar en un pedido
  S.buildLine = function (p, sel, qty, note, branchId) {
    var pr = S.unitPrice(p, sel, branchId);
    return {
      lineId: uid('l'), productId: p.id, name: p.name, img: p.img, category: p.category, qty: qty, sel: clone(sel),
      labels: S.selectionLabels(p, sel), note: note || '', unit: pr.unit, unitBefore: pr.before, total: round2(pr.unit * qty)
    };
  };

  /* ---------- carrito y preferencias ---------- */
  S.prefs = function () { return Object.assign({ branchId: 'b1', mode: 'pickup', coupon: '' }, lsGet(PREFS, {})); };
  S.setPrefs = function (patch) { var p = Object.assign(S.prefs(), patch); lsSet(PREFS, p); emit({ type: 'cart', reason: 'prefs', local: true }); return p; };
  S.cart = function () { return lsGet(CART, []); };
  S.setCart = function (c) { lsSet(CART, c); emit({ type: 'cart', reason: 'cart', local: true }); };
  S.addToCart = function (productId, sel, qty, note) {
    var c = S.cart();
    var key = JSON.stringify(sel) + '|' + (note || '');
    var same = c.find(function (l) { return l.productId === productId && JSON.stringify(l.sel) + '|' + (l.note || '') === key; });
    if (same) same.qty += qty; else c.push({ lineId: uid('l'), productId: productId, sel: sel, qty: qty, note: note || '' });
    S.setCart(c);
    S.track('add_to_cart', { productId: productId, qty: qty });
    return c;
  };
  S.updateLine = function (lineId, patch) { var c = S.cart(); var l = c.find(function (x) { return x.lineId === lineId; }); if (l) Object.assign(l, patch); S.setCart(c.filter(function (x) { return x.qty > 0; })); };
  S.removeLine = function (lineId) { S.setCart(S.cart().filter(function (x) { return x.lineId !== lineId; })); };
  S.clearCart = function () { S.setCart([]); S.setPrefs({ coupon: '' }); };
  S.cartCount = function () { return S.cart().reduce(function (s, l) { return s + l.qty; }, 0); };

  S.checkCoupon = function (codeStr, subtotal, branchId, at) {
    if (!codeStr) return { ok: false, msg: '' };
    at = at ? new Date(at) : new Date();
    var c = S.db.coupons.find(function (x) { return x.code.toUpperCase() === String(codeStr).trim().toUpperCase(); });
    if (!c) return { ok: false, msg: 'Ese cupón no existe.' };
    if (!c.active || new Date(c.to) < at) return { ok: false, msg: 'Ese cupón ya no está vigente.' };
    if (new Date(c.from) > at) return { ok: false, msg: 'Ese cupón todavía no está vigente.' };
    if (c.maxUses && c.uses >= c.maxUses) return { ok: false, msg: 'Ese cupón ya no tiene usos disponibles.' };
    if (branchId && c.branches.indexOf(branchId) < 0) return { ok: false, msg: 'Ese cupón no es válido en esta sucursal.' };
    if (subtotal < c.minOrder) return { ok: false, msg: 'Este cupón requiere una compra mínima de ' + money(c.minOrder) + '.' };
    return { ok: true, coupon: c, msg: c.desc };
  };

  // Calcula todo el carrito: líneas, promociones, cupón, delivery, total y motivos de bloqueo
  S.cartTotals = function (cart, ctx) {
    ctx = ctx || S.prefs();
    var b = S.branch(ctx.branchId);
    var lines = [], warnings = [], blockers = [];
    cart.forEach(function (l) {
      var p = S.product(l.productId);
      if (!p) return;
      var pr = S.unitPrice(p, l.sel, ctx.branchId);
      var available = S.availableIn(p, ctx.branchId);
      var reason = !p.active ? 'Producto no disponible' : p.soldOut ? 'Agotado' : (!available ? 'No disponible en ' + (b ? b.name : 'esta sucursal') : '');
      lines.push(Object.assign({}, l, { product: p, labels: S.selectionLabels(p, l.sel), unit: pr.unit, unitBefore: pr.before, promo: pr.promo, total: round2(pr.unit * l.qty), available: !reason, reason: reason }));
    });
    var okLines = lines.filter(function (l) { return l.available; });
    var subtotal = round2(okLines.reduce(function (s, l) { return s + l.total; }, 0));
    var promoLines = [];
    S.activePromos(ctx.branchId).filter(function (pr) { return pr.type === '2x1'; }).forEach(function (pr) {
      var units = [];
      okLines.forEach(function (l) { if (promoTargets(pr, l.product)) for (var i = 0; i < l.qty; i++) units.push(l.unit); });
      if (units.length >= 2) {
        units.sort(function (a, b2) { return a - b2; });
        var free = Math.floor(units.length / 2), amount = 0;
        for (var i = 0; i < free; i++) amount += units[i];
        promoLines.push({ label: pr.name + ' (' + free + ' gratis)', amount: round2(amount), promoId: pr.id });
      }
    });
    var promoDiscount = round2(promoLines.reduce(function (s, x) { return s + x.amount; }, 0));
    var afterPromo = round2(subtotal - promoDiscount);
    var deliveryFee = ctx.mode === 'delivery' && b ? b.deliveryFee : 0;
    var coupon = S.checkCoupon(ctx.coupon, afterPromo, ctx.branchId);
    var couponDiscount = 0;
    if (coupon.ok) {
      var c = coupon.coupon;
      if (c.type === 'percent') couponDiscount = round2(afterPromo * c.value / 100);
      if (c.type === 'fixed') couponDiscount = Math.min(c.value, afterPromo);
      if (c.type === 'shipping') { couponDiscount = deliveryFee; if (ctx.mode !== 'delivery') coupon = { ok: false, msg: 'Este cupón aplica solo a pedidos con delivery.' }, couponDiscount = 0; }
    }
    var total = round2(Math.max(0, afterPromo - couponDiscount + deliveryFee));
    if (!b) blockers.push('Selecciona una sucursal.');
    else {
      var st = S.branchStatus(b);
      if (!st.open) blockers.push(b.name + ': ' + st.label + '. No es posible confirmar pedidos en este momento.');
      if (ctx.mode === 'delivery' && !b.modes.delivery) blockers.push(b.name + ' no tiene delivery. Elige recojo en tienda u otra sucursal.');
      if (ctx.mode === 'pickup' && !b.modes.pickup) blockers.push(b.name + ' no tiene recojo en tienda.');
      if (okLines.length && afterPromo < b.minOrder) blockers.push('El pedido mínimo en ' + b.name + ' es de ' + money(b.minOrder) + '.');
    }
    var unavailable = lines.filter(function (l) { return !l.available; });
    if (unavailable.length) warnings.push(unavailable.length === 1 ? '"' + unavailable[0].product.name + '" no está disponible en la sucursal elegida y no se incluirá en el pedido.' : unavailable.length + ' productos no están disponibles en la sucursal elegida y no se incluirán en el pedido.');
    if (!okLines.length) blockers.push('Tu carrito no tiene productos disponibles.');
    var eta = b ? (ctx.mode === 'delivery' ? b.deliveryMin : b.prepMin) : 0;
    return {
      lines: lines, okLines: okLines, subtotal: subtotal, promoLines: promoLines, promoDiscount: promoDiscount, coupon: coupon,
      couponDiscount: couponDiscount, deliveryFee: deliveryFee, total: total, warnings: warnings, blockers: blockers,
      count: okLines.reduce(function (s, l) { return s + l.qty; }, 0), branch: b, mode: ctx.mode, eta: eta
    };
  };

  /* ---------- clientes ---------- */
  function upsertCustomer(c, at) {
    var phone = String(c.phone).replace(/\s+/g, '');
    var ex = S.db.customers.find(function (x) { return x.phone.replace(/\s+/g, '') === phone; });
    if (ex) { ex.name = c.name || ex.name; if (c.email) ex.email = c.email; return ex; }
    var nc = { id: 'c' + (S.db.customers.length + 1) + '-' + code(3).toLowerCase(), name: c.name, phone: c.phone, email: c.email || '', createdAt: at || new Date().toISOString() };
    S.db.customers.push(nc);
    return nc;
  }
  S.customerStats = function () {
    var map = {};
    S.db.orders.forEach(function (o) {
      if (!o.payment || o.payment.status !== 'confirmed' || o.status === 'cancelled') return;
      var m = map[o.customerId] || (map[o.customerId] = { orders: 0, total: 0, last: null, list: [] });
      m.orders++; m.total = round2(m.total + o.total); m.list.push(o.id);
      if (!m.last || o.createdAt > m.last) m.last = o.createdAt;
    });
    return S.db.customers.map(function (c) {
      var m = map[c.id] || { orders: 0, total: 0, last: null, list: [] };
      return Object.assign({}, c, m, { avg: m.orders ? round2(m.total / m.orders) : 0 });
    });
  };

  /* ---------- pedidos ---------- */
  function nextNumber() { S.db.meta.seq++; return 'MEM-' + String(S.db.meta.seq).padStart(4, '0'); }
  function addHistory(o, status, by, note, at) { o.history.push({ status: status, at: at || new Date().toISOString(), by: by || 'Sistema', note: note || '' }); }
  function newTx() { return 'PY-' + Date.now().toString().slice(-6) + code(4); }

  S.createOrder = function (form) {
    var prefs = S.prefs();
    var ctx = { branchId: form.branchId || prefs.branchId, mode: form.mode || prefs.mode, coupon: prefs.coupon };
    var t = S.cartTotals(S.cart(), ctx);
    if (t.blockers.length) return { ok: false, errors: t.blockers };
    var now = new Date();
    var cust = upsertCustomer({ name: form.name, phone: form.phone, email: form.email }, now.toISOString());
    var o = {
      id: nextNumber(), track: code(6), createdAt: now.toISOString(), branchId: ctx.branchId, mode: ctx.mode,
      customerId: cust.id, customer: { name: form.name, phone: form.phone, email: form.email || '', waConsent: !!form.waConsent, emailConsent: !!form.email },
      address: ctx.mode === 'delivery' ? form.address : '', reference: ctx.mode === 'delivery' ? form.reference : '', notes: form.notes || '',
      items: t.okLines.map(function (l) { return S.buildLine(l.product, l.sel, l.qty, l.note, ctx.branchId); }),
      subtotal: t.subtotal, promoLines: t.promoLines, promoDiscount: t.promoDiscount,
      couponCode: t.coupon.ok ? t.coupon.coupon.code : '', couponDiscount: t.couponDiscount,
      deliveryFee: t.deliveryFee, total: t.total, eta: t.eta, source: (lsGet(UTM, null) || {}).source || 'directo',
      status: 'pending_payment', history: [],
      payment: { method: 'QR PagosYA', txId: newTx(), status: 'pending', version: 1, generatedAt: now.toISOString(), expiresAt: new Date(now.getTime() + S.db.settings.pagosya.expirationMin * 60000).toISOString(), attempts: [], commission: 0 }
    };
    addHistory(o, 'pending_payment', 'Cliente', 'Pedido registrado desde la tienda online');
    S.db.orders.unshift(o);
    dispatch('registered', o);
    S.track('begin_checkout', { value: o.total, orderId: o.id });
    S.save('order:new', { orderId: o.id });
    var mine = lsGet(MINE, []); mine.unshift({ id: o.id, t: o.track }); lsSet(MINE, mine.slice(0, 20));
    return { ok: true, order: o };
  };
  S.myOrders = function () { return lsGet(MINE, []).map(function (m) { return S.order(m.id); }).filter(Boolean); };
  S.findForTracking = function (id, track) {
    var o = S.order(String(id || '').trim().toUpperCase().replace(/^#/, ''));
    if (!o) return null;
    return String(track || '').trim().toUpperCase() === o.track ? o : null;
  };

  S.regenerateQr = function (id) {
    var o = S.order(id);
    if (!o || o.payment.status === 'confirmed' || o.status === 'cancelled') return { ok: false };
    var now = new Date();
    o.payment.version++;
    o.payment.txId = newTx();
    o.payment.status = 'pending';
    o.payment.generatedAt = now.toISOString();
    o.payment.expiresAt = new Date(now.getTime() + S.db.settings.pagosya.expirationMin * 60000).toISOString();
    o.payment.attempts.push({ at: now.toISOString(), outcome: 'regenerated', txId: o.payment.txId });
    S.save('payment:qr', { orderId: id });
    return { ok: true, order: o };
  };

  // Simula la respuesta de la pasarela. "success" equivale al webhook checkout.completed: es idempotente.
  S.simulatePayment = function (id, outcome) {
    var o = S.order(id);
    if (!o) return { ok: false, msg: 'Pedido no encontrado.' };
    var p = o.payment, now = new Date().toISOString();
    S.db.meta.webhooks = S.db.meta.webhooks || {};
    if (p.status === 'confirmed') return { ok: true, duplicate: true, msg: 'El pago ya estaba confirmado. No se duplicó el pedido ni las notificaciones.' };
    if (o.status === 'cancelled') return { ok: false, msg: 'El pedido fue cancelado.' };
    if (outcome === 'success') {
      if (p.status === 'expired' || new Date(p.expiresAt) < new Date()) { p.status = 'expired'; S.save('payment:expired', { orderId: id }); return { ok: false, expired: true, msg: 'Este QR expiró. Genera uno nuevo para pagar.' }; }
      if (S.db.meta.webhooks[p.txId]) return { ok: true, duplicate: true };
      S.db.meta.webhooks[p.txId] = now;
      p.status = 'confirmed'; p.confirmedAt = now; p.event = 'checkout.completed';
      p.commission = S.db.settings.pagosya.plan === 'comision' ? round2(o.total * S.db.settings.pagosya.commissionPct / 100) : 0;
      p.attempts.push({ at: now, outcome: 'confirmed', txId: p.txId });
      o.status = 'paid';
      addHistory(o, 'paid', 'PagosYA (webhook)', 'Pago confirmado mediante QR · ' + p.txId);
      if (o.couponCode) { var c = S.db.coupons.find(function (x) { return x.code === o.couponCode; }); if (c) c.uses++; }
      S.track('purchase', { value: o.total, orderId: o.id });
      dispatch('paid', o);
      S.save('order:paid', { orderId: id, sound: true });
      return { ok: true, order: o };
    }
    if (outcome === 'pending') { p.status = 'processing'; p.attempts.push({ at: now, outcome: 'processing' }); S.save('payment:pending', { orderId: id }); return { ok: true, pending: true }; }
    if (outcome === 'rejected' || outcome === 'expired') {
      p.status = outcome; p.attempts.push({ at: now, outcome: outcome, txId: p.txId });
      dispatch('payment_issue', o, { reason: outcome === 'rejected' ? 'Pago rechazado por el banco' : 'QR expirado sin pago' });
      S.save('payment:' + outcome, { orderId: id });
      return { ok: true };
    }
    return { ok: false };
  };

  S.setStatus = function (id, status, by, note) {
    var o = S.order(id);
    if (!o || o.status === status) return { ok: false };
    if (status !== 'cancelled' && o.payment.status !== 'confirmed') return { ok: false, msg: 'El pago de este pedido no está confirmado.' };
    if (o.status === 'delivered' || o.status === 'cancelled') return { ok: false, msg: 'El pedido ya está cerrado.' };
    if (status !== 'cancelled' && S.flow(o).indexOf(status) < 0) return { ok: false, msg: 'Estado no válido para esta modalidad.' };
    o.status = status;
    addHistory(o, status, by || S.currentUser().name, note);
    dispatch(status, o);
    S.save('order:status', { orderId: id, status: status });
    return { ok: true, order: o };
  };

  /* ---------- notificaciones simuladas ---------- */
  function tplVars(o) {
    var b = S.branch(o.branchId);
    var base = g.location ? new URL('.', g.location.href).href : 'https://memin.demo/prototipo/';
    if (/\/$/.test(base) === false) base += '/';
    var prods = o.items.map(function (it) {
      var s = '- ' + it.qty + ' ' + it.name + '.';
      it.labels.forEach(function (lb) { s += '\n  · ' + (lb.groupId === 'sugar' ? 'Azúcar al ' + lb.label : lb.label) + '.'; });
      if (it.note) s += '\n  · Nota: ' + it.note;
      return s;
    }).join('\n');
    return {
      nombre_cliente: o.customer.name, numero_pedido: o.id, telefono_cliente: o.customer.phone, sucursal: b ? b.name : '',
      productos: prods, total: money(o.total),
      estado_pago: o.payment.status === 'confirmed' ? 'Pago confirmado mediante QR.' : 'Pago ' + (PAY[o.payment.status] || {}).label + '.',
      estado_pedido: S.statusLabel(o.status, o), modalidad_entrega: o.mode === 'delivery' ? 'Delivery' : 'Recojo en tienda',
      direccion_entrega: o.mode === 'delivery' ? '\nDirección: ' + o.address + (o.reference ? ' (' + o.reference + ')' : '') : '',
      tiempo_estimado: o.eta + ' min', enlace_seguimiento: base + 'seguimiento.html?pedido=' + o.id + '&t=' + o.track,
      enlace_administracion: base + 'admin.html#/pedidos/' + o.id,
      observaciones: o.notes || ''
    };
  }
  S.tplVars = tplVars;
  S.renderTemplate = function (tpl, vars) { return String(tpl).replace(/\{\{\s*(\w+)\s*\}\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }); };
  S.VARIABLES = ['nombre_cliente', 'numero_pedido', 'telefono_cliente', 'sucursal', 'productos', 'total', 'estado_pago', 'estado_pedido', 'modalidad_entrega', 'direccion_entrega', 'tiempo_estimado', 'enlace_seguimiento', 'enlace_administracion'];

  function pushNotif(n, at) {
    var key = [n.orderId, n.event, n.channel, n.to].join('|');
    if (n.orderId && S.db.notifications.some(function (x) { return x.key === key; })) return null;
    var fail = S.db.settings.simulateFailures && (n.channel === 'wa_staff' || n.channel === 'wa_client');
    var rec = Object.assign({
      id: 'n' + (++S.db.meta.nseq), key: key, at: at || new Date().toISOString(), attempts: 1,
      status: fail ? 'failed' : (n.channel.indexOf('wa') === 0 ? 'delivered' : 'sent'),
      error: fail ? 'Simulado: el destinatario no está disponible en WhatsApp (código 131026)' : '', read: false
    }, n);
    S.db.notifications.unshift(rec);
    if (fail && S.db.settings.mail.enabled && S.db.settings.adminEvents.notifError) {
      var mail = M.notif.adminEmail('notifError', null, { failed: rec });
      S.db.notifications.unshift({ id: 'n' + (++S.db.meta.nseq), key: 'err|' + rec.id, at: rec.at, attempts: 1, status: 'sent', error: '', read: false, channel: 'email_admin', event: 'notifError', orderId: rec.orderId, to: S.db.settings.mail.adminEmails, toName: 'Administración', subject: mail.subject, html: mail.html });
    }
    return rec;
  }
  S.pushNotif = pushNotif;

  function dispatch(event, o, extra, at) {
    var s = S.db.settings, b = S.branch(o.branchId), vars = tplVars(o);
    if (event === 'paid') {
      if (s.waConfig.enabled) {
        var body = S.renderTemplate(s.templates.waStaff, vars);
        if (s.waConfig.notifyAdmin) pushNotif({ channel: 'wa_staff', event: 'newOrder', orderId: o.id, to: s.waConfig.adminWa, toName: s.waConfig.adminName, chat: 'admin', body: body, link: vars.enlace_administracion }, at);
        if (b && b.notifyManager && b.managerWa) pushNotif({ channel: 'wa_staff', event: 'newOrder', orderId: o.id, to: b.managerWa, toName: b.managerName + ' · ' + b.name, chat: 'branch:' + b.id, body: body, link: vars.enlace_administracion }, at);
      }
      if (s.mail.enabled && s.adminEvents.newOrder) { var am = M.notif.adminEmail('newOrder', o); pushNotif({ channel: 'email_admin', event: 'newOrder', orderId: o.id, to: s.mail.adminEmails, toName: 'Administración', subject: am.subject, html: am.html }, at); }
    }
    if (event === 'payment_issue' && s.mail.enabled && s.adminEvents.paymentIssue) {
      var pm = M.notif.adminEmail('paymentIssue', o, extra); pushNotif({ channel: 'email_admin', event: 'paymentIssue:' + o.payment.txId, orderId: o.id, to: s.mail.adminEmails, toName: 'Administración', subject: pm.subject, html: pm.html }, at);
    }
    if (event === 'cancelled' && s.mail.enabled && s.adminEvents.cancelled) {
      var cm = M.notif.adminEmail('cancelled', o); pushNotif({ channel: 'email_admin', event: 'cancelledAdmin', orderId: o.id, to: s.mail.adminEmails, toName: 'Administración', subject: cm.subject, html: cm.html }, at);
    }
    var clientEvent = event;
    if (STATUS[event] || event === 'registered') {
      if (s.mail.enabled && o.customer.email && s.clientEvents.email[clientEvent]) {
        var em = M.notif.clientEmail(clientEvent, o);
        pushNotif({ channel: 'email_client', event: clientEvent, orderId: o.id, to: o.customer.email, toName: o.customer.name, subject: em.subject, html: em.html }, at);
      }
      if (s.modules.waClients && o.customer.waConsent && s.clientEvents.wa[clientEvent]) {
        pushNotif({ channel: 'wa_client', event: clientEvent, orderId: o.id, to: o.customer.phone, toName: o.customer.name, chat: 'client:' + o.customerId, body: S.renderTemplate(s.templates.waClient, vars), link: vars.enlace_seguimiento }, at);
      }
    }
  }
  S.dispatch = dispatch;

  S.retryNotif = function (id) {
    var n = S.db.notifications.find(function (x) { return x.id === id; });
    if (!n || n.status !== 'failed') return { ok: false };
    n.attempts++; n.status = n.channel.indexOf('wa') === 0 ? 'delivered' : 'sent'; n.error = ''; n.retriedAt = new Date().toISOString();
    S.save('notif:retry', { notifId: id });
    return { ok: true };
  };
  S.sendTest = function (channel, to, toName) {
    var s = S.db.settings;
    var demo = S.db.orders.find(function (o) { return o.payment.status === 'confirmed'; }) || S.db.orders[0];
    var vars = tplVars(demo);
    var rec;
    if (channel === 'wa_staff' || channel === 'wa_client') {
      rec = pushNotif({ channel: channel, event: 'test', orderId: null, to: to, toName: toName || to, chat: channel === 'wa_staff' ? 'test' : 'client:test', body: '[PRUEBA] ' + S.renderTemplate(channel === 'wa_staff' ? s.templates.waStaff : s.templates.waClient, vars), link: vars.enlace_administracion, test: true });
    } else {
      var em = channel === 'email_admin' ? M.notif.adminEmail('newOrder', demo) : M.notif.clientEmail('paid', demo);
      rec = pushNotif({ channel: channel, event: 'test', orderId: null, to: to, toName: toName || to, subject: '[PRUEBA] ' + em.subject, html: em.html, test: true });
    }
    S.save('notif:test');
    return rec;
  };

  /* ---------- usuarios y roles (simulados) ---------- */
  S.ROLES = {
    admin: { label: 'Administrador general', can: ['dashboard', 'pedidos', 'productos', 'categorias', 'sucursales', 'promociones', 'clientes', 'pagos', 'notificaciones', 'reportes', 'usuarios', 'configuracion'] },
    manager: { label: 'Encargado de sucursal', can: ['dashboard', 'pedidos', 'productos', 'sucursales', 'clientes', 'notificaciones', 'reportes'] },
    staff: { label: 'Personal de preparación', can: ['pedidos'] }
  };
  S.currentUser = function () { var s = S.db.session || {}; return S.db.users.find(function (u) { return u.id === s.userId; }) || S.db.users[0]; };
  S.can = function (section) { return S.ROLES[S.currentUser().role].can.indexOf(section) >= 0; };
  S.setUser = function (id) { S.db.session = { userId: id }; S.save('session'); };

  /* ---------- analítica simulada (eventos GA4 + UTM) ---------- */
  S.captureUtm = function () {
    try {
      var q = new URLSearchParams(g.location.search);
      if (q.get('utm_source')) lsSet(UTM, { source: q.get('utm_source'), medium: q.get('utm_medium') || '', campaign: q.get('utm_campaign') || '', at: new Date().toISOString() });
    } catch (e) { /* sin URL */ }
  };
  S.track = function (type, data) {
    if (!S.db) return;
    var silent = type === 'view_item' || type === 'add_to_cart';
    if (silent) S.reload();
    S.db.analytics = S.db.analytics || [];
    S.db.analytics.unshift(Object.assign({ type: type, at: new Date().toISOString(), source: (lsGet(UTM, null) || {}).source || 'directo' }, data || {}));
    S.db.analytics = S.db.analytics.slice(0, 400);
    if (silent) lsSet(KEY, S.db); // se guarda sin difundir: no refresca otras pestañas por cada visita
  };

  /* ---------- estadísticas ---------- */
  S.paidOrders = function (filter) {
    filter = filter || {};
    return S.db.orders.filter(function (o) {
      if (o.payment.status !== 'confirmed' || o.status === 'cancelled') return false;
      if (filter.branchId && o.branchId !== filter.branchId) return false;
      if (filter.from && new Date(o.createdAt) < new Date(filter.from)) return false;
      if (filter.to && new Date(o.createdAt) > new Date(filter.to)) return false;
      return true;
    });
  };
  S.stats = function (filter) {
    filter = filter || {};
    var now = new Date();
    var all = S.paidOrders({ branchId: filter.branchId });
    var inRange = S.paidOrders(filter);
    var today = all.filter(function (o) { return sameDay(o.createdAt, now); });
    var month = all.filter(function (o) { var d = new Date(o.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
    var sum = function (a) { return round2(a.reduce(function (s, o) { return s + o.total; }, 0)); };
    var by = function (arr, keyFn, valFn) { var m = {}; arr.forEach(function (o) { [].concat(keyFn(o)).forEach(function (k, i) { if (k == null) return; m[k] = round2((m[k] || 0) + valFn(o, i)); }); }); return m; };
    var allBranchOrders = S.db.orders.filter(function (o) { return !filter.branchId || o.branchId === filter.branchId; });
    var products = {}, categories = {};
    inRange.forEach(function (o) {
      o.items.forEach(function (it) {
        var p = products[it.productId] || (products[it.productId] = { id: it.productId, name: it.name, qty: 0, total: 0 });
        p.qty += it.qty; p.total = round2(p.total + it.total);
        categories[it.category] = round2((categories[it.category] || 0) + it.total);
      });
    });
    var days = [];
    var span = filter.days || 14;
    for (var i = span - 1; i >= 0; i--) {
      var d = new Date(now); d.setDate(d.getDate() - i);
      var dayOrders = all.filter(function (o) { return sameDay(o.createdAt, d); });
      days.push({ date: d.toISOString(), label: d.getDate() + '/' + (d.getMonth() + 1), total: sum(dayOrders), count: dayOrders.length });
    }
    var byStatus = {};
    allBranchOrders.filter(function (o) { return !filter.from || new Date(o.createdAt) >= new Date(filter.from); }).forEach(function (o) { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
    return {
      salesToday: sum(today), ordersToday: today.length, salesMonth: sum(month), ordersMonth: month.length,
      salesRange: sum(inRange), ordersRange: inRange.length,
      avgTicket: inRange.length ? round2(sum(inRange) / inRange.length) : 0,
      pending: allBranchOrders.filter(function (o) { return o.status === 'paid' || o.status === 'received'; }).length,
      preparing: allBranchOrders.filter(function (o) { return o.status === 'preparing'; }).length,
      ready: allBranchOrders.filter(function (o) { return o.status === 'ready' || o.status === 'on_the_way'; }).length,
      deliveredToday: today.filter(function (o) { return o.status === 'delivered'; }).length,
      awaitingPayment: allBranchOrders.filter(function (o) { return o.status === 'pending_payment'; }).length,
      customers: new Set(inRange.map(function (o) { return o.customerId; })).size,
      customersTotal: S.db.customers.length,
      topProducts: Object.values(products).sort(function (a, b) { return b.qty - a.qty; }),
      byBranch: by(inRange, function (o) { return o.branchId; }, function (o) { return o.total; }),
      byCategory: categories,
      byMode: by(inRange, function (o) { return o.mode; }, function () { return 1; }),
      bySource: by(inRange, function (o) { return o.source; }, function () { return 1; }),
      byStatus: byStatus,
      paymentsConfirmed: inRange.length,
      commission: round2(inRange.reduce(function (s, o) { return s + (o.payment.commission || 0); }, 0)),
      days: days
    };
  };

  /* ---------- semilla ---------- */
  S.reset = function (silent) {
    var now = new Date();
    var db = {
      meta: { version: DATA_VERSION, seq: 0, nseq: 0, createdAt: now.toISOString(), updatedAt: now.toISOString(), webhooks: {} },
      settings: clone(D.settings), categories: clone(D.categories), optionGroups: clone(D.optionGroups), products: clone(D.products),
      branches: clone(D.branches), users: clone(D.users), promotions: D.promotions(now), coupons: D.coupons(now),
      customers: [], orders: [], notifications: [], analytics: [], session: { userId: 'u1' }
    };
    S.db = db;
    var priceLine = function (pid, qty, r) {
      var p = S.product(pid), sel = S.defaultSelection(p);
      S.groupsOf(p).forEach(function (gr) {
        if (gr.type === 'single') sel[gr.id] = gr.choices[Math.floor(r() * gr.choices.length)].id;
        else if (gr.required) sel[gr.id] = [gr.choices[Math.floor(r() * gr.choices.length)].id];
        else if (r() < 0.35) sel[gr.id] = [gr.choices[Math.floor(r() * gr.choices.length)].id];
      });
      if (sel.pearls === 'sin' && r() < 0.7) sel.pearls = 'tapioca';
      var line = S.buildLine(p, sel, qty, '', null);
      line.unit = line.unitBefore; line.total = round2(line.unit * qty);
      return line;
    };
    var h = D.history(now, priceLine);
    db.customers = h.customers.map(function (c) { c.createdAt = new Date(now.getTime() - 40 * 86400000).toISOString(); return c; });
    var todayFlow = ['delivered', 'delivered', 'ready', 'preparing', 'preparing', 'received', 'paid'];
    var notes = ['', '', 'Sin bombilla, por favor', '', 'Es para regalo', '', ''];
    var addresses = ['Calle Bolívar entre Potosí y 6 de Octubre', 'Av. del Ejército, edificio azul', 'Calle Junín #455', 'Barrio Ferroviario, calle 3'];
    h.orders.forEach(function (x, idx) {
      var c = db.customers.find(function (cc) { return cc.id === x.customerId; });
      var b = db.branches.find(function (bb) { return bb.id === x.branchId; });
      var sub = round2(x.items.reduce(function (s, it) { return s + it.total; }, 0));
      var fee = x.mode === 'delivery' ? b.deliveryFee : 0;
      var created = x.created;
      var st = x.today ? todayFlow[x.todayIndex % todayFlow.length] : (x.cancelled ? 'cancelled' : 'delivered');
      if (x.today && st === 'ready' && x.mode === 'delivery') st = 'on_the_way';
      var o = {
        id: 'MEM-' + String(x.n).padStart(4, '0'), track: code(6), createdAt: created.toISOString(), branchId: x.branchId, mode: x.mode,
        customerId: c.id, customer: { name: c.name, phone: c.phone, email: c.email, waConsent: idx % 3 !== 0, emailConsent: !!c.email },
        address: x.mode === 'delivery' ? addresses[idx % addresses.length] : '', reference: x.mode === 'delivery' ? 'Portón negro' : '',
        notes: x.today ? notes[x.todayIndex % notes.length] : '', items: x.items, subtotal: sub, promoLines: [], promoDiscount: 0, couponCode: '', couponDiscount: 0,
        deliveryFee: fee, total: round2(sub + fee), eta: x.mode === 'delivery' ? b.deliveryMin : b.prepMin, source: x.source,
        status: st, history: [],
        payment: { method: 'QR PagosYA', txId: 'PY-' + String(created.getTime()).slice(-6) + code(4), status: 'confirmed', version: 1, generatedAt: created.toISOString(), expiresAt: new Date(created.getTime() + 300000).toISOString(), confirmedAt: new Date(created.getTime() + 60000).toISOString(), attempts: [], event: 'checkout.completed', commission: round2((sub + fee) / 100) }
      };
      var t0 = created.getTime();
      var seq = S.flow(o);
      var stop = st === 'cancelled' ? 2 : seq.indexOf(st) + 1;
      var steps = st === 'cancelled' ? ['pending_payment', 'paid'] : seq.slice(0, stop);
      var gaps = x.today ? [0, 1, 3, 6, 18, 26, 40] : [0, 1, 3, 5, 15, 22, 35];
      steps.forEach(function (s2, i) {
        var at = new Date(t0 + gaps[i] * 60000);
        if (at > now) at = new Date(now.getTime() - (steps.length - i) * 30000);
        o.history.push({ status: s2, at: at.toISOString(), by: i === 0 ? 'Cliente' : i === 1 ? 'PagosYA (webhook)' : (x.branchId === 'b2' ? 'Andrea Choque' : 'Lucía Quispe'), note: i === 1 ? 'Pago confirmado mediante QR · ' + o.payment.txId : '' });
      });
      if (st === 'cancelled') o.history.push({ status: 'cancelled', at: new Date(t0 + 4 * 60000).toISOString(), by: 'Administración', note: 'Cliente solicitó cancelar' });
      o.payment.confirmedAt = o.history[1] ? o.history[1].at : o.payment.confirmedAt;
      db.orders.push(o);
      db.meta.webhooks[o.payment.txId] = o.payment.confirmedAt;
      db.meta.seq = x.n;
      if (x.today) {
        o.history.forEach(function (hh, i) { if (i > 0) dispatch(hh.status, o, null, hh.at); });
      }
    });
    db.orders.sort(function (a, b2) { return b2.createdAt < a.createdAt ? -1 : 1; });
    db.notifications.sort(function (a, b2) { return b2.at < a.at ? -1 : 1; });
    // Un envío fallido de ejemplo para demostrar el reintento
    var f = db.notifications.find(function (n) { return n.channel === 'wa_staff' && n.chat && n.chat.indexOf('branch:b2') === 0; }) || db.notifications.find(function (n) { return n.channel === 'wa_staff'; });
    if (f) { f.status = 'failed'; f.error = 'Simulado: tiempo de espera agotado con el proveedor (reintentable)'; }
    db.notifications.forEach(function (n) { n.read = true; });
    db.analytics = [];
    lsSet(KEY, db);
    if (!silent) {
      lsSet(CART, []); lsSet(MINE, []);
      try { localStorage.removeItem(PREFS); localStorage.removeItem(UTM); } catch (e) { /* nada */ }
      if (bc) bc.postMessage({ type: 'db', reason: 'reset', tab: TAB });
      emit({ type: 'db', reason: 'reset', local: true });
    }
    return db;
  };

  S.load();
})(typeof window !== 'undefined' ? window : globalThis);

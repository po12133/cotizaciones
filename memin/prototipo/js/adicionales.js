/* MEMIN ONLINE — Amplía tu plataforma: catálogo de módulos opcionales con vistas previas interactivas
   (datos simulados) y selección compartida con la cotización (localStorage 'memin:quote'). */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, icon = M.icon, PR = window.MEMIN_PRICING;
  var money = PR.money;
  var sel = PR.loadSel();
  var filter = 'all';
  var GROUP = { rewards: 'fidelizacion', tarjeta: 'fidelizacion', referidos: 'fidelizacion', regalo: 'fidelizacion', encuestas: 'fidelizacion',
    menuqr: 'local', mesa: 'local', quiosco: 'local', pos: 'local', kds: 'local',
    inventario: 'operacion', delivery: 'operacion', programados: 'operacion',
    'wa-clientes': 'marketing', carritos: 'marketing', campanas: 'marketing', app: 'crecimiento', facturacion: 'crecimiento' };
  var prods = S.db.products.filter(function (p) { return p.active && !p.soldOut && p.category !== 'combos'; });
  function P(id) { return S.product(id); }

  /* ---------- QR ilustrativo determinista (no escaneable) ---------- */
  function fakeQr(seed) {
    var n = 21, cells = '', h = 0, i;
    for (i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#1F2350"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#1F2350"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      if (rnd() > 0.52) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg class="qr-fake" viewBox="-1 -1 23 23" role="img" aria-label="Código QR ilustrativo"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#1F2350">' + cells + '</g>' + finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>';
  }
  function code(n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function hhmm(d) { return S.util.fmtTime(d); }

  /* ---------- vistas previas: { state(), view(s), act(s, name, el, root) } ---------- */
  var PV = {};

  PV['wa-clientes'] = {
    state: function () { return {}; },
    view: function () {
      var on = !!S.db.settings.modules.waClients;
      return '<div class="notice ok">' + icon('circle-check', { size: 18 }) + '<p><b>Este módulo funciona en el prototipo.</b> Al activarlo, el checkout muestra la casilla de consentimiento y cada cambio de estado genera un mensaje en el WhatsApp simulado.</p></div>' +
        '<div class="pv-grid"><div class="pv-box"><h4>' + icon('toggle-right', { size: 18 }) + 'Estado del módulo en el prototipo</h4><label class="switch"><input type="checkbox" data-act="toggle"' + (on ? ' checked' : '') + '><span class="track"></span><span>' + (on ? 'Activado' : 'Desactivado') + '</span></label>' +
        '<p class="small muted">Eventos recomendados: pago confirmado, pedido listo para recoger y pedido en camino.</p></div>' +
        '<div class="pv-box"><h4>' + icon('message-circle', { size: 18 }) + 'Mensaje de ejemplo</h4><div class="small" style="white-space:pre-wrap;background:#EFEAE2;border-radius:10px;padding:10px">' + esc(S.renderTemplate(S.db.settings.templates.waClient, { nombre_cliente: 'María', numero_pedido: 'MEM-0025', estado_pedido: 'Listo para recoger', sucursal: 'Parque de la Unión', total: '45 Bs', tiempo_estimado: '15 min', enlace_seguimiento: 'memin.bo/seguimiento' })) + '</div></div></div>' +
        '<div class="pv-row"><a class="btn secondary" href="whatsapp.html" target="_blank">' + icon('brand-whatsapp', { size: 16 }) + 'Abrir WhatsApp simulado</a><a class="btn secondary" href="admin.html#/notificaciones" target="_blank">' + icon('settings', { size: 16 }) + 'Configurar eventos y plantilla</a><a class="btn ghost" href="index.html" target="_blank">' + icon('shopping-bag', { size: 16 }) + 'Hacer un pedido de prueba</a></div>';
    },
    act: function (s, a, el) {
      if (a === 'toggle') { S.db.settings.modules.waClients = el.checked; S.save('settings:modules'); ui.toast(el.checked ? 'Módulo activado en el prototipo' : 'Módulo desactivado', 'info'); }
    }
  };

  PV.rewards = {
    state: function () { return { pts: 140, hist: [['Compra #MEM-0181', 42], ['Compra #MEM-0167', 58], ['Bono de bienvenida', 40]] }; },
    view: function (s) {
      var rw = [[100, 'Mochi gratis'], [180, 'Roll de canela gratis'], [250, 'Bubble Tea mediano gratis'], [400, 'Combo Dúo']];
      return '<div class="pv-grid"><div class="phone"><div class="ph-head"><span>MEMIN Rewards</span>' + icon('crown', { size: 18 }) + '</div>' +
        '<div class="pv-box" style="text-align:center"><small class="muted">Hola, María. Tu saldo</small><div class="pv-big">' + s.pts + '</div><small class="muted">puntos · 1 punto por cada Bs</small></div>' +
        '<ul class="pv-list">' + rw.map(function (r) { return '<li><span>' + esc(r[1]) + '<br><small class="muted">' + r[0] + ' pts</small></span><button class="btn sm" data-act="redeem" data-pts="' + r[0] + '" data-name="' + esc(r[1]) + '"' + (s.pts < r[0] ? ' disabled' : '') + '>Canjear</button></li>'; }).join('') + '</ul></div>' +
        '<div class="pv-box"><h4>' + icon('settings', { size: 18 }) + 'Panel: reglas y movimientos</h4><ul class="pv-list"><li>Acumulación<b>1 pt por Bs pagado</b></li><li>Bono de bienvenida<b>40 pts</b></li><li>Vencimiento<b>12 meses</b></li></ul>' +
        '<div class="pv-row" style="margin:10px 0"><button class="btn secondary sm" data-act="buy">' + icon('plus', { size: 14 }) + 'Simular compra de 45 Bs</button></div>' +
        '<h4>' + icon('history', { size: 18 }) + 'Historial</h4><ul class="pv-list">' + s.hist.slice(0, 6).map(function (h) { return '<li><span>' + esc(h[0]) + '</span><b style="color:' + (h[1] < 0 ? 'var(--danger)' : 'var(--ok)') + '">' + (h[1] > 0 ? '+' : '') + h[1] + '</b></li>'; }).join('') + '</ul></div></div>';
    },
    act: function (s, a, el) {
      if (a === 'buy') { s.pts += 45; s.hist.unshift(['Compra #MEM-' + (200 + s.hist.length), 45]); }
      if (a === 'redeem') { var p = +el.dataset.pts; if (s.pts >= p) { s.pts -= p; s.hist.unshift(['Canje: ' + el.dataset.name, -p]); ui.toast('Canje registrado: ' + el.dataset.name); } }
    }
  };

  PV.tarjeta = {
    state: function () { return { n: 6, used: 0 }; },
    view: function (s) {
      var st = ''; for (var i = 1; i <= 10; i++) st += '<span class="stamp' + (i === 10 ? ' gift' : '') + (i <= s.n ? ' on' : '') + '">' + icon(i === 10 ? 'gift' : 'cup-soda', { size: 18 }) + '</span>';
      return '<div class="pv-grid"><div class="phone"><div class="ph-head"><span>Mi tarjeta MEMIN</span>' + icon('badge-check', { size: 18 }) + '</div>' +
        '<p class="small" style="margin:0">Compra 9 bebidas y la <b>décima es gratis</b>.</p><div class="stamps">' + st + '</div>' +
        '<div class="bar"><i style="width:' + Math.min(100, s.n * 10) + '%"></i></div><p class="small muted" style="margin:0">' + (s.n >= 9 ? '¡Tu próxima bebida es gratis!' : 'Te faltan ' + (9 - s.n) + ' sellos para tu bebida gratis.') + '</p>' +
        '<p class="tiny muted" style="margin-top:auto">Recompensas canjeadas: ' + s.used + '</p></div>' +
        '<div class="pv-box"><h4>' + icon('store', { size: 18 }) + 'Vista del personal</h4><p class="small muted">El sello se registra automáticamente con cada bebida pagada en la plataforma.</p>' +
        '<div class="pv-row"><button class="btn sm" data-act="stamp"' + (s.n >= 9 ? ' disabled' : '') + '>' + icon('plus', { size: 14 }) + 'Registrar bebida</button><button class="btn sm secondary" data-act="claim"' + (s.n >= 9 ? '' : ' disabled') + '>' + icon('gift', { size: 14 }) + 'Validar bebida gratis</button></div>' +
        '<div class="notice" style="margin-top:12px">' + icon('info', { size: 16 }) + '<p>Alternativa simplificada a MEMIN Rewards: si se contratan ambos, solo se cobra Rewards.</p></div></div></div>';
    },
    act: function (s, a) {
      if (a === 'stamp' && s.n < 9) s.n++;
      if (a === 'claim' && s.n >= 9) { s.n = 0; s.used++; ui.toast('Bebida gratis validada. La tarjeta vuelve a empezar.'); }
    }
  };

  PV.referidos = {
    state: function () { return { code: 'MARIA-' + code(4), list: [['Jorge T.', 'Compró', 'Cupón de 10 Bs ganado'], ['Lucía P.', 'Registrada', 'Pendiente de primera compra']] }; },
    view: function (s) {
      var link = 'memin.bo/r/' + s.code;
      return '<div class="pv-grid"><div class="phone"><div class="ph-head"><span>Invita y gana</span>' + icon('user-plus', { size: 18 }) + '</div>' +
        '<p class="small" style="margin:0">Tu amigo recibe <b>10% en su primer pedido</b> y tú un <b>cupón de 10 Bs</b> cuando compre.</p>' +
        '<div class="pv-box" style="text-align:center"><small class="muted">Tu código</small><div class="pv-big" style="font-size:1.4rem">' + esc(s.code) + '</div><small class="muted">' + esc(link) + '</small></div>' +
        '<button class="btn" data-act="copy">' + icon('copy', { size: 16 }) + 'Copiar enlace</button><button class="btn secondary" data-act="friend">' + icon('user-plus', { size: 16 }) + 'Simular compra de un amigo</button></div>' +
        '<div class="pv-box"><h4>' + icon('users', { size: 18 }) + 'Tus referidos</h4><ul class="pv-list">' + s.list.map(function (r) { return '<li><span><b>' + esc(r[0]) + '</b><br><small class="muted">' + esc(r[2]) + '</small></span><span class="badge ' + (r[1] === 'Compró' ? 'ok' : 'muted') + '">' + r[1] + '</span></li>'; }).join('') + '</ul>' +
        '<p class="small muted">El beneficio se entrega solo cuando el amigo completa y paga su primer pedido.</p></div></div>';
    },
    act: function (s, a) {
      if (a === 'copy') ui.copy('https://memin.bo/r/' + s.code, 'Enlace de referido copiado (demostración)');
      if (a === 'friend') { var names = ['Andrés A.', 'Carla M.', 'Diego F.', 'Paola V.', 'Rodrigo P.']; s.list.unshift([names[s.list.length % names.length], 'Compró', 'Cupón de 10 Bs ganado']); ui.toast('Nuevo referido con compra: cupón generado'); }
    }
  };

  PV.regalo = {
    state: function () { return { amount: 100, to: 'Valeria', from: 'Andrés', cards: {}, last: null, check: '' }; },
    view: function (s) {
      var c = s.last ? s.cards[s.last] : null;
      var chk = s.check ? s.cards[s.check.toUpperCase()] : null;
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('gift', { size: 18 }) + 'Comprar tarjeta de regalo</h4>' +
        '<div class="pv-row" role="group" aria-label="Monto">' + [50, 100, 150].map(function (v) { return '<button class="chip" data-act="amount" data-v="' + v + '" aria-pressed="' + (s.amount === v) + '">' + v + ' Bs</button>'; }).join('') + '</div>' +
        '<div class="field" style="margin-top:10px"><label for="gf-to">Para</label><input class="input" id="gf-to" value="' + esc(s.to) + '"></div><div class="field"><label for="gf-from">De</label><input class="input" id="gf-from" value="' + esc(s.from) + '"></div>' +
        '<button class="btn" data-act="buy">' + icon('qr-code', { size: 16 }) + 'Pagar ' + s.amount + ' Bs con QR (simulado)</button></div>' +
        '<div class="pv-box">' + (c ? '<div class="giftcard"><div class="row" style="justify-content:space-between"><b>MEMIN · Regalo</b>' + icon('gift', { size: 22 }) + '</div><div><div style="font-family:var(--font-display);font-size:2rem">' + money(c.balance) + '</div><small>Para ' + esc(c.to) + ', de ' + esc(c.from) + ' · vence ' + esc(c.exp) + '</small></div><span class="code">' + esc(c.code) + '</span></div>' : '<p class="muted small">Genera una tarjeta para verla aquí.</p>') +
        '<h4 style="margin-top:14px">' + icon('scan-line', { size: 18 }) + 'Validar en caja</h4><div class="pv-row"><input class="input" id="gf-code" placeholder="Código" value="' + esc(s.check) + '"><button class="btn sm secondary" data-act="check">Validar</button></div>' +
        (s.check ? (chk ? '<p class="small" style="color:var(--ok)">Válida · saldo ' + money(chk.balance) + '</p><button class="btn sm" data-act="use"' + (chk.balance < 24 ? ' disabled' : '') + '>Usar 24 Bs (1 Galaxia)</button><ul class="pv-list" style="margin-top:8px">' + chk.uses.map(function (u) { return '<li><span>' + esc(u[0]) + '</span><b>-' + money(u[1]) + '</b></li>'; }).join('') + '</ul>' : '<p class="small" style="color:var(--danger)">Código no encontrado.</p>') : '') + '</div></div>';
    },
    act: function (s, a, el, root) {
      if (a === 'amount') s.amount = +el.dataset.v;
      s.to = (root.querySelector('#gf-to') || {}).value || s.to; s.from = (root.querySelector('#gf-from') || {}).value || s.from;
      if (a === 'buy') { var k = 'GIFT-' + code(4) + '-' + code(4), d = new Date(); d.setMonth(d.getMonth() + 6); s.cards[k] = { code: k, balance: s.amount, to: s.to, from: s.from, exp: S.util.fmtDate(d), uses: [] }; s.last = k; s.check = k; ui.toast('Tarjeta generada: ' + k); }
      if (a === 'check') s.check = (root.querySelector('#gf-code').value || '').trim();
      if (a === 'use') { var c = s.cards[s.check.toUpperCase()]; if (c && c.balance >= 24) { c.balance -= 24; c.uses.unshift(['Pedido en caja ' + hhmm(new Date()), 24]); } }
    }
  };

  PV.kds = {
    state: function () {
      var t = Date.now();
      return { list: [
        { id: '0201', st: 'frias', items: '2× Bubble Tea de Maracuyá', at: t - 9 * 60000, eta: 8, prio: false },
        { id: '0202', st: 'frias', items: '1× Galaxia · 1× Fruit Tea Durazno', at: t - 4 * 60000, eta: 8, prio: false },
        { id: '0203', st: 'calientes', items: '1× Milk Tea Caliente', at: t - 6 * 60000, eta: 6, prio: false },
        { id: '0204', st: 'rolls', items: '2× Roll de Canela · tibio', at: t - 2 * 60000, eta: 10, prio: false },
        { id: '0205', st: 'frias', items: '1× Taro Bubble Tea', at: t - 1 * 60000, eta: 8, prio: false }
      ], done: [] };
    },
    view: function (s) {
      var ST = [['frias', 'Bebidas frías'], ['calientes', 'Bebidas calientes'], ['rolls', 'Rolls y postres']];
      var avg = s.done.length ? Math.round(s.done.reduce(function (a, d) { return a + d; }, 0) / s.done.length) : 0;
      return '<div class="notice">' + icon('info', { size: 16 }) + '<p>El panel operativo incluido ya recibe pedidos, alerta y cambia estados. El KDS agrega <b>estaciones</b>, <b>prioridades</b>, <b>indicadores de demora</b> y <b>métricas de preparación</b>.</p></div>' +
        '<div class="stations">' + ST.map(function (x) {
          var l = s.list.filter(function (o) { return o.st === x[0]; }).sort(function (a, b) { return (b.prio - a.prio) || (a.at - b.at); });
          return '<div class="station"><h5><span>' + x[1] + '</span><span>' + l.length + '</span></h5>' + l.map(function (o) {
            var m = Math.floor((Date.now() - o.at) / 60000), cls = m > o.eta ? 'late' : (m > o.eta * 0.7 ? 'warn' : '');
            return '<div class="kds-t ' + cls + (o.prio ? ' prio' : '') + '"><div class="row"><b>#' + o.id + '</b><span>' + m + ' min</span></div><div>' + esc(o.items) + '</div><div class="row" style="margin-top:6px"><button class="btn sm secondary" data-act="prio" data-id="' + o.id + '">' + (o.prio ? 'Quitar prioridad' : 'Priorizar') + '</button><button class="btn sm" data-act="done" data-id="' + o.id + '">Listo</button></div></div>';
          }).join('') + '</div>';
        }).join('') + '</div>' +
        '<div class="pv-row small"><span class="badge muted">Pedidos listos: ' + s.done.length + '</span><span class="badge info">Tiempo promedio: ' + (avg ? avg + ' min' : '—') + '</span><span class="badge danger">Con demora: ' + s.list.filter(function (o) { return (Date.now() - o.at) / 60000 > o.eta; }).length + '</span></div>';
    },
    act: function (s, a, el) {
      var o = s.list.find(function (x) { return x.id === el.dataset.id; }); if (!o) return;
      if (a === 'prio') o.prio = !o.prio;
      if (a === 'done') { s.done.push(Math.max(1, Math.round((Date.now() - o.at) / 60000))); s.list.splice(s.list.indexOf(o), 1); }
    }
  };

  PV.menuqr = {
    state: function () { return { t: 4 }; },
    view: function (s) {
      var b = ''; for (var i = 1; i <= 8; i++) b += '<button data-act="table" data-t="' + i + '" aria-pressed="' + (s.t === i) + '">Mesa ' + i + '</button>';
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('qr-code', { size: 18 }) + 'QR por mesa · Parque de la Unión</h4><div class="tables">' + b + '</div>' +
        '<div style="text-align:center;margin-top:14px">' + fakeQr('mesa-' + s.t) + '<p class="small muted" style="margin:6px 0 0">memin.bo/menu?sucursal=parque&mesa=' + s.t + '</p><button class="btn sm secondary" data-act="print" style="margin-top:8px">' + icon('printer', { size: 14 }) + 'Descargar para imprimir</button></div></div>' +
        '<div class="phone"><div class="ph-head"><span>Menú · Mesa ' + s.t + '</span>' + icon('scan-qr-code', { size: 18 }) + '</div><ul class="pv-list">' + prods.slice(0, 7).map(function (p) { return '<li><span>' + esc(p.name) + '</span><b>' + money(p.price) + '</b></li>'; }).join('') + '</ul>' +
        '<p class="tiny muted" style="margin-top:auto">Solo lectura. Para pedir y pagar desde la mesa se requiere el módulo «Pedidos desde la mesa», que ya incluye este menú.</p></div></div>';
    },
    act: function (s, a, el) { if (a === 'table') s.t = +el.dataset.t; if (a === 'print') ui.toast('En el sistema definitivo se descarga un PDF con los QR de todas las mesas', 'info'); }
  };

  PV.mesa = {
    state: function () { return { t: 3, cart: {}, step: 'menu', num: '' }; },
    view: function (s) {
      var items = Object.keys(s.cart), total = items.reduce(function (a, id) { return a + P(id).price * s.cart[id]; }, 0);
      var body;
      if (s.step === 'menu') body = '<ul class="pv-list">' + prods.slice(0, 6).map(function (p) { return '<li><span>' + esc(p.name) + '<br><small class="muted">' + money(p.price) + '</small></span><button class="btn sm icon" data-act="add" data-id="' + p.id + '" aria-label="Agregar ' + esc(p.name) + '">' + icon('plus', { size: 16 }) + '</button></li>'; }).join('') + '</ul>' +
        '<button class="btn" data-act="pay"' + (items.length ? '' : ' disabled') + ' style="margin-top:auto">' + icon('qr-code', { size: 16 }) + 'Pedir y pagar ' + money(total) + '</button>';
      else if (s.step === 'pay') body = '<div style="text-align:center">' + fakeQr('pago-mesa-' + s.t + total) + '<p class="small">Escanea con tu banco · ' + money(total) + '</p></div><button class="btn" data-act="paid">' + icon('circle-check', { size: 16 }) + 'Simular pago confirmado</button>';
      else body = '<div style="text-align:center;margin:auto 0"><span style="color:var(--ok)">' + icon('circle-check', { size: 48 }) + '</span><p><b>Pedido #' + s.num + ' enviado</b><br><span class="small muted">Te lo llevamos a la mesa ' + s.t + '. Estado: en preparación.</span></p><button class="btn secondary sm" data-act="again">Nuevo pedido</button></div>';
      return '<div class="pv-grid"><div class="phone"><div class="ph-head"><span>Mesa ' + s.t + ' · Parque de la Unión</span>' + icon('scan-qr-code', { size: 18 }) + '</div>' + body + '</div>' +
        '<div class="pv-box"><h4>' + icon('list-checks', { size: 18 }) + 'Cómo funciona</h4><ol class="small" style="padding-left:18px;margin:0"><li>El cliente escanea el QR de su mesa.</li><li>Elige y personaliza sus bebidas.</li><li>Paga con QR por el monto exacto.</li><li>El pedido llega al panel operativo con el número de mesa.</li><li>El cliente ve el estado desde su celular.</li></ol>' +
        '<div class="notice" style="margin-top:12px">' + icon('info', { size: 16 }) + '<p>Incluye el Menú QR por mesa: no se cobran ambos módulos.</p></div></div></div>';
    },
    act: function (s, a, el) {
      if (a === 'add') { s.cart[el.dataset.id] = (s.cart[el.dataset.id] || 0) + 1; ui.toast(P(el.dataset.id).name + ' agregado'); }
      if (a === 'pay') s.step = 'pay';
      if (a === 'paid') { s.step = 'ok'; s.num = 'M' + s.t + '-' + code(3); }
      if (a === 'again') { s.step = 'menu'; s.cart = {}; }
    }
  };

  PV.quiosco = {
    state: function () { return { cart: [], num: 0 }; },
    view: function (s) {
      var total = s.cart.reduce(function (a, id) { return a + P(id).price; }, 0);
      return '<div class="kiosk"><div><p style="margin:0 0 8px;font-family:var(--font-display);font-size:1.3rem">Toca para pedir</p><div class="prods">' + prods.slice(0, 8).map(function (p) { return '<button data-act="add" data-id="' + p.id + '"><img src="' + esc(p.img) + '" alt="">' + esc(p.name) + '<br><span style="color:var(--blue)">' + money(p.price) + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="cartk"><b>Tu pedido</b>' + (s.cart.length ? s.cart.map(function (id, i) { return '<div class="row" style="justify-content:space-between"><span>' + esc(P(id).name) + '</span><button class="btn sm ghost icon" data-act="rm" data-i="' + i + '" aria-label="Quitar" style="color:#fff">' + icon('x', { size: 14 }) + '</button></div>'; }).join('') : '<span style="color:#A9ACD0">Vacío</span>') +
        '<div class="tot">' + money(total) + '</div><button class="btn" data-act="pay"' + (s.cart.length ? '' : ' disabled') + '>' + icon('qr-code', { size: 16 }) + 'Pagar con QR</button>' +
        (s.num ? '<div style="background:#fff;color:var(--ink);border-radius:12px;padding:10px;text-align:center"><small>Tu número</small><div style="font-family:var(--font-display);font-size:2rem">' + s.num + '</div><small>Te llamaremos en pantalla</small></div>' : '') + '</div></div>' +
        '<p class="small muted">Incluye catálogo, personalización, carrito, pago QR, confirmación y número de pedido. No incluye hardware.</p>';
    },
    act: function (s, a, el) {
      if (a === 'add') s.cart.push(el.dataset.id);
      if (a === 'rm') s.cart.splice(+el.dataset.i, 1);
      if (a === 'pay') { s.num = 100 + Math.floor(Math.random() * 800); s.cart = []; ui.toast('Pago simulado confirmado'); }
    }
  };

  PV.pos = {
    state: function () { return { open: true, cart: [], sales: [], cashStart: 200 }; },
    view: function (s) {
      var total = s.cart.reduce(function (a, id) { return a + P(id).price; }, 0);
      var cash = s.sales.filter(function (x) { return x.m === 'efectivo'; }).reduce(function (a, x) { return a + x.t; }, 0);
      var qr = s.sales.filter(function (x) { return x.m === 'qr'; }).reduce(function (a, x) { return a + x.t; }, 0);
      if (!s.open) return '<div class="pv-box"><h4>' + icon('lock', { size: 18 }) + 'Caja cerrada · reporte</h4><ul class="pv-list"><li>Fondo inicial<b>' + money(s.cashStart) + '</b></li><li>Ventas en efectivo<b>' + money(cash) + '</b></li><li>Ventas con QR<b>' + money(qr) + '</b></li><li>Efectivo esperado en caja<b>' + money(s.cashStart + cash) + '</b></li><li>Tickets<b>' + s.sales.length + '</b></li></ul><button class="btn" data-act="reopen" style="margin-top:10px">Abrir nueva caja</button></div>';
      return '<div class="pos"><div><div class="pv-row" style="margin-bottom:8px"><span class="badge ok">Caja abierta · Diego F.</span><span class="badge muted">Fondo ' + money(s.cashStart) + '</span></div><div class="keys">' + prods.slice(0, 12).map(function (p) { return '<button data-act="add" data-id="' + p.id + '">' + esc(p.name) + '<small>' + money(p.price) + '</small></button>'; }).join('') + '</div></div>' +
        '<div class="ticket-pos"><b>Ticket de venta</b><small class="muted">Comprobante no fiscal</small>' + (s.cart.length ? s.cart.map(function (id) { return '<div class="row" style="justify-content:space-between"><span>' + esc(P(id).name) + '</span><span>' + money(P(id).price) + '</span></div>'; }).join('') : '<span class="muted">Sin productos</span>') +
        '<div class="row" style="justify-content:space-between;border-top:1px dashed #B9B49A;padding-top:6px"><b>Total</b><b>' + money(total) + '</b></div>' +
        '<div class="pv-row"><button class="btn sm" data-act="sell" data-m="efectivo"' + (s.cart.length ? '' : ' disabled') + '>' + icon('banknote', { size: 14 }) + 'Efectivo</button><button class="btn sm" data-act="sell" data-m="qr"' + (s.cart.length ? '' : ' disabled') + '>' + icon('qr-code', { size: 14 }) + 'QR</button></div>' +
        '<small class="muted">Ventas del turno: ' + s.sales.length + ' · ' + money(cash + qr) + '</small><button class="btn sm secondary" data-act="close">' + icon('lock', { size: 14 }) + 'Cerrar caja</button></div></div>' +
        '<p class="small muted">No incluye facturación electrónica (módulo aparte).</p>';
    },
    act: function (s, a, el) {
      if (a === 'add') s.cart.push(el.dataset.id);
      if (a === 'sell') { var t = s.cart.reduce(function (x, id) { return x + P(id).price; }, 0); s.sales.push({ t: t, m: el.dataset.m }); s.cart = []; ui.toast('Venta registrada: ' + money(t)); }
      if (a === 'close') s.open = false;
      if (a === 'reopen') { s.open = true; s.sales = []; s.cart = []; }
    }
  };

  PV.inventario = {
    state: function () {
      return { stock: { tapioca: [3200, 5000, 'g'], te: [1800, 3000, 'g'], leche: [6, 20, 'L'], maracuya: [1.2, 6, 'kg'], perlas: [900, 4000, 'g'], vasos: [140, 500, 'u'] }, mov: [] };
    },
    view: function (s) {
      var N = { tapioca: 'Tapioca', te: 'Té verde', leche: 'Leche', maracuya: 'Pulpa de maracuyá', perlas: 'Perlas explosivas', vasos: 'Vasos 700 ml' };
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('boxes', { size: 18 }) + 'Stock · Parque de la Unión</h4><ul class="pv-list">' + Object.keys(s.stock).map(function (k) {
        var v = s.stock[k], pct = Math.max(0, Math.min(100, v[0] / v[1] * 100)), cls = pct < 25 ? 'low' : pct < 50 ? 'mid' : '';
        return '<li style="display:block"><div class="row" style="justify-content:space-between"><span>' + N[k] + (cls === 'low' ? ' <span class="badge danger">Stock bajo</span>' : '') + '</span><b>' + (Math.round(v[0] * 100) / 100) + ' ' + v[2] + '</b></div><div class="bar ' + cls + '"><i style="width:' + pct + '%"></i></div></li>';
      }).join('') + '</ul></div>' +
        '<div class="pv-box"><h4>' + icon('clipboard-list', { size: 18 }) + 'Receta · Bubble Tea de Maracuyá (grande)</h4><ul class="pv-list"><li>Té verde<b>12 g</b></li><li>Pulpa de maracuyá<b>0,08 kg</b></li><li>Perlas explosivas<b>60 g</b></li><li>Vaso 700 ml<b>1 u</b></li><li>Costo estimado<b>6,40 Bs</b></li></ul>' +
        '<div class="pv-row" style="margin-top:10px"><button class="btn sm" data-act="sell">' + icon('shopping-bag', { size: 14 }) + 'Vender 5 bebidas</button><button class="btn sm secondary" data-act="in">' + icon('plus', { size: 14 }) + 'Ingreso de maracuyá (+3 kg)</button><button class="btn sm ghost" data-act="waste">Registrar merma</button></div>' +
        (s.mov.length ? '<ul class="pv-list" style="margin-top:10px">' + s.mov.slice(0, 4).map(function (m) { return '<li><span>' + esc(m[0]) + '</span><small class="muted">' + m[1] + '</small></li>'; }).join('') + '</ul>' : '') + '<p class="tiny muted">Costos y cantidades de ejemplo.</p></div></div>';
    },
    act: function (s, a) {
      var t = hhmm(new Date());
      if (a === 'sell') { s.stock.te[0] -= 60; s.stock.maracuya[0] = Math.max(0, s.stock.maracuya[0] - 0.4); s.stock.perlas[0] -= 300; s.stock.vasos[0] -= 5; s.mov.unshift(['Venta automática: 5 Bubble Tea de Maracuyá', t]); }
      if (a === 'in') { s.stock.maracuya[0] += 3; s.mov.unshift(['Entrada: 3 kg de pulpa de maracuyá', t]); }
      if (a === 'waste') { s.stock.leche[0] = Math.max(0, s.stock.leche[0] - 1); s.mov.unshift(['Merma: 1 L de leche vencida', t]); }
    }
  };

  PV.delivery = {
    state: function () { return { orders: [['0211', 'Calle Bolívar y 6 de Octubre', 'centro', ''], ['0212', 'Av. Dehene, cerca del estadio', 'norte', ''], ['0213', 'Barrio Ferroviario', 'sur', 'Raúl']], riders: ['Raúl', 'Wilma', 'Javier'] }; },
    view: function (s) {
      var Z = { centro: ['Centro', 7, '#3D4498', 50, 50, 90], norte: ['Norte', 10, '#B8478F', 50, 18, 70], sur: ['Sur', 12, '#1D7A4D', 50, 85, 70] };
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('map', { size: 18 }) + 'Zonas de cobertura</h4><div class="mapfake">' + Object.keys(Z).map(function (k) { var z = Z[k]; return '<span class="z" style="background:' + z[2] + ';left:calc(' + z[3] + '% - ' + z[5] + 'px);top:calc(' + z[4] + '% - ' + z[5] + 'px);width:' + z[5] * 2 + 'px;height:' + z[5] * 2 + 'px"></span>'; }).join('') + '<span class="st" style="left:50%;top:50%">MEMIN</span></div>' +
        '<ul class="pv-list" style="margin-top:8px">' + Object.keys(Z).map(function (k) { return '<li><span class="zone"><span class="sw" style="background:' + Z[k][2] + '"></span>' + Z[k][0] + '</span><b>' + money(Z[k][1]) + '</b></li>'; }).join('') + '</ul><p class="tiny muted">Mapa ilustrativo. No incluye GPS en tiempo real ni APIs de mapas.</p></div>' +
        '<div class="pv-box"><h4>' + icon('bike', { size: 18 }) + 'Asignación de repartos</h4><ul class="pv-list">' + s.orders.map(function (o, i) {
          return '<li style="display:block"><div class="row" style="justify-content:space-between"><b>#' + o[0] + '</b><span class="badge" style="background:' + Z[o[2]][2] + ';color:#fff">' + Z[o[2]][0] + ' · ' + money(Z[o[2]][1]) + '</span></div><small class="muted">' + esc(o[1]) + '</small><div class="pv-row" style="margin-top:6px"><label class="sr-only" for="rd-' + i + '">Repartidor</label><select class="input" id="rd-' + i + '" data-i="' + i + '"><option value="">Sin asignar</option>' + s.riders.map(function (r) { return '<option' + (o[3] === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>' + (o[3] ? '<span class="badge ok">En camino</span>' : '<span class="badge warn">Pendiente</span>') + '</div></li>';
        }).join('') + '</ul>' +
        '<p class="small muted">Repartos hoy: Raúl 4 · Wilma 3 · Javier 2</p></div></div>';
    },
    change: function (s, el) { if (el.dataset.i != null) { s.orders[+el.dataset.i][3] = el.value; if (el.value) ui.toast('Pedido asignado a ' + el.value); } }
  };

  PV.programados = {
    state: function () { var d = new Date(); d.setDate(d.getDate() + 1); return { day: d.toISOString().slice(0, 10), slot: '', booked: { '16:00': 5, '16:30': 3, '17:00': 6 }, ok: '' }; },
    view: function (s) {
      var cap = 6, slots = ['15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30'], blocked = { '18:30': 1 };
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('calendar-clock', { size: 18 }) + '¿Cuándo quieres tu pedido?</h4><div class="field"><label for="pg-day">Fecha</label><input class="input" type="date" id="pg-day" value="' + s.day + '"></div>' +
        '<div class="slots">' + slots.map(function (t) { var n = s.booked[t] || 0, full = n >= cap || blocked[t]; return '<button data-act="slot" data-t="' + t + '"' + (full ? ' disabled' : '') + ' aria-pressed="' + (s.slot === t) + '">' + t + '<small>' + (blocked[t] ? 'Bloqueado' : full ? 'Completo' : (cap - n) + ' cupos') + '</small></button>'; }).join('') + '</div>' +
        '<button class="btn" data-act="book" style="margin-top:12px"' + (s.slot ? '' : ' disabled') + '>' + icon('check', { size: 16 }) + 'Programar recojo' + (s.slot ? ' a las ' + s.slot : '') + '</button>' + (s.ok ? '<p class="small" style="color:var(--ok)">' + esc(s.ok) + '</p>' : '') + '</div>' +
        '<div class="pv-box"><h4>' + icon('calendar', { size: 18 }) + 'Calendario administrativo</h4><ul class="pv-list">' + slots.map(function (t) { var n = s.booked[t] || 0; return '<li><span>' + t + '</span><span style="flex:1;margin:0 10px"><span class="bar ' + (n >= cap ? 'low' : n >= 4 ? 'mid' : '') + '" style="display:block"><i style="width:' + (n / cap * 100) + '%"></i></span></span><small>' + (blocked[t] ? 'Bloqueado' : n + '/' + cap) + '</small></li>'; }).join('') + '</ul><p class="tiny muted">Límite de ' + cap + ' pedidos por franja de 30 minutos (configurable).</p></div></div>';
    },
    act: function (s, a, el, root) {
      s.day = root.querySelector('#pg-day').value || s.day;
      if (a === 'slot') s.slot = el.dataset.t;
      if (a === 'book' && s.slot) { s.booked[s.slot] = (s.booked[s.slot] || 0) + 1; s.ok = 'Pedido programado para el ' + S.util.fmtDate(s.day + 'T12:00:00') + ' a las ' + s.slot + '.'; s.slot = ''; }
    }
  };

  PV.encuestas = {
    state: function () { return { r: { prod: 0, aten: 0, tiempo: 0, exp: 0 }, sent: false, stats: [4.6, 4.8, 4.1, 4.5] }; },
    view: function (s) {
      var Q = [['prod', 'Productos'], ['aten', 'Atención'], ['tiempo', 'Tiempo de preparación'], ['exp', 'Experiencia general']];
      return '<div class="pv-grid"><div class="phone"><div class="ph-head"><span>¿Cómo estuvo tu pedido?</span>' + icon('smile', { size: 18 }) + '</div>' + (s.sent ? '<div style="text-align:center;margin:auto 0"><span style="color:var(--ok)">' + icon('circle-check', { size: 44 }) + '</span><p><b>¡Gracias por tu opinión!</b></p><button class="btn sm secondary" data-act="again">Responder otra</button></div>' :
        Q.map(function (q) { return '<div><small><b>' + q[1] + '</b></small><div class="stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-act="rate" data-q="' + q[0] + '" data-n="' + n + '" class="' + (s.r[q[0]] >= n ? 'on' : '') + '" aria-label="' + n + ' estrellas">' + icon('star', { size: 24 }) + '</button>'; }).join('') + '</div></div>'; }).join('') +
        '<button class="btn" data-act="send" style="margin-top:auto"' + (s.r.exp ? '' : ' disabled') + '>Enviar</button>') + '</div>' +
        '<div class="pv-box"><h4>' + icon('chart-column', { size: 18 }) + 'Estadísticas · últimos 30 días</h4><ul class="pv-list">' + Q.map(function (q, i) { return '<li style="display:block"><div class="row" style="justify-content:space-between"><span>' + q[1] + '</span><b>' + s.stats[i].toFixed(1).replace('.', ',') + ' / 5</b></div><div class="bar ' + (s.stats[i] < 4.2 ? 'mid' : '') + '"><i style="width:' + s.stats[i] / 5 * 100 + '%"></i></div></li>'; }).join('') + '</ul><p class="small muted">El tiempo de preparación es el punto a mejorar (datos de ejemplo).</p></div></div>';
    },
    act: function (s, a, el) {
      if (a === 'rate') s.r[el.dataset.q] = +el.dataset.n;
      if (a === 'send') { var k = ['prod', 'aten', 'tiempo', 'exp']; s.stats = s.stats.map(function (v, i) { return s.r[k[i]] ? (v * 40 + s.r[k[i]]) / 41 : v; }); s.sent = true; }
      if (a === 'again') { s.sent = false; s.r = { prod: 0, aten: 0, tiempo: 0, exp: 0 }; }
    }
  };

  PV.carritos = {
    state: function () { return { list: [['Paola V.', 'paola@ejemplo.bo', 'Galaxia + Roll de Nutella', 40, 'hace 2 h', ''], ['Rodrigo P.', 'rodrigo@ejemplo.bo', '2× Taro Bubble Tea', 40, 'hace 5 h', ''], ['Sofía R.', '', 'Mochi Box x4', 36, 'hace 1 día', 'Sin consentimiento']] }; },
    view: function (s) {
      return '<div class="pv-box"><h4>' + icon('shopping-cart', { size: 18 }) + 'Carritos abandonados</h4><ul class="pv-list">' + s.list.map(function (c, i) {
        return '<li><span><b>' + esc(c[0]) + '</b> · ' + money(c[3]) + '<br><small class="muted">' + esc(c[2]) + ' · ' + c[4] + '</small></span>' + (c[5] ? '<span class="badge ' + (c[5] === 'Recordatorio enviado' ? 'ok' : 'muted') + '">' + c[5] + '</span>' : '<button class="btn sm" data-act="send" data-i="' + i + '">' + icon('mail', { size: 14 }) + 'Enviar recordatorio</button>') + '</li>';
      }).join('') + '</ul></div>' +
        '<div class="notice">' + icon('info', { size: 16 }) + '<p>Solo se contacta a clientes que dejaron sus datos y aceptaron recibir comunicaciones. El recordatorio por WhatsApp requiere el módulo de WhatsApp a clientes y cumplir las políticas de Meta.</p></div>';
    },
    act: function (s, a, el) { if (a === 'send') { var c = s.list[+el.dataset.i]; c[5] = 'Recordatorio enviado'; ui.toast('Correo de recordatorio enviado a ' + c[0] + ' (simulado)'); } }
  };

  PV.campanas = {
    state: function () { return { seg: 'frecuentes', when: 'ahora', sent: [] }; },
    view: function (s) {
      var SEG = { frecuentes: ['Clientes frecuentes (3+ pedidos)', 86], inactivos: ['Sin pedidos en 30 días', 142], parque: ['Clientes de Parque de la Unión', 211] };
      return '<div class="pv-grid"><div class="pv-box"><h4>' + icon('megaphone', { size: 18 }) + 'Nueva campaña</h4><div class="field"><label for="cp-seg">Segmento</label><select class="input" id="cp-seg">' + Object.keys(SEG).map(function (k) { return '<option value="' + k + '"' + (s.seg === k ? ' selected' : '') + '>' + SEG[k][0] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="cp-when">Envío</label><select class="input" id="cp-when"><option value="ahora"' + (s.when === 'ahora' ? ' selected' : '') + '>Enviar ahora</option><option value="viernes"' + (s.when === 'viernes' ? ' selected' : '') + '>Programar: viernes 16:00</option></select></div>' +
        '<p class="small">Destinatarios con consentimiento: <b>' + SEG[s.seg][1] + '</b> · excluidos por baja: <b>7</b></p><button class="btn" data-act="send">' + icon('send', { size: 16 }) + (s.when === 'ahora' ? 'Enviar campaña (simulado)' : 'Programar campaña') + '</button></div>' +
        '<div class="pv-box"><h4>' + icon('message-circle', { size: 18 }) + 'Plantilla de marketing aprobada</h4><div class="small" style="white-space:pre-wrap;background:#EFEAE2;border-radius:10px;padding:10px">Hola {{nombre}}, este viernes tenemos 2x1 en Fruit Tea en todas las sucursales MEMIN. Pide en memin.bo\n\nResponde BAJA para no recibir promociones.</div>' +
        (s.sent.length ? '<ul class="pv-list" style="margin-top:10px">' + s.sent.map(function (c) { return '<li><span>' + esc(c[0]) + '</span><small>' + esc(c[1]) + '</small></li>'; }).join('') + '</ul>' : '') + '<p class="tiny muted">Los mensajes de marketing tienen costo por mensaje según Meta. No incluye chatbot.</p></div></div>';
    },
    change: function (s, el) { if (el.id === 'cp-seg') s.seg = el.value; if (el.id === 'cp-when') s.when = el.value; },
    act: function (s, a) { if (a === 'send') { s.sent.unshift([{ frecuentes: 'Clientes frecuentes', inactivos: 'Inactivos 30 días', parque: 'Parque de la Unión' }[s.seg], s.when === 'ahora' ? 'Enviada ' + hhmm(new Date()) : 'Programada viernes 16:00']); ui.toast('Campaña registrada (no se envía nada real)'); } }
  };

  PV.app = {
    state: function () { return {}; },
    view: function () {
      return '<div class="pv-grid"><div class="phone" style="background:#fff"><div class="ph-head"><img src="../recursos/logos/memin-provisional.svg" alt="MEMIN" width="90" height="30">' + icon('bell', { size: 18 }) + '</div><img src="../recursos/banners/hero.svg" alt="" style="border-radius:14px"><div class="row" style="gap:6px">' + prods.slice(0, 3).map(function (p) { return '<img src="' + esc(p.img) + '" alt="" width="70" height="70" style="border-radius:12px;background:var(--cream)">'; }).join('') + '</div><p class="tiny muted" style="margin-top:auto">Vista ilustrativa. El alcance inicial de la app se define en una cotización específica.</p></div>' +
        '<div class="pv-box"><h4>' + icon('smartphone', { size: 18 }) + 'Qué considerar</h4><ul class="pv-list"><li>Precio de referencia<b>desde 4.500 Bs</b></li><li>Plataformas<b>Android e iOS</b></li><li>Cuentas de desarrollador<b>No incluidas</b></li><li>Publicación en tiendas<b>No incluida</b></li></ul><p class="small muted">La tienda web ya funciona como PWA instalable desde el navegador, sin necesidad de app nativa.</p></div></div>';
    }
  };

  PV.facturacion = {
    state: function () { return {}; },
    view: function () {
      return '<div class="notice warn">' + icon('triangle-alert', { size: 16 }) + '<p>Vista conceptual. El precio final depende del proveedor de facturación, la modalidad y el alcance. No se garantiza cumplimiento fiscal sin validar previamente los requisitos del Servicio de Impuestos Nacionales.</p></div>' +
        '<div class="pv-box"><h4>' + icon('receipt-text', { size: 18 }) + 'Flujo propuesto</h4><ol class="small" style="padding-left:18px;margin:0"><li>El pedido se paga en la plataforma.</li><li>El cliente indica NIT o CI y razón social (opcional).</li><li>La plataforma envía los datos al proveedor autorizado.</li><li>El proveedor emite la factura y la plataforma la guarda y la envía por correo.</li></ol></div>';
    }
  };

  /* ---------- tarjetas y selección ---------- */
  function cards() {
    ui.$('#grid').innerHTML = PR.MODULES.filter(function (m) { return filter === 'all' || GROUP[m.id] === filter; }).map(function (m) {
      var on = sel.modules.indexOf(m.id) >= 0;
      var coveredBy = m.includedIn && sel.modules.indexOf(m.includedIn) >= 0 ? PR.byId[m.includedIn] : null;
      return '<article class="mod' + (on ? ' sel' : '') + (coveredBy ? ' dim' : '') + '" id="m-' + m.id + '">' +
        '<div class="mod-top"><span class="mod-ico">' + icon(m.icon, { size: 24 }) + '</span><div><span class="n">' + m.n + '</span><h2>' + esc(m.name) + '</h2></div><span class="mod-price">' + (m.from ? '<small>desde</small>' : '') + money(m.price) + '</span></div>' +
        '<div class="badges">' + (m.demo === 'funcional' ? '<span class="badge ok">Funcional en el prototipo</span>' : '<span class="badge muted">Demostración conceptual</span>') + (coveredBy ? '<span class="badge info">Incluido en ' + esc(coveredBy.name) + '</span>' : '') + (m.alt ? '<span class="badge brand">Alternativa a ' + esc(PR.byId[m.alt].name) + '</span>' : '') + '</div>' +
        '<p class="d">' + esc(m.desc) + '</p>' +
        '<ul class="b">' + m.benefits.map(function (b) { return '<li>' + icon('check', { size: 14 }) + '<span>' + esc(b) + '</span></li>'; }).join('') + '</ul>' +
        (m.note ? '<p class="note">' + esc(m.note) + '</p>' : '') +
        '<details><summary>Qué incluye, dependencias y costos recurrentes</summary><dl><dt>Incluye</dt><dd>' + esc(m.includes.join(' · ')) + '</dd><dt>Dependencias</dt><dd>' + esc(m.deps) + '</dd><dt>Costos recurrentes posibles</dt><dd>' + esc(m.recurring) + '</dd>' + (m.notIncluded ? '<dt>No incluye</dt><dd>' + esc(m.notIncluded) + '</dd>' : '') + '</dl></details>' +
        '<div class="mod-actions"><button class="btn secondary" data-preview="' + m.id + '">' + icon('eye', { size: 16 }) + 'Vista previa</button><button class="btn' + (on ? '' : ' ghost') + '" data-add="' + m.id + '" aria-pressed="' + on + '"' + (coveredBy ? ' disabled' : '') + '>' + icon(on ? 'circle-check' : 'circle-plus', { size: 16 }) + (on ? 'Agregado' : coveredBy ? 'Ya incluido' : 'Agregar a la cotización') + '</button></div></article>';
    }).join('');
    M.paintIcons(ui.$('#grid'));
  }

  function bar() {
    var q = PR.quote({ modules: sel.modules, plan: sel.plan, pagosya: sel.pagosya, domain: sel.domain });
    ui.$('#bar').innerHTML = '<div class="wrap"><div class="sum">' + (q.modules.length ? '<b>' + q.modules.length + ' módulo' + (q.modules.length > 1 ? 's' : '') + ' · ' + (q.hasFrom ? 'desde ' : '') + money(q.modulesTotal) + '</b><small>Desarrollo: 5.000 Bs + módulos = ' + (q.hasFrom ? 'desde ' : '') + money(q.dev) + ' · pagos 50/30/20: ' + q.payments.map(function (p) { return money(p.amount); }).join(' / ') + '</small>' : '<b>Desarrollo base: 5.000 Bs</b><small>Sin módulos opcionales seleccionados. Los avisos por WhatsApp al personal y por correo ya están incluidos.</small>') + '</div>' +
      (q.modules.length ? '<button class="btn secondary sm" data-clear>' + icon('rotate-ccw', { size: 14 }) + 'Quitar todos</button>' : '') +
      '<a class="btn sm" href="../cotizacion/index.html#simulador">' + icon('calculator', { size: 16 }) + 'Ver en la cotización</a></div>';
    M.paintIcons(ui.$('#bar'));
  }

  function render() { cards(); bar(); }

  function openPreview(id) {
    var m = PR.byId[id], p = PV[id], st = p.state();
    ui.modal({
      title: m.name, wide: true,
      body: '<div class="pv"><div class="pv-flag">' + icon(m.demo === 'funcional' ? 'circle-check' : 'eye', { size: 16 }) + (m.demo === 'funcional' ? 'Funcional en el prototipo inicial' : 'Demostración conceptual con datos simulados · no forma parte del desarrollo base') + '</div><div id="pv-root"></div></div>',
      foot: '<span class="small muted" style="margin-right:auto">' + (m.from ? 'Desde ' : '') + money(m.price) + ' · implementación única</span><button class="btn secondary" data-close>Cerrar</button><button class="btn" data-pv-add>' + (sel.modules.indexOf(id) >= 0 ? 'Quitar de la cotización' : 'Agregar a la cotización') + '</button>',
      onOpen: function (el, close) {
        var root = el.querySelector('#pv-root');
        function draw() { root.innerHTML = p.view(st); M.paintIcons(root); }
        root.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (!b || !p.act) return; if (b.tagName === 'INPUT') return; p.act(st, b.dataset.act, b, root); draw(); });
        root.addEventListener('change', function (e) {
          var t = e.target;
          if (t.dataset.act && p.act) { p.act(st, t.dataset.act, t, root); draw(); return; }
          if (p.change) { p.change(st, t); draw(); }
        });
        el.querySelector('[data-pv-add]').addEventListener('click', function () { toggle(id); close(); });
        draw();
      }
    });
  }

  function toggle(id) {
    var r = PR.toggle(sel.modules, id);
    var added = r.ids.indexOf(id) >= 0 && sel.modules.indexOf(id) < 0;
    sel.modules = r.ids;
    PR.saveSel(sel);
    if (r.msg) ui.toast(r.msg, 'info');
    else ui.toast(added ? PR.byId[id].name + ' agregado a la cotización' : PR.byId[id].name + ' quitado de la cotización', added ? 'ok' : 'info');
    render();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]'); if (a) return toggle(a.dataset.add);
    var pv = e.target.closest('[data-preview]'); if (pv) return openPreview(pv.dataset.preview);
    var f = e.target.closest('[data-f]');
    if (f) { filter = f.dataset.f; ui.$$('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', b === f); }); cards(); return; }
    if (e.target.closest('[data-clear]')) { sel.modules = []; PR.saveSel(sel); ui.toast('Selección vaciada', 'info'); render(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === PR.KEY) { sel = PR.loadSel(); render(); } });
  try { var bc = new BroadcastChannel('memin-quote'); bc.onmessage = function () { sel = PR.loadSel(); render(); }; } catch (err) { /* sin BroadcastChannel */ }

  render();
  M.paintIcons();
  var pre = ui.param('modulo') || (location.hash ? location.hash.slice(1) : '');
  if (pre && PV[pre]) { var el = document.getElementById('m-' + pre); if (el) el.scrollIntoView({ block: 'center' }); openPreview(pre); }
})();

/* COT-MEM-001 — cotización interactiva: simuladores de PagosYA y WhatsApp, selección de módulos y planes,
   cálculo de la inversión y valores impresos. Usa recursos/js/precios.js (mismo motor que las pruebas). */
(function () {
  'use strict';
  var PR = window.MEMIN_PRICING, money = PR.money;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var icon = window.MI && window.MI.icon ? window.MI.icon : function () { return ''; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(id, def) { var v = parseFloat($('#' + id).value); return isNaN(v) ? def : v; }
  function int(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  var DEF = { modules: [], plan: 'hosting', pagosya: 'comision', domain: true, sales: 20000, waOn: false };
  var sel = Object.assign({}, DEF, PR.loadSel());

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }
  function bind(key, html) { $$('[data-bind="' + key + '"]').forEach(function (el) { el.innerHTML = html; }); }

  /* ---------- tabla base ---------- */
  $('#tbl-base tbody').innerHTML = PR.BASE_ITEMS.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="num">' + money(x[1]) + '</td></tr>'; }).join('');
  bind('base', money(PR.BASE));

  /* ---------- PagosYA ---------- */
  function pyFixed() { return Math.max(0, num('py-fixed', 250)); }
  function renderPyTable() {
    var f = pyFixed();
    $('#tbl-py tbody').innerHTML = [2000, 5000, 10000, 15000, 20000, 25000, 30000, 40000, 50000, 100000].map(function (s) {
      var c = PR.pagosyaCompare(s, f, 1);
      return '<tr' + (c.best === 'igual' ? ' class="hl"' : '') + '><td class="num">' + money(s) + '</td><td class="num">' + money(c.commission) + '</td><td class="num">' + money(f) + '</td><td>' + (c.best === 'comision' ? 'Comisión' : c.best === 'fijo' ? 'Plan fijo' : 'Equilibrio') + '</td></tr>';
    }).join('');
    bind('py-be', money(PR.pagosyaCompare(0, f, 1).breakEven));
  }
  function renderPyChart() {
    var f = pyFixed(), W = 520, H = 250, L = 56, R = 16, T = 16, B = 40, maxX = 100000, maxY = Math.max(1000, f * 1.3);
    var x = function (v) { return L + v / maxX * (W - L - R); }, y = function (v) { return T + (1 - v / maxY) * (H - T - B); };
    var be = f / 0.01, g = '';
    for (var i = 0; i <= 4; i++) { var yv = maxY / 4 * i; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(yv) + '" y2="' + y(yv) + '" class="grid"/><text x="' + (L - 8) + '" y="' + (y(yv) + 4) + '" text-anchor="end">' + int(yv) + '</text>'; }
    for (var k = 0; k <= 4; k++) { var xv = maxX / 4 * k; g += '<text x="' + x(xv) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + (xv / 1000) + 'k</text>'; }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="svg-chart">' + g +
      '<text x="' + L + '" y="' + (H - 4) + '" class="axis-t">Ventas mensuales procesadas (Bs)</text>' +
      '<line x1="' + x(0) + '" y1="' + y(f) + '" x2="' + x(maxX) + '" y2="' + y(f) + '" class="s-fixed"/>' +
      '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(maxX) + '" y2="' + y(maxX * 0.01) + '" class="s-com"/>' +
      (be <= maxX ? '<line x1="' + x(be) + '" x2="' + x(be) + '" y1="' + y(0) + '" y2="' + y(f) + '" class="be"/><circle cx="' + x(be) + '" cy="' + y(f) + '" r="5" class="be-dot"/><text x="' + (x(be) + 8) + '" y="' + (y(f) - 10) + '" class="be-t">Equilibrio ' + money(be) + '</text>' : '') +
      '<text x="' + (x(maxX) - 4) + '" y="' + (y(maxX * 0.01) + 16) + '" text-anchor="end" class="lab-com">Comisión 1%</text>' +
      '<text x="' + (x(maxX) - 4) + '" y="' + (y(f) - 8) + '" text-anchor="end" class="lab-fixed">Plan fijo ' + money(f) + '</text></svg>';
    $('#chart-py').innerHTML = svg;
  }
  function renderPySim() {
    var o = { ticket: num('py-ticket', 0), perDay: num('py-day', 0), days: num('py-days', 0), share: num('py-share', 0), fixedMonthly: pyFixed(), pct: 1 };
    var r = PR.pagosyaSim(o);
    var bestTxt = r.best === 'comision' ? 'Plan por comisión' : r.best === 'fijo' ? 'Plan mensual fijo' : 'Ambos cuestan lo mismo';
    $('#py-results').innerHTML =
      res('Ventas mensuales estimadas', money(r.sales)) + res('Procesadas por PagosYA', money(r.processed)) + res('Comisión mensual (1%)', money(r.commission)) +
      res('Costo del plan fijo', money(r.fixed)) + res('Diferencia', money(Math.abs(r.diff)) + (r.diff < 0 ? ' a favor de la comisión' : r.diff > 0 ? ' a favor del plan fijo' : '')) +
      res('Plan más conveniente', bestTxt, true) + res('Primer mes · comisión', money(r.firstMonthComision) + ' <small>incluye activación</small>') + res('Primer mes · plan fijo', money(r.firstMonthFijo) + ' <small>activación por confirmar</small>');
    $('#py-params').textContent = 'Parámetros: ticket promedio ' + money(o.ticket) + ' · ' + o.perDay + ' pedidos diarios · ' + o.days + ' días al mes · ' + o.share + '% pagado por la pasarela · plan fijo ' + money(o.fixedMonthly) + '/mes.';
  }
  function res(label, value, strong) { return '<div class="res' + (strong ? ' strong' : '') + '"><small>' + label + '</small><b>' + value + '</b></div>'; }

  /* ---------- WhatsApp ---------- */
  function waOpts() {
    return { orders: num('wa-orders', 0), staffPer: num('wa-staff', 0), clientPer: num('wa-client', 0), clientsEnabled: sel.modules.indexOf('wa-clientes') >= 0, priceUsd: num('wa-price', 0), fx: num('wa-fx', 13), providerFixedUsd: num('wa-fixed', 0) };
  }
  function renderWa() {
    var o = waOpts(), r = PR.waCost(o);
    $('#wa-results').innerHTML =
      res('Mensajes al personal', int(r.staffMsgs) + ' / mes') +
      res('Mensajes a clientes', o.clientsEnabled ? int(r.clientMsgs) + ' / mes' : '0 <small>módulo no contratado</small>') +
      res('Consumo estimado', PR.usd(r.consumoUsd) + ' · ' + money(r.consumoBs)) +
      res('Proveedor intermediario', PR.usd(r.fixedUsd) + ' · ' + money(r.fixedBs)) +
      res('Total mensual estimado', PR.usd(r.totalUsd) + ' · ' + money(r.totalBs), true);
    $('#wa-params').textContent = 'Parámetros: ' + o.orders + ' pedidos al mes · ' + o.staffPer + ' avisos al personal y ' + (o.clientsEnabled ? o.clientPer : 0) + ' al cliente por pedido · precio supuesto ' + PR.usd(o.priceUsd) + ' por mensaje · 1 USD = ' + o.fx + ' Bs · proveedor ' + PR.usd(o.providerFixedUsd) + '/mes.';
    $('#wa-client').disabled = !o.clientsEnabled;
    $('#wa-client').title = o.clientsEnabled ? '' : 'Requiere el módulo opcional de WhatsApp a clientes';
  }

  /* ---------- módulos ---------- */
  function renderMods() {
    $('#tbl-mods tbody').innerHTML = PR.MODULES.map(function (m) {
      var on = sel.modules.indexOf(m.id) >= 0;
      var covered = m.includedIn && sel.modules.indexOf(m.includedIn) >= 0;
      return '<tr class="' + (on ? 'on' : '') + (covered ? ' covered' : '') + '"><td class="no-print"><input type="checkbox" data-mod="' + m.id + '" aria-label="Agregar ' + esc(m.name) + '"' + (on ? ' checked' : '') + (covered ? ' disabled' : '') + '></td>' +
        '<td><b>' + esc(m.name) + '</b><small>' + m.n + (m.demo === 'funcional' ? ' · funcional en el prototipo' : '') + (covered ? ' · incluido en ' + esc(PR.byId[m.includedIn].name) : '') + '</small></td>' +
        '<td>' + esc(m.desc) + (m.notIncluded ? '<small>' + esc(m.notIncluded) + '</small>' : '') + '</td><td><small class="plain">' + esc(m.recurring) + '</small></td>' +
        '<td class="num nowrap">' + (m.from ? 'Desde ' : '') + money(m.price) + '</td><td class="print-only">' + (on ? 'Sí' : covered ? 'Incluido' : '—') + '</td></tr>';
    }).join('');
    $$('#notificaciones [data-mod="wa-clientes"]').forEach(function (c) { c.checked = sel.modules.indexOf('wa-clientes') >= 0; });
    bind('wa-mod-print', sel.modules.indexOf('wa-clientes') >= 0 ? '<b>Seleccionado en esta cotización.</b>' : 'No seleccionado en esta cotización.');
  }

  /* ---------- cotización ---------- */
  function currentQuote() {
    return PR.quote({ modules: sel.modules, plan: sel.plan, pagosya: sel.pagosya, domain: sel.domain, monthlySales: sel.sales, pagosyaFixed: pyFixed(), wa: sel.waOn ? waOpts() : null });
  }
  function renderQuote() {
    var q = currentQuote();
    $('#q-plan').value = sel.plan; $('#q-py').value = sel.pagosya; $('#q-domain').value = sel.domain ? '1' : '0'; $('#q-sales').value = sel.sales; $('#q-wa').checked = !!sel.waOn;
    $$('input[name="plan"]').forEach(function (r) { r.checked = r.value === sel.plan; r.closest('.plan-card').classList.toggle('chosen-card', r.checked); });
    $$('.plan-card[data-py]').forEach(function (c) { c.classList.toggle('chosen-card', c.dataset.py === sel.pagosya); });

    $('#q-mods').innerHTML = q.modules.length ? '<b>Módulos agregados:</b> ' + q.modules.map(function (m) { return esc(m.name) + ' (' + (m.from ? 'desde ' : '') + money(m.price) + ')'; }).join(' · ') + (q.notes.length ? '<br><small>' + esc(q.notes.join(' ')) + '</small>' : '') : '<b>Sin módulos opcionales.</b> <span class="no-print">Agréguelos en la sección 09.</span>';

    var from = q.hasFrom ? 'desde ' : '';
    $('#q-buckets').innerHTML =
      bucket('Pago único', from + money(q.dev + q.activation), 'Desarrollo' + (q.activation ? ' + activación PagosYA' : ''), 'b1') +
      bucket('Pago mensual', money(q.monthlyFixed), q.plan.name + ' desde el mes ' + (q.warrantyMonths + 1) + (q.pagosyaMonthly ? ' + PagosYA fijo' : ''), 'b2') +
      bucket('Pago anual', money(q.annual), q.annual ? 'Dominio .com (aprox.)' : 'Sin dominio nuevo', 'b3') +
      bucket('Consumo variable', money(q.monthlyVariable) + '<small>/mes est.</small>', (q.pagosya.id === 'comision' ? '1% de ' + money(sel.sales) : 'Sin comisión') + (sel.waOn ? ' + WhatsApp' : ''), 'b4');

    var rows = [
      ['Desarrollo base', money(q.base)],
      ['Módulos adicionales', from + money(q.modulesTotal)],
      ['<b>Inversión única de desarrollo</b>', '<b>' + from + money(q.dev) + '</b>'],
      ['Activación PagosYA', q.activation ? money(q.activation) : (q.pagosya.id === 'fijo' ? 'Por confirmar' : money(0))],
      ['Costos anuales (dominio)', money(q.annual)],
      ['Garantía tras la publicación', '<b>' + q.warrantyMonths + ' meses</b> <small>hosting y soporte incluidos, sin mensualidad del plan</small>'],
      ['Costos mensuales fijos', money(q.monthlyFixed) + ' <small>' + esc(q.plan.name) + ' desde el mes ' + (q.warrantyMonths + 1) + (q.pagosyaMonthly ? ' + plan fijo PagosYA ' + money(q.pagosyaMonthly) : '') + (q.plan.id === 'soporte' ? ' · hosting incluido' : '') + '</small>'],
      ['Costos mensuales variables (estimados)', money(q.monthlyVariable) + ' <small>comisión ' + money(q.commission) + (sel.waOn ? ' + WhatsApp ' + money(q.wa.totalBs) : '') + '</small>'],
      ['<b>Inversión inicial</b> <small>desarrollo + dominio + ' + (q.pagosya.id === 'comision' ? 'activación PagosYA' : 'primera mensualidad PagosYA') + ' · sin mensualidad del plan durante la garantía</small>', '<b>' + from + money(q.initial) + '</b>'],
      ['<b>Inversión estimada del primer año</b> <small>' + q.warrantyMonths + ' meses de garantía con hosting y soporte incluidos + ' + q.billedPlanMonths + ' meses del plan + costos de PagosYA y variables estimados de 12 meses</small>', '<b>' + from + money(q.firstYear) + '</b>'],
      ['Pago inicial del desarrollo (50%)', money(q.payments[0].amount)],
      ['Segundo pago (30%)', money(q.payments[1].amount)],
      ['Pago final (20%)', money(q.payments[2].amount)],
      ['Costo mensual desde el mes ' + (q.warrantyMonths + 1), '<b>' + q.monthlyLabel + '</b>' + (sel.waOn ? ' <small>+ WhatsApp según consumo</small>' : '')]
    ];
    $('#q-table tbody').innerHTML = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="num">' + r[1] + '</td></tr>'; }).join('');

    $('#q-params').textContent = 'Opciones seleccionadas: ' + q.plan.name + ' · ' + q.pagosya.name + (q.pagosya.id === 'fijo' ? ' (' + money(q.pagosyaMonthly) + '/mes)' : '') + ' · ' + (q.annual ? 'dominio nuevo incluido' : 'sin dominio nuevo') + ' · ventas por QR ' + money(sel.sales) + '/mes · ' + (sel.waOn ? 'con' : 'sin') + ' consumo de WhatsApp · ' + (q.modules.length ? q.modules.length + ' módulo(s) adicional(es)' : 'sin módulos adicionales') + '.';

    $('#tbl-scen tbody').innerHTML = PR.SCENARIOS.map(function (s) {
      var x = PR.quote({ plan: s.plan, pagosya: s.pagosya, domain: true });
      var cur = s.plan === sel.plan && s.pagosya === sel.pagosya;
      return '<tr' + (cur ? ' class="hl"' : '') + '><td>' + esc(s.label) + (cur ? ' <small>· opción seleccionada</small>' : '') + '</td><td class="num">' + money(x.initial) + '</td><td class="num">' + x.monthlyLabel + '</td></tr>';
    }).join('');

    bind('dev', from + money(q.dev));
    bind('dev-note', q.modules.length ? ' (5.000 Bs de desarrollo base + ' + from + money(q.modulesTotal) + ' en módulos)' : '');
    $('#milestones').innerHTML = q.payments.map(function (p, i) {
      return '<div class="ms" style="flex:' + p.pct + '"><span class="ms-n">' + (i + 1) + '</span><b>' + p.pct + '% · ' + money(p.amount) + '</b><small>' + ['Al iniciar el proyecto', 'Al entregar la versión funcional', 'Al publicar la plataforma'][i] + '</small></div>';
    }).join('');

    $('#final-summary').innerHTML = '<h3 class="h3">Resumen de la opción seleccionada</h3><div class="buckets">' +
      bucket('Desarrollo', from + money(q.dev), q.modules.length ? 'Incluye ' + q.modules.length + ' módulo(s) adicional(es)' : 'Desarrollo base', 'b1') +
      bucket('Inversión inicial', from + money(q.initial), 'No equivale al primer desembolso', 'b2') +
      bucket('Mensual', q.monthlyLabel, esc(q.plan.name) + ' desde el mes ' + (q.warrantyMonths + 1), 'b3') +
      bucket('Primer pago', money(q.payments[0].amount), '50% del desarrollo', 'b4') + '</div>';
  }
  function bucket(t, v, s, cls) { return '<div class="bucket ' + cls + '"><small>' + t + '</small><b>' + v + '</b><span>' + s + '</span></div>'; }

  /* ---------- persistencia y eventos ---------- */
  function save() { PR.saveSel(sel); }
  function renderAll() { renderPyTable(); renderPyChart(); renderPySim(); renderMods(); renderWa(); renderQuote(); if (window.MI && window.MI.paintIcons) window.MI.paintIcons(); }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.mod) {
      var before = sel.modules.slice();
      var r = PR.toggle(sel.modules, t.dataset.mod);
      sel.modules = r.ids; save();
      toast(r.msg || (sel.modules.length > before.length ? PR.byId[t.dataset.mod].name + ' agregado' : PR.byId[t.dataset.mod].name + ' quitado'));
      renderMods(); renderWa(); renderQuote(); return;
    }
    if (t.name === 'plan') { sel.plan = t.value; save(); renderQuote(); return; }
    if (t.id === 'q-plan') { sel.plan = t.value; save(); renderQuote(); return; }
    if (t.id === 'q-py') { sel.pagosya = t.value; save(); renderQuote(); return; }
    if (t.id === 'q-domain') { sel.domain = t.value === '1'; save(); renderQuote(); return; }
    if (t.id === 'q-wa') { sel.waOn = t.checked; save(); renderQuote(); return; }
  });
  document.addEventListener('input', function (e) {
    var id = e.target.id || '';
    if (id.indexOf('py-') === 0) { renderPyTable(); renderPyChart(); renderPySim(); renderQuote(); }
    if (id.indexOf('wa-') === 0) { renderWa(); renderQuote(); }
    if (id === 'q-sales') { sel.sales = Math.max(0, parseFloat(e.target.value) || 0); save(); renderQuote(); }
  });
  $$('.plan-card[data-py]').forEach(function (c) { c.addEventListener('click', function () { sel.pagosya = c.dataset.py; save(); renderQuote(); }); });

  $('#btn-print').addEventListener('click', function () { window.print(); });
  $('#btn-pdf').addEventListener('click', function () { toast('Elija «Guardar como PDF» en el destino de impresión'); setTimeout(function () { window.print(); }, 350); });
  $('#btn-reset').addEventListener('click', function () {
    sel = Object.assign({}, DEF); save();
    [['py-ticket', 35], ['py-day', 25], ['py-days', 28], ['py-share', 80], ['py-fixed', 250], ['wa-orders', 600], ['wa-staff', 2], ['wa-client', 3], ['wa-price', 0.01], ['wa-fx', 13], ['wa-fixed', 0]].forEach(function (x) { $('#' + x[0]).value = x[1]; });
    renderAll(); toast('Valores de la propuesta restablecidos');
  });

  function external() { var s = PR.loadSel(); sel = Object.assign({}, DEF, sel, s); renderMods(); renderWa(); renderQuote(); }
  window.addEventListener('storage', function (e) { if (e.key === PR.KEY) external(); });
  try { var bc = new BroadcastChannel('memin-quote'); bc.onmessage = external; } catch (err) { /* sin BroadcastChannel */ }

  /* navegación activa */
  if ('IntersectionObserver' in window) {
    var links = $$('.tb-nav a');
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); }); }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.sheet[id]').forEach(function (s) { io.observe(s); });
  }

  renderAll();
  window.MEMIN_QUOTE = { current: currentQuote, sel: function () { return sel; } };
})();

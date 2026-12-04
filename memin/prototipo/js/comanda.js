/* MEMIN ONLINE — impresión básica de comandas (ticket de 80 mm, no fiscal). */
(function (g) {
  'use strict';
  var M = g.MI, S = M.store, esc = M.esc, money = M.money;
  M.printComanda = function (o) {
    var b = S.branch(o.branchId);
    var el = document.getElementById('comanda');
    if (!el) { el = document.createElement('div'); el.id = 'comanda'; document.body.appendChild(el); }
    el.innerHTML = '<h2>MEMIN · ' + esc(b ? b.name : '') + '</h2><div style="text-align:center">COMANDA · NO VÁLIDO COMO FACTURA</div><hr>' +
      '<div><b>Pedido #' + esc(o.id) + '</b></div><div>' + esc(S.util.fmtDateTime(o.createdAt)) + '</div>' +
      '<div>Cliente: ' + esc(o.customer.name) + '</div><div>Tel: ' + esc(o.customer.phone) + '</div>' +
      '<div>' + (o.mode === 'delivery' ? 'DELIVERY: ' + esc(o.address) + (o.reference ? ' (' + esc(o.reference) + ')' : '') : 'RECOJO EN TIENDA') + '</div><hr>' +
      o.items.map(function (it) {
        return '<div class="it"><b>' + it.qty + ' x ' + esc(it.name) + '</b>' + it.labels.map(function (l) { return '<small>- ' + esc((l.groupId === 'sugar' ? 'Azúcar ' : '') + l.label) + '</small>'; }).join('') + (it.note ? '<small>* ' + esc(it.note) + '</small>' : '') + '</div>';
      }).join('') + '<hr>' + (o.notes ? '<div>OBS: ' + esc(o.notes) + '</div><hr>' : '') +
      '<div>Total: ' + esc(money(o.total)) + '</div><div>Pago: ' + esc((S.PAY[o.payment.status] || {}).label || '') + ' (QR)</div><div>Estado: ' + esc(S.statusLabel(o.status, o)) + '</div>';
    document.body.classList.add('printing-comanda');
    var done = function () { document.body.classList.remove('printing-comanda'); g.removeEventListener('afterprint', done); };
    g.addEventListener('afterprint', done);
    setTimeout(function () { g.print(); setTimeout(done, 500); }, 50);
  };
})(window);

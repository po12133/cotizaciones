/* MEMIN ONLINE — carrito: edición, cupones, sucursal, modalidad de entrega y totales. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('carrito.html');

  function render() {
    var cart = S.cart();
    var t = S.cartTotals(cart);
    var bId = S.prefs().branchId;
    if (!cart.length) {
      ui.$('#cart').innerHTML = ui.empty('shopping-bag', 'Tu carrito está vacío', 'Elige tu bubble tea favorito y personalízalo a tu gusto.', '<a class="btn" href="menu.html">' + icon('cup-soda') + 'Ver menú</a>');
      ui.$('#reco-sec').hidden = false;
      ui.$('#reco').innerHTML = S.db.products.filter(function (p) { return p.featured && S.availableIn(p, bId); }).map(function (p) { return ui.productCard(p, bId); }).join('');
      M.paintIcons();
      return;
    }
    var lines = t.lines.map(function (l) {
      return '<article class="line' + (l.available ? '' : ' off') + '" data-line="' + l.lineId + '">' +
        '<img src="' + esc(l.product.img) + '" alt="" width="76" height="76">' +
        '<div><div class="row" style="justify-content:space-between;align-items:flex-start"><h3>' + esc(l.product.name) + '</h3><b class="num">' + money(l.total) + '</b></div>' +
        (l.labels.length ? '<p class="opts-txt">' + esc(l.labels.map(function (x) { return (x.groupId === 'sugar' ? 'Azúcar ' : '') + x.label + (x.price ? ' (+' + money(x.price) + ')' : ''); }).join(' · ')) + '</p>' : '') +
        (l.note ? '<p class="opts-txt"><i>Nota: ' + esc(l.note) + '</i></p>' : '') +
        (l.promo ? '<span class="badge pink">' + esc(l.promo.label) + '</span> ' : '') +
        (!l.available ? '<span class="badge danger">' + icon('triangle-alert', { size: 12 }) + esc(l.reason) + '</span>' : '') +
        '<div class="line-foot"><div class="qty sm"><button data-dq="-1" aria-label="Quitar uno"' + (l.qty <= 1 ? ' disabled' : '') + '>' + icon('minus', { size: 16 }) + '</button><output>' + l.qty + '</output><button data-dq="1" aria-label="Agregar uno">' + icon('plus', { size: 16 }) + '</button></div>' +
        '<span class="small muted">' + money(l.unit) + ' c/u</span><span class="spacer"></span>' +
        (S.groupsOf(l.product).length ? '<a class="btn xs ghost" href="producto.html?id=' + l.productId + '&edit=' + l.lineId + '">' + icon('pencil', { size: 14 }) + 'Editar</a>' : '') +
        '<button class="btn xs ghost" data-rm aria-label="Eliminar ' + esc(l.product.name) + '">' + icon('trash-2', { size: 14 }) + 'Eliminar</button></div></div></article>';
    }).join('');
    ui.$('#cart').innerHTML = '<div class="cart-layout"><div>' +
      t.warnings.map(function (w) { return '<div class="notice warn" style="margin-bottom:10px">' + icon('triangle-alert') + '<p>' + esc(w) + '</p></div>'; }).join('') +
      lines + '<button class="btn ghost sm" data-clear>' + icon('trash-2', { size: 16 }) + 'Vaciar carrito</button></div>' +
      '<aside class="summary">' + M.shop.summaryHtml(t) +
      t.blockers.map(function (b) { return '<div class="notice danger" style="margin-top:10px">' + icon('circle-x') + '<p>' + esc(b) + '</p></div>'; }).join('') +
      '<a class="btn block' + (t.blockers.length ? ' is-disabled' : '') + '" style="margin-top:14px" href="checkout.html" id="go-checkout"' + (t.blockers.length ? ' aria-disabled="true"' : '') + '>Continuar al checkout' + icon('arrow-right') + '</a>' +
      '<a class="btn ghost block" href="menu.html" style="margin-top:6px">Seguir comprando</a></aside></div>';

    // Recomendaciones complementarias según las reglas de venta cruzada
    var inCart = cart.map(function (l) { return l.productId; });
    var reco = [];
    S.db.settings.crossSell.filter(function (r) { return r.active; }).forEach(function (r) {
      var match = t.okLines.some(function (l) { return l.product.category === r.when.category || l.productId === r.when.product; });
      var sp = S.product(r.suggest);
      if (match && sp && inCart.indexOf(sp.id) < 0 && reco.indexOf(sp) < 0 && S.availableIn(sp, bId)) reco.push(sp);
    });
    if (reco.length < 3) S.db.products.filter(function (p) { return (p.category === 'mochis' || p.category === 'rolls') && inCart.indexOf(p.id) < 0 && S.availableIn(p, bId) && reco.indexOf(p) < 0; }).slice(0, 4 - reco.length).forEach(function (p) { reco.push(p); });
    ui.$('#reco-sec').hidden = !reco.length;
    ui.$('#reco').innerHTML = reco.map(function (p) { return ui.productCard(p, bId); }).join('');
    M.paintIcons();
  }

  document.addEventListener('click', function (e) {
    var line = e.target.closest('[data-line]');
    var dq = e.target.closest('[data-dq]');
    if (line && dq) { var l = S.cart().find(function (x) { return x.lineId === line.dataset.line; }); S.updateLine(l.lineId, { qty: Math.max(1, l.qty + Number(dq.dataset.dq)) }); render(); }
    if (line && e.target.closest('[data-rm]')) { S.removeLine(line.dataset.line); ui.toast('Producto eliminado'); render(); }
    if (e.target.closest('[data-clear]')) ui.confirm('Vaciar carrito', '¿Quitar todos los productos del carrito?', 'Vaciar', true).then(function (ok) { if (ok) { S.clearCart(); render(); } });
    var go = e.target.closest('#go-checkout');
    if (go && go.classList.contains('is-disabled')) { e.preventDefault(); ui.toast('Revisa los avisos del resumen antes de continuar', 'warn'); }
  });
  M.shop.bindSummary(render);
  render();
  S.onChange(function (m) { if (m.type === 'db' || m.type === 'cart') render(); });
})();

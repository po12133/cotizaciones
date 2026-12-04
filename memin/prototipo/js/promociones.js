/* MEMIN ONLINE — promociones (con enlaces compartibles), cupones y combos. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('promociones.html');
  function render() {
    var bId = S.prefs().branchId;
    var now = new Date();
    var promos = S.db.promotions.filter(function (p) { return p.active && new Date(p.to) >= now && new Date(p.from) <= now; });
    ui.$('#promos').innerHTML = promos.length ? promos.map(function (pr) {
      var pid = pr.target.product || (S.db.products.find(function (p) { return p.category === pr.target.category && p.active; }) || {}).id;
      var p = S.product(pid);
      var here = pr.branches.indexOf(bId) >= 0;
      var link = pr.target.product ? 'producto.html?id=' + pr.target.product : 'menu.html?cat=' + pr.target.category;
      return '<article class="promo-card ' + esc(pr.color) + '" id="' + pr.id + '"><div><span class="badge pink">' + esc(pr.type === '2x1' ? '2x1' : pr.type === 'percent' ? '-' + pr.value + '%' : '-' + money(pr.value)) + '</span>' +
        '<h3 style="font-size:1.5rem;margin:8px 0 4px">' + esc(pr.name) + '</h3><p style="margin:0 0 6px">' + esc(pr.desc) + '</p>' +
        '<p class="tiny" style="margin:0 0 10px;opacity:.85">Vigente hasta el ' + esc(S.util.fmtDate(pr.to)) + ' · ' + esc(pr.branches.map(function (x) { return S.branch(x).name; }).join(', ')) + '</p>' +
        (!here ? '<p class="tiny" style="margin:0 0 10px"><b>No aplica en tu sucursal actual.</b></p>' : '') +
        '<div class="row wrap"><a class="btn sm" href="' + link + '">Aprovechar</a><button class="btn sm secondary" data-share="' + pr.id + '">' + icon('share-2', { size: 16 }) + 'Compartir</button></div></div>' +
        (p ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : '') + '</article>';
    }).join('') : ui.empty('badge-percent', 'No hay promociones vigentes', 'Vuelve pronto.');
    ui.$('#coupons').innerHTML = S.db.coupons.filter(function (c) { return c.active && new Date(c.to) >= now; }).map(function (c) {
      return '<div class="coupon-card"><code>' + esc(c.code) + '</code><p class="small" style="margin:6px 0">' + esc(c.desc) + '</p><p class="tiny muted" style="margin:0 0 8px">Compra mínima ' + money(c.minOrder) + ' · Hasta el ' + esc(S.util.fmtDate(c.to)) + '</p><button class="btn xs secondary" data-code="' + esc(c.code) + '">' + icon('copy', { size: 14 }) + 'Usar en mi carrito</button></div>';
    }).join('');
    ui.$('#combos').innerHTML = S.db.products.filter(function (p) { return p.category === 'combos' && p.active; }).map(function (p) { return ui.productCard(p, bId); }).join('');
    M.paintIcons();
    if (location.hash) { var t = document.querySelector(location.hash); if (t) t.scrollIntoView({ block: 'center' }); }
  }
  document.addEventListener('click', function (e) {
    var s = e.target.closest('[data-share]');
    if (s) ui.share('Promo MEMIN', 'promociones.html?utm_source=compartido&utm_medium=promo&utm_campaign=' + s.dataset.share + '#' + s.dataset.share);
    var c = e.target.closest('[data-code]');
    if (c) { S.setPrefs({ coupon: c.dataset.code }); ui.toast('Cupón ' + c.dataset.code + ' listo: se aplicará en tu carrito'); }
  });
  render();
  S.onChange(function (m) { if (m.type === 'db' || m.reason === 'prefs') render(); });
})();

/* MEMIN ONLINE — página de inicio de la tienda. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, icon = M.icon;
  ui.storeShell('index.html');
  var timer = null, idx = 0;

  function render() {
    var bId = S.prefs().branchId;
    var active = S.db.products.filter(function (p) { return p.active; });
    var banners = S.db.settings.banners.filter(function (b) { return b.active; });

    // Carrusel
    var car = ui.$('#carousel');
    car.innerHTML = '<div class="slides">' + banners.map(function (b, i) {
      return '<div class="slide ' + esc(b.theme) + '" role="group" aria-roledescription="diapositiva" aria-label="' + (i + 1) + ' de ' + banners.length + '"' + (i ? ' aria-hidden="true"' : '') + '>' +
        '<div class="slide-txt"><span class="eyebrow">' + esc(b.eyebrow) + '</span>' + (i === 0 ? '<h1>' : '<h2>') + esc(b.title) + (i === 0 ? '</h1>' : '</h2>') + '<p>' + esc(b.text) + '</p>' +
        '<a class="btn" href="' + esc(b.link) + '"' + (i ? ' tabindex="-1"' : '') + '>' + esc(b.cta) + icon('arrow-right', { size: 18 }) + '</a></div>' +
        '<div class="slide-img"><img src="' + esc(b.img) + '" alt="" width="340" height="340"></div></div>';
    }).join('') + '</div>' +
      '<div class="dots">' + banners.map(function (b, i) { return '<button aria-label="Ver ' + esc(b.title) + '" data-dot="' + i + '"></button>'; }).join('') + '</div>' +
      '<div class="slide-ctrl"><button data-prev aria-label="Anterior">' + icon('chevron-left') + '</button><button data-next aria-label="Siguiente">' + icon('chevron-right') + '</button></div>';
    go(idx < banners.length ? idx : 0);

    ui.$('#cats').innerHTML = S.categories().map(function (c) {
      return '<a class="cat" href="menu.html?cat=' + c.id + '"><img src="' + esc(c.img) + '" alt="" width="76" height="76">' + esc(c.name) + '</a>';
    }).join('');

    var card = function (p) { return ui.productCard(p, bId); };
    ui.$('#featured').innerHTML = active.filter(function (p) { return p.featured; }).map(card).join('');
    var best = S.stats({ days: 30 }).topProducts.map(function (t) { return S.product(t.id); }).filter(function (p) { return p && p.active; }).slice(0, 8);
    ui.$('#best').innerHTML = best.map(card).join('');
    ui.$('#news').innerHTML = active.filter(function (p) { return p.isNew; }).map(card).join('');
    ui.$('#combos').innerHTML = active.filter(function (p) { return p.category === 'combos'; }).map(card).join('');

    var promos = S.activePromos(bId);
    ui.$('#promos').innerHTML = promos.length ? promos.slice(0, 3).map(function (pr) {
      var pid = pr.target.product || (S.db.products.find(function (p) { return p.category === pr.target.category; }) || {}).id;
      var p = S.product(pid);
      return '<a class="promo-tile ' + esc(pr.color) + '" href="promociones.html#' + pr.id + '"><span class="badge pink">' + esc(pr.type === '2x1' ? '2x1' : pr.type === 'percent' ? '-' + pr.value + '%' : '-' + M.money(pr.value)) + '</span><div><h3>' + esc(pr.name) + '</h3><p>' + esc(pr.desc) + '</p></div>' + (p ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : '') + '</a>';
    }).join('') : ui.empty('badge-percent', 'Sin promociones en esta sucursal', 'Cambia de sucursal para ver otras promociones.');

    ui.$('#facts').innerHTML = '<div><b>' + S.db.branches.filter(function (b) { return b.active; }).length + '</b><span>sucursales demo</span></div><div><b>' + active.length + '</b><span>productos demo</span></div><div><b>QR</b><span>pago al instante</span></div>';
    ui.$('#branches').innerHTML = S.db.branches.filter(function (b) { return b.active; }).map(function (b) { return M.shop.branchCard(b); }).join('');
    ui.$('#faqs').innerHTML = S.db.settings.faq.map(function (f, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(f[0]) + icon('chevron-down') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('');
    M.paintIcons();
    ui.reveal();
  }

  function go(i) {
    var slides = ui.$$('.slide');
    if (!slides.length) return;
    idx = (i + slides.length) % slides.length;
    ui.$('.slides').style.transform = 'translateX(' + (-idx * 100) + '%)';
    slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k !== idx); ui.$$('a', s).forEach(function (a) { a.tabIndex = k === idx ? 0 : -1; }); });
    ui.$$('[data-dot]').forEach(function (d, k) { d.setAttribute('aria-current', k === idx); });
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { go(idx + 1); }, 6000); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-next]')) { go(idx + 1); auto(); }
    if (e.target.closest('[data-prev]')) { go(idx - 1); auto(); }
    var d = e.target.closest('[data-dot]'); if (d) { go(Number(d.dataset.dot)); auto(); }
  });
  var car = document.getElementById('carousel');
  car.addEventListener('mouseenter', function () { clearInterval(timer); });
  car.addEventListener('mouseleave', auto);
  var x0 = null;
  car.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  car.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(idx + (dx < 0 ? 1 : -1)); auto(); } x0 = null; });

  render();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) auto();
  S.onChange(function (m) { if (m.type === 'db' || m.reason === 'prefs') render(); });
})();

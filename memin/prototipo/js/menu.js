/* MEMIN ONLINE — catálogo con buscador, categorías, filtros y ordenamiento (con enlaces directos). */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, icon = M.icon;
  ui.storeShell('menu.html');
  var q = new URLSearchParams(location.search);
  var state = { cat: q.get('cat') || '', q: q.get('q') || '', sort: q.get('sort') || 'rec', f: {} };
  (q.get('f') || '').split(',').filter(Boolean).forEach(function (f) { state.f[f] = true; });
  ui.$('#q').value = state.q;
  ui.$('#sort').value = state.sort;

  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function syncUrl() {
    var p = new URLSearchParams();
    if (state.cat) p.set('cat', state.cat);
    if (state.q) p.set('q', state.q);
    if (state.sort !== 'rec') p.set('sort', state.sort);
    var f = Object.keys(state.f).filter(function (k) { return state.f[k]; });
    if (f.length) p.set('f', f.join(','));
    history.replaceState(null, '', 'menu.html' + (p.toString() ? '?' + p : ''));
  }

  function render() {
    var bId = S.prefs().branchId;
    var cats = S.categories();
    ui.$('#cats').innerHTML = '<a class="cat" href="menu.html" data-cat=""' + (!state.cat ? ' aria-current="true"' : '') + '><img src="../recursos/logos/memin-isotipo.svg" alt="" width="76" height="76">Todo</a>' +
      cats.map(function (c) { return '<a class="cat" href="menu.html?cat=' + c.id + '" data-cat="' + c.id + '"' + (state.cat === c.id ? ' aria-current="true"' : '') + '><img src="' + esc(c.img) + '" alt="" width="76" height="76">' + esc(c.name) + '</a>'; }).join('');
    ui.$$('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', !!state.f[b.dataset.f]); });
    var cat = S.category(state.cat);
    ui.$('#title').textContent = cat ? cat.name : (state.f.new ? 'Novedades' : state.f.featured ? 'Destacados' : 'Todo el menú');
    document.title = (cat ? cat.name : 'Menú') + ' · MEMIN';

    var sales = {};
    S.stats({ days: 30 }).topProducts.forEach(function (t) { sales[t.id] = t.qty; });
    var list = S.db.products.filter(function (p) {
      if (!p.active) return false;
      var c = S.category(p.category); if (!c || !c.active) return false;
      if (state.cat === 'promociones') { if (!S.isPromo(p, bId)) return false; }
      else if (state.cat && p.category !== state.cat) return false;
      if (state.q) { var t = norm(p.name + ' ' + p.desc + ' ' + p.tags.join(' ') + ' ' + (c ? c.name : '')); if (norm(state.q).split(/\s+/).some(function (w) { return t.indexOf(w) < 0; })) return false; }
      if (state.f.avail && !S.availableIn(p, bId)) return false;
      if (state.f.promo && !S.isPromo(p, bId)) return false;
      if (state.f.new && !p.isNew) return false;
      if (state.f.featured && !p.featured) return false;
      return true;
    });
    var price = function (p) { return S.priceFrom(p, bId).unit; };
    var sorters = {
      rec: function (a, b) { return (b.featured - a.featured) || ((S.category(a.category) || {}).order - (S.category(b.category) || {}).order); },
      best: function (a, b) { return (sales[b.id] || 0) - (sales[a.id] || 0); },
      asc: function (a, b) { return price(a) - price(b); },
      desc: function (a, b) { return price(b) - price(a); },
      name: function (a, b) { return a.name.localeCompare(b.name, 'es'); }
    };
    list.sort(sorters[state.sort] || sorters.rec);
    // Los no disponibles (agotados o fuera de la sucursal) van al final
    list.sort(function (a, b) { return S.availableIn(b, bId) - S.availableIn(a, bId); });
    var avail = list.filter(function (p) { return S.availableIn(p, bId); }).length;
    ui.$('#info').textContent = list.length ? list.length + ' producto' + (list.length === 1 ? '' : 's') + (avail < list.length ? ' · ' + (list.length - avail) + ' no disponible' + (list.length - avail === 1 ? '' : 's') + ' en ' + S.branch(bId).name : '') + ' · Precios de demostración' : '';
    ui.$('#grid').innerHTML = list.length ? list.map(function (p) { return ui.productCard(p, bId); }).join('') :
      '<div style="grid-column:1/-1">' + ui.empty('search', 'No encontramos productos', 'Prueba con otra palabra o quita algún filtro.', '<button class="btn secondary" data-clear>Quitar filtros</button>') + '</div>';
    M.paintIcons();
    syncUrl();
  }

  var deb;
  ui.$('#q').addEventListener('input', function (e) { clearTimeout(deb); deb = setTimeout(function () { state.q = e.target.value.trim(); render(); }, 180); });
  ui.$('#sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-f]'); if (f) { state.f[f.dataset.f] = !state.f[f.dataset.f]; render(); }
    var c = e.target.closest('[data-cat]'); if (c) { e.preventDefault(); state.cat = c.dataset.cat; render(); }
    if (e.target.closest('[data-clear]')) { state = { cat: '', q: '', sort: 'rec', f: {} }; ui.$('#q').value = ''; ui.$('#sort').value = 'rec'; render(); }
  });
  render();
  S.onChange(function (m) { if (m.type === 'db' || m.reason === 'prefs') render(); });
})();

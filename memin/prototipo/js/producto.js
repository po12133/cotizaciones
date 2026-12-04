/* MEMIN ONLINE — detalle y personalización de producto. */
(function () {
  'use strict';
  var M = window.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon;
  ui.storeShell('menu.html');
  var id = ui.param('id');
  var editId = ui.param('edit');
  var p = S.product(id);
  var sel, qty = 1, note = '';

  function meta(name, val, prop) {
    var el = document.querySelector('meta[' + (prop ? 'property' : 'name') + '="' + name + '"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute(prop ? 'property' : 'name', name); document.head.appendChild(el); }
    el.setAttribute('content', val);
  }

  if (!p || !p.active) {
    ui.$('#pd').innerHTML = ui.empty('cup-soda', 'Producto no encontrado', 'Puede que ya no esté en el menú.', '<a class="btn" href="menu.html">Ver menú</a>');
    M.paintIcons();
    return;
  }
  var editing = editId ? S.cart().find(function (l) { return l.lineId === editId; }) : null;
  sel = editing ? JSON.parse(JSON.stringify(editing.sel)) : S.defaultSelection(p);
  if (editing) { qty = editing.qty; note = editing.note || ''; }
  document.title = p.name + ' · MEMIN';
  meta('description', p.desc);
  meta('og:title', p.name + ' · MEMIN', true);
  meta('og:description', p.desc, true);
  meta('og:image', new URL(p.img, location.href).href, true);
  S.track('view_item', { productId: p.id });

  function render() {
    var bId = S.prefs().branchId, b = S.branch(bId);
    var pr = S.unitPrice(p, sel, bId);
    var avail = S.availableIn(p, bId);
    var cat = S.category(p.category);
    var groups = S.groupsOf(p);
    var badges = (p.isNew ? '<span class="badge solid">Nuevo</span>' : '') + (pr.promo ? '<span class="badge pink">' + esc(pr.promo.label) + '</span>' : '') + (S.has2x1(p, bId) ? '<span class="badge pink">2x1</span>' : '') + (p.soldOut ? '<span class="badge danger">Agotado</span>' : '');
    var html = '<div class="pd">' +
      '<div class="pd-media"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + ' (imagen provisional)" width="600" height="600"><span class="pbadges">' + badges + '</span></div>' +
      '<div class="pd-info">' +
      '<nav class="small" aria-label="Ruta"><a href="menu.html">Menú</a> / <a href="menu.html?cat=' + p.category + '">' + esc(cat ? cat.name : '') + '</a></nav>' +
      '<h1>' + esc(p.name) + '</h1>' +
      '<div class="row wrap" style="gap:6px;margin-bottom:10px">' + p.tags.map(function (t) { return '<span class="badge brand">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="pd-price"><span id="unit">' + money(pr.unit) + '</span>' + (pr.promo ? '<s>' + money(pr.before) + '</s>' : '') + '</div>' +
      '<p style="margin-top:10px">' + esc(p.desc) + '</p>' +
      (!avail ? '<div class="notice ' + (p.soldOut ? 'danger' : 'warn') + '">' + icon('triangle-alert') + '<p>' + (p.soldOut ? 'Este producto está agotado por ahora.' : 'No está disponible en <strong>' + esc(b.name) + '</strong>. Disponible en: ' + esc(p.branches.map(function (x) { return S.branch(x).name; }).join(', ')) + '.') + (p.soldOut ? '' : ' <button class="btn xs secondary" data-branch-picker>Cambiar sucursal</button>') + '</p></div>' : '') +
      '<form id="opts" novalidate>' + groups.map(function (gr) {
        var isSugar = gr.id === 'sugar';
        return '<fieldset class="opt-group' + (isSugar ? ' sugar-scale' : '') + '" data-group="' + gr.id + '" style="margin-inline:0">' +
          '<legend class="sr-only">' + esc(gr.name) + '</legend>' +
          '<div class="opt-head"><h3>' + esc(gr.name) + '</h3><span class="badge ' + (gr.required ? 'warn' : 'muted') + '">' + (gr.required ? 'Obligatorio' : 'Opcional') + (gr.type === 'multi' && gr.max ? ' · hasta ' + gr.max : '') + '</span></div>' +
          '<div class="opts">' + gr.choices.map(function (c) {
            var checked = gr.type === 'single' ? sel[gr.id] === c.id : (sel[gr.id] || []).indexOf(c.id) >= 0;
            return '<label class="opt"><input type="' + (gr.type === 'single' ? 'radio' : 'checkbox') + '" name="' + gr.id + '" value="' + c.id + '"' + (checked ? ' checked' : '') + '><span>' + esc(c.label) + (c.price ? '<em>+' + money(c.price) + '</em>' : '') + '</span></label>';
          }).join('') + '</div><span class="err" data-err="' + gr.id + '" role="alert"></span></fieldset>';
      }).join('') +
      '<label class="field" style="margin-top:14px"><span>Observaciones para este producto</span><textarea class="textarea" id="note" maxlength="140" placeholder="Ej.: sin bombilla, bien frío">' + esc(note) + '</textarea></label>' +
      '</form>' +
      '<div class="add-bar"><div class="qty" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Quitar uno">' + icon('minus') + '</button><output id="qty" aria-live="polite">' + qty + '</output><button type="button" data-q="1" aria-label="Agregar uno">' + icon('plus') + '</button></div>' +
      '<button class="btn" id="add"' + (!avail ? ' disabled' : '') + '>' + icon(editing ? 'check' : 'shopping-bag') + '<span>' + (editing ? 'Actualizar' : 'Agregar') + ' · <b id="tot">' + money(pr.unit * qty) + '</b></span></button></div>' +
      '<div class="row wrap" style="margin-top:12px"><button class="btn ghost sm" data-share>' + icon('share-2', { size: 16 }) + 'Compartir producto</button><button class="btn ghost sm" data-copy>' + icon('link', { size: 16 }) + 'Copiar enlace directo</button></div>' +
      '<div id="xsell"></div>' +
      '</div></div>';
    ui.$('#pd').innerHTML = html;
    renderXsell();
    var rel = (p.related || []).map(S.product).filter(function (x) { return x && x.active; });
    if (rel.length < 4) S.db.products.filter(function (x) { return x.category === p.category && x.id !== p.id && x.active && rel.indexOf(x) < 0; }).forEach(function (x) { rel.push(x); });
    ui.$('#related-sec').hidden = !rel.length;
    ui.$('#related').innerHTML = rel.slice(0, 6).map(function (x) { return ui.productCard(x, bId); }).join('');
    M.paintIcons();
  }

  function renderXsell() {
    var rules = S.db.settings.crossSell.filter(function (r) { return r.active && r.suggest !== p.id && (r.when.category === p.category || r.when.product === p.id); });
    ui.$('#xsell').innerHTML = rules.map(function (r) {
      var sp = S.product(r.suggest);
      if (!sp || !S.availableIn(sp, S.prefs().branchId)) return '';
      return '<div class="xsell"><img src="' + esc(sp.img) + '" alt=""><div><b>' + esc(r.text) + '</b><small>' + esc(sp.name) + ' · ' + money(S.priceFrom(sp, S.prefs().branchId).unit) + '</small></div>' +
        (S.groupsOf(sp).some(function (gr) { return gr.required && gr.type === 'multi'; }) ? '<a class="btn sm" href="producto.html?id=' + sp.id + '">Ver</a>' : '<button class="btn sm" data-xadd="' + sp.id + '">' + icon('plus', { size: 16 }) + 'Agregar</button>') + '</div>';
    }).join('');
  }

  function readSel() {
    S.groupsOf(p).forEach(function (gr) {
      var inputs = ui.$$('input[name="' + gr.id + '"]');
      if (gr.type === 'single') { var c = inputs.find(function (i) { return i.checked; }); sel[gr.id] = c ? c.value : null; }
      else sel[gr.id] = inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
    });
    note = ui.$('#note').value.trim();
  }
  function updatePrice() {
    var pr = S.unitPrice(p, sel, S.prefs().branchId);
    ui.$('#unit').textContent = money(pr.unit);
    ui.$('#tot').textContent = money(pr.unit * qty);
    ui.$('#qty').textContent = qty;
    ui.$('[data-q="-1"]').disabled = qty <= 1;
    // Límite de toppings
    S.groupsOf(p).forEach(function (gr) {
      if (gr.type !== 'multi' || !gr.max) return;
      var inputs = ui.$$('input[name="' + gr.id + '"]');
      var n = inputs.filter(function (i) { return i.checked; }).length;
      inputs.forEach(function (i) { i.disabled = !i.checked && n >= gr.max; });
    });
  }

  document.addEventListener('change', function (e) {
    if (!e.target.closest('#opts')) return;
    readSel();
    var gEl = e.target.closest('[data-group]');
    if (gEl) { gEl.classList.remove('invalid'); ui.$('[data-err="' + gEl.dataset.group + '"]').textContent = ''; }
    updatePrice();
  });
  document.addEventListener('click', function (e) {
    var qb = e.target.closest('[data-q]');
    if (qb) { qty = Math.max(1, Math.min(20, qty + Number(qb.dataset.q))); updatePrice(); }
    if (e.target.closest('#add')) add();
    if (e.target.closest('[data-share]')) ui.share(p.name + ' · MEMIN', 'producto.html?id=' + p.id);
    if (e.target.closest('[data-copy]')) ui.copy(new URL('producto.html?id=' + p.id, location.href).href, 'Enlace directo copiado');
    var x = e.target.closest('[data-xadd]');
    if (x) { var sp = S.product(x.dataset.xadd); S.addToCart(sp.id, S.defaultSelection(sp), 1, ''); ui.toast(sp.name + ' agregado al carrito'); x.disabled = true; x.innerHTML = icon('check', { size: 16 }) + 'Agregado'; }
  });

  function add() {
    readSel();
    var errors = S.validateSelection(p, sel);
    var keys = Object.keys(errors);
    ui.$$('.opt-group').forEach(function (el) { var k = el.dataset.group; el.classList.toggle('invalid', !!errors[k]); ui.$('[data-err="' + k + '"]').textContent = errors[k] || ''; });
    if (keys.length) { var first = ui.$('[data-group="' + keys[0] + '"]'); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); ui.toast('Completa las opciones obligatorias', 'warn'); return; }
    if (editing) {
      S.updateLine(editing.lineId, { sel: sel, qty: qty, note: note });
      ui.toast('Producto actualizado');
      location.href = 'carrito.html';
      return;
    }
    S.addToCart(p.id, JSON.parse(JSON.stringify(sel)), qty, note);
    var total = money(S.unitPrice(p, sel, S.prefs().branchId).unit * qty);
    var m = ui.modal({
      title: '¡Agregado al carrito!',
      body: '<div class="row" style="align-items:flex-start"><img src="' + esc(p.img) + '" alt="" width="72" height="72" style="border-radius:12px"><div><b>' + qty + ' × ' + esc(p.name) + '</b><p class="small muted" style="margin:2px 0 0">' + esc(S.selectionLabels(p, sel).map(function (l) { return l.label; }).join(' · ')) + '</p><b class="price">' + total + '</b></div></div><div id="m-xsell"></div>' +
        '<p class="tiny muted" style="margin-top:12px">¿Quieres otra igual pero con otra personalización? Cambia las opciones y vuelve a agregar: se guardará como una línea distinta.</p>',
      foot: '<button class="btn secondary" data-close>Seguir comprando</button><a class="btn" href="carrito.html">' + icon('shopping-bag') + 'Ver carrito</a>'
    });
    m.el.querySelector('#m-xsell').innerHTML = ui.$('#xsell').innerHTML;
    qty = 1; ui.$('#note').value = ''; updatePrice();
  }

  render();
  updatePrice();
  S.onChange(function (m) { if (m.type === 'db' || m.reason === 'prefs') { readSel(); render(); updatePrice(); } });
})();

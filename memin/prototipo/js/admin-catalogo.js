/* MEMIN ONLINE — panel: productos, variaciones y complementos, categorías, promociones/combos/cupones y sucursales. */
(function (g) {
  'use strict';
  var M = g.MI, S = M.store, ui = M.ui, esc = M.esc, money = M.money, icon = M.icon, A = M.adm;
  var DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function slug(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'item'; }
  function uniqueId(base, exists) { var id = base, i = 2; while (exists(id)) id = base + '-' + i++; return id; }
  function isManager() { return S.currentUser().role === 'manager'; }

  /* ---------- Productos ---------- */
  var prodF = { q: '', cat: '', st: '', tab: 'productos' };
  A.views.productos = function (el) {
    var tabs = '<div class="tabs" role="tablist" style="margin-bottom:14px"><button class="tab" role="tab" data-ptab="productos" aria-selected="' + (prodF.tab === 'productos') + '">' + icon('cup-soda', { size: 16 }) + 'Productos</button><button class="tab" role="tab" data-ptab="opciones" aria-selected="' + (prodF.tab === 'opciones') + '">' + icon('sliders-horizontal', { size: 16 }) + 'Variaciones y complementos</button><button class="tab" role="tab" data-ptab="ventacruzada" aria-selected="' + (prodF.tab === 'ventacruzada') + '">' + icon('sparkles', { size: 16 }) + 'Venta cruzada</button></div>';
    el.innerHTML = tabs + '<div id="ptab"></div>';
    el.querySelectorAll('[data-ptab]').forEach(function (b) { b.addEventListener('click', function () { prodF.tab = b.dataset.ptab; A.render(); }); });
    var box = ui.$('#ptab');
    if (prodF.tab === 'opciones') return optionGroupsView(box);
    if (prodF.tab === 'ventacruzada') return crossSellView(box);
    var bf = A.branchFilter();
    var q = prodF.q.toLowerCase();
    var list = S.db.products.filter(function (p) {
      if (prodF.cat && p.category !== prodF.cat) return false;
      if (prodF.st === 'active' && !p.active) return false;
      if (prodF.st === 'inactive' && p.active) return false;
      if (prodF.st === 'soldout' && !p.soldOut) return false;
      if (bf && p.branches.indexOf(bf) < 0 && prodF.st !== 'all') { /* se muestran igual: el encargado decide disponibilidad */ }
      return !q || (p.name + ' ' + p.desc).toLowerCase().indexOf(q) >= 0;
    });
    var mgr = isManager();
    box.innerHTML = A.panel('Productos (' + list.length + ')', 'cup-soda',
      '<div class="filters-bar"><input class="input search-in" id="pq" type="search" placeholder="Buscar producto" value="' + esc(prodF.q) + '" aria-label="Buscar producto">' +
      '<select class="select" id="pcat" aria-label="Categoría"><option value="">Todas las categorías</option>' + S.db.categories.filter(function (c) { return !c.virtual; }).map(function (c) { return '<option value="' + c.id + '"' + (prodF.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
      '<select class="select" id="pst" aria-label="Estado"><option value="">Todos</option><option value="active">Activos</option><option value="inactive">Inactivos</option><option value="soldout">Agotados</option></select></div>' +
      (mgr ? '<div class="notice" style="margin-bottom:10px">' + icon('info') + '<p>Como encargado puedes marcar productos como agotados y cambiar la disponibilidad en tu sucursal. Crear o editar productos es solo del administrador general.</p></div>' : '') +
      '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Producto</th><th>Categoría</th><th class="r">Precio</th><th>Sucursales</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>' +
      list.map(function (p) {
        var cat = S.category(p.category);
        return '<tr data-pid="' + p.id + '"><td data-l="Producto"><div class="cell-prod"><img class="thumb" src="' + esc(p.img) + '" alt=""><div><b>' + esc(p.name) + '</b><span class="tiny muted">' + S.groupsOf(p).length + ' grupos de opciones' + (p.featured ? ' · Destacado' : '') + (p.isNew ? ' · Nuevo' : '') + '</span></div></div></td>' +
          '<td data-l="Categoría">' + esc(cat ? cat.name : '—') + '</td><td data-l="Precio" class="r num">' + money(p.price) + (p.discount && p.discount.value ? '<br><span class="badge pink">' + (p.discount.type === 'percent' ? '-' + p.discount.value + '%' : '-' + money(p.discount.value)) + '</span>' : '') + '</td>' +
          '<td data-l="Sucursales" class="tiny">' + esc(p.branches.map(A.branchName).join(', ') || 'Ninguna') + '</td>' +
          '<td data-l="Estado">' + (p.active ? '<span class="badge ok">Activo</span>' : '<span class="badge muted">Inactivo</span>') + (p.soldOut ? ' <span class="badge danger">Agotado</span>' : '') + '</td>' +
          '<td data-l="Acciones"><div class="actions">' +
          '<button class="btn xs ' + (p.soldOut ? 'ok' : 'secondary') + '" data-act="soldout" title="' + (p.soldOut ? 'Marcar disponible' : 'Marcar agotado') + '">' + (p.soldOut ? 'Hay stock' : 'Agotado') + '</button>' +
          (mgr ? '<button class="btn xs secondary" data-act="branchtoggle">' + (p.branches.indexOf(S.currentUser().branchId) >= 0 ? 'Quitar de mi sucursal' : 'Vender en mi sucursal') + '</button>' :
            '<button class="btn xs secondary" data-act="active">' + (p.active ? 'Desactivar' : 'Activar') + '</button><button class="btn xs" data-act="edit" aria-label="Editar ' + esc(p.name) + '">' + icon('pencil', { size: 14 }) + '</button><button class="btn xs danger" data-act="delete" aria-label="Eliminar ' + esc(p.name) + '">' + icon('trash-2', { size: 14 }) + '</button>') +
          '</div></td></tr>';
      }).join('') + '</tbody></table></div>',
      mgr ? '' : '<button class="btn sm" id="new-prod">' + icon('plus', { size: 16 }) + 'Nuevo producto</button>');
    ui.$('#pst').value = prodF.st;
    var deb;
    ui.$('#pq').addEventListener('input', function (e) { clearTimeout(deb); deb = setTimeout(function () { prodF.q = e.target.value; A.render(); var i = ui.$('#pq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
    ui.$('#pcat').addEventListener('change', function (e) { prodF.cat = e.target.value; A.render(); });
    ui.$('#pst').addEventListener('change', function (e) { prodF.st = e.target.value; A.render(); });
    var np = ui.$('#new-prod'); if (np) np.addEventListener('click', function () { productForm(null); });
    box.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = S.product(b.closest('[data-pid]').dataset.pid), act = b.dataset.act;
        if (act === 'edit') return productForm(p);
        if (act === 'soldout') { p.soldOut = !p.soldOut; S.save('product'); ui.toast(p.name + (p.soldOut ? ' marcado como agotado' : ' disponible otra vez')); }
        if (act === 'active') { p.active = !p.active; S.save('product'); ui.toast(p.name + (p.active ? ' activado' : ' desactivado')); }
        if (act === 'branchtoggle') { var bid = S.currentUser().branchId, i = p.branches.indexOf(bid); if (i >= 0) p.branches.splice(i, 1); else p.branches.push(bid); S.save('product'); ui.toast('Disponibilidad actualizada'); }
        if (act === 'delete') return ui.confirm('Eliminar producto', '¿Eliminar "' + p.name + '"? Los pedidos anteriores conservan sus datos.', 'Eliminar', true).then(function (ok) { if (ok) { S.db.products = S.db.products.filter(function (x) { return x !== p; }); S.db.products.forEach(function (x) { x.related = x.related.filter(function (r) { return r !== p.id; }); }); S.save('product'); ui.toast('Producto eliminado'); A.render(); } });
        A.render();
      });
    });
  };
  A.productForm = productForm;

  function productForm(p, preset) {
    var isNew = !p;
    p = p || Object.assign({ id: '', category: 'bubble-tea', name: '', desc: '', price: 18, img: '../recursos/productos/bt-maracuya.svg', groups: ['size', 'sugar', 'ice', 'pearls', 'toppings'], tags: [], active: true, soldOut: false, featured: false, isNew: true, branches: S.db.branches.map(function (b) { return b.id; }), related: [], discount: null }, preset || {});
    var img = p.img;
    var body = '<form id="pf" novalidate><div class="form-grid">' +
      '<div class="full img-edit"><img id="pf-img" src="' + esc(img) + '" alt="Foto del producto"><div><label class="btn sm secondary" style="cursor:pointer">' + icon('upload', { size: 16 }) + 'Subir foto<input type="file" accept="image/*" id="pf-file" class="sr-only"></label><p class="tiny muted" style="margin:6px 0 0">Se reduce a 480 px y se guarda en el navegador (demo).</p></div></div>' +
      '<label class="field full"><span>Nombre *</span><input class="input" name="name" value="' + esc(p.name) + '" required maxlength="60"><span class="err" data-err="name"></span></label>' +
      '<label class="field full"><span>Descripción</span><textarea class="textarea" name="desc" maxlength="200">' + esc(p.desc) + '</textarea></label>' +
      '<label class="field"><span>Categoría</span><select class="select" name="category">' + S.db.categories.filter(function (c) { return !c.virtual; }).map(function (c) { return '<option value="' + c.id + '"' + (p.category === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>Precio base (Bs) *</span><input class="input" type="number" name="price" min="0" step="0.5" value="' + p.price + '" required><span class="err" data-err="price"></span></label>' +
      '<label class="field"><span>Descuento del producto</span><select class="select" name="dtype"><option value="">Sin descuento</option><option value="percent"' + (p.discount && p.discount.type === 'percent' ? ' selected' : '') + '>Porcentaje</option><option value="fixed"' + (p.discount && p.discount.type === 'fixed' ? ' selected' : '') + '>Monto fijo</option></select></label>' +
      '<label class="field"><span>Valor del descuento</span><input class="input" type="number" name="dvalue" min="0" step="0.5" value="' + (p.discount ? p.discount.value : '') + '"></label>' +
      '<label class="field full"><span>Etiquetas (separadas por coma)</span><input class="input" name="tags" value="' + esc(p.tags.join(', ')) + '"></label>' +
      '<div class="full chk-grid" style="margin-bottom:14px"><label class="check"><input type="checkbox" name="active"' + (p.active ? ' checked' : '') + '>Activo</label><label class="check"><input type="checkbox" name="soldOut"' + (p.soldOut ? ' checked' : '') + '>Agotado</label><label class="check"><input type="checkbox" name="featured"' + (p.featured ? ' checked' : '') + '>Destacado</label><label class="check"><input type="checkbox" name="isNew"' + (p.isNew ? ' checked' : '') + '>Nuevo</label></div>' +
      '<fieldset class="fieldset full"><legend>Variaciones y complementos</legend><div class="chk-grid">' + Object.keys(S.db.optionGroups).map(function (k) { var gr = S.db.optionGroups[k]; return '<label class="check"><input type="checkbox" name="groups[]" value="' + k + '"' + (p.groups.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + esc(gr.name) + ' <span class="tiny muted">(' + (gr.required ? 'oblig.' : 'opcional') + ', ' + gr.choices.length + ')</span></span></label>'; }).join('') + '</div></fieldset>' +
      '<fieldset class="fieldset full"><legend>Disponible en sucursales</legend><div class="chk-grid">' + S.db.branches.map(function (b) { return '<label class="check"><input type="checkbox" name="branches[]" value="' + b.id + '"' + (p.branches.indexOf(b.id) >= 0 ? ' checked' : '') + '>' + esc(b.name) + '</label>'; }).join('') + '</div></fieldset>' +
      '<fieldset class="fieldset full"><legend>Productos relacionados</legend><div class="chk-grid">' + S.db.products.filter(function (x) { return x.id !== p.id; }).map(function (x) { return '<label class="check"><input type="checkbox" name="related[]" value="' + x.id + '"' + (p.related.indexOf(x.id) >= 0 ? ' checked' : '') + '>' + esc(x.name) + '</label>'; }).join('') + '</div></fieldset>' +
      '</div></form>';
    var m = ui.modal({ title: isNew ? 'Nuevo producto' : 'Editar ' + p.name, wide: true, body: body, foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>' + icon('check') + 'Guardar</button>' });
    m.el.querySelector('#pf-file').addEventListener('change', function (e) {
      A.imageToData(e.target.files[0]).then(function (d) { img = d; m.el.querySelector('#pf-img').src = d; ui.toast('Foto lista. Guarda para aplicar.'); }).catch(function (err) { ui.toast(err.message, 'error'); });
    });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var f = A.readForm(m.el.querySelector('#pf'));
      var err = {};
      if (!f.name || f.name.length < 2) err.name = 'Escribe un nombre.';
      if (f.price == null || f.price < 0) err.price = 'Precio no válido.';
      m.el.querySelectorAll('[data-err]').forEach(function (x) { x.textContent = err[x.dataset.err] || ''; });
      if (Object.keys(err).length) return;
      var target = isNew ? {} : S.product(p.id);
      Object.assign(target, {
        name: f.name, desc: f.desc, category: f.category, price: f.price, img: img, groups: f.groups, branches: f.branches, related: f.related,
        tags: f.tags ? f.tags.split(',').map(function (t) { return t.trim(); }).filter(Boolean) : [], active: f.active, soldOut: f.soldOut, featured: f.featured, isNew: f.isNew,
        discount: f.dtype && f.dvalue ? { type: f.dtype, value: f.dvalue } : null
      });
      if (isNew) { target.id = uniqueId(slug(f.name), function (x) { return !!S.product(x); }); S.db.products.push(target); }
      if (!S.save('product')) return;
      ui.toast(isNew ? 'Producto creado' : 'Producto actualizado');
      m.close(); A.render();
    });
  }

  function optionGroupsView(box) {
    var groups = S.db.optionGroups;
    box.innerHTML = A.panel('Variaciones y complementos', 'sliders-horizontal', '<p class="small muted">Grupos reutilizables: tamaños, sabores, azúcar, hielo, leche, perlas y toppings. Cada grupo puede ser obligatorio u opcional, de una o varias opciones, y cada opción puede sumar al precio.</p>' +
      '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Grupo</th><th>Tipo</th><th>Opciones</th><th>Usado en</th><th class="r">Acciones</th></tr></thead><tbody>' +
      Object.keys(groups).map(function (k) { var gr = groups[k]; var used = S.db.products.filter(function (p) { return p.groups.indexOf(k) >= 0; }).length; return '<tr data-gid="' + k + '"><td data-l="Grupo"><b>' + esc(gr.name) + '</b><br><span class="tiny muted">' + esc(k) + '</span></td><td data-l="Tipo">' + (gr.required ? '<span class="badge warn">Obligatorio</span>' : '<span class="badge muted">Opcional</span>') + ' ' + (gr.type === 'single' ? 'Una opción' : 'Varias' + (gr.max ? ' (máx. ' + gr.max + ')' : '')) + '</td><td data-l="Opciones" class="tiny">' + esc(gr.choices.map(function (c) { return c.label + (c.price ? ' +' + c.price : ''); }).join(', ')) + '</td><td data-l="Usado en">' + used + ' productos</td><td data-l="Acciones"><div class="actions"><button class="btn xs" data-gedit>' + icon('pencil', { size: 14 }) + 'Editar</button></div></td></tr>'; }).join('') +
      '</tbody></table></div>', '<button class="btn sm" id="new-group">' + icon('plus', { size: 16 }) + 'Nuevo grupo</button>');
    box.querySelectorAll('[data-gedit]').forEach(function (b) { b.addEventListener('click', function () { groupForm(b.closest('[data-gid]').dataset.gid); }); });
    ui.$('#new-group').addEventListener('click', function () { groupForm(null); });
  }
  function groupForm(gid) {
    var gr = gid ? JSON.parse(JSON.stringify(S.db.optionGroups[gid])) : { id: '', name: '', type: 'multi', required: false, max: 3, choices: [{ id: 'op1', label: '', price: 0 }] };
    var rows = function () { return gr.choices.map(function (c, i) { return '<div class="row" style="margin-bottom:6px" data-ci="' + i + '"><input class="input" data-cl value="' + esc(c.label) + '" placeholder="Nombre de la opción" aria-label="Opción ' + (i + 1) + '"><input class="input" data-cp type="number" step="0.5" min="0" value="' + c.price + '" style="max-width:110px" aria-label="Precio adicional"><button type="button" class="btn xs ghost" data-crm aria-label="Quitar opción">' + icon('x', { size: 14 }) + '</button></div>'; }).join(''); };
    var m = ui.modal({
      title: gid ? 'Editar grupo: ' + gr.name : 'Nuevo grupo de opciones', wide: true,
      body: '<div class="form-grid"><label class="field"><span>Nombre del grupo</span><input class="input" id="g-name" value="' + esc(gr.name) + '"></label><label class="field"><span>Tipo</span><select class="select" id="g-type"><option value="single"' + (gr.type === 'single' ? ' selected' : '') + '>Elegir una opción</option><option value="multi"' + (gr.type === 'multi' ? ' selected' : '') + '>Elegir varias</option></select></label>' +
        '<label class="check field"><input type="checkbox" id="g-req"' + (gr.required ? ' checked' : '') + '>Obligatorio</label><label class="field"><span>Máximo (si es de varias)</span><input class="input" type="number" min="1" id="g-max" value="' + (gr.max || '') + '"></label></div>' +
        '<div class="field-label">Opciones y precio adicional (Bs)</div><div id="g-rows">' + rows() + '</div><button type="button" class="btn sm secondary" id="g-add">' + icon('plus', { size: 16 }) + 'Agregar opción</button>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    var sync = function () { m.el.querySelectorAll('[data-ci]').forEach(function (r) { var c = gr.choices[r.dataset.ci]; c.label = r.querySelector('[data-cl]').value.trim(); c.price = Number(r.querySelector('[data-cp]').value) || 0; }); };
    m.el.addEventListener('click', function (e) {
      if (e.target.closest('#g-add')) { sync(); gr.choices.push({ id: 'op' + Date.now().toString(36), label: '', price: 0 }); m.el.querySelector('#g-rows').innerHTML = rows(); M.paintIcons(); }
      var rm = e.target.closest('[data-crm]'); if (rm) { sync(); if (gr.choices.length > 1) gr.choices.splice(Number(rm.closest('[data-ci]').dataset.ci), 1); m.el.querySelector('#g-rows').innerHTML = rows(); }
      if (e.target.closest('[data-save]')) {
        sync();
        gr.name = m.el.querySelector('#g-name').value.trim();
        gr.type = m.el.querySelector('#g-type').value;
        gr.required = m.el.querySelector('#g-req').checked;
        gr.max = Number(m.el.querySelector('#g-max').value) || null;
        gr.choices = gr.choices.filter(function (c) { return c.label; });
        gr.choices.forEach(function (c) { if (!c.id || /^op/.test(c.id)) c.id = uniqueId(slug(c.label), function (x) { return gr.choices.filter(function (y) { return y.id === x; }).length > 0; }); });
        if (!gr.name || !gr.choices.length) return ui.toast('Ponle nombre y al menos una opción', 'warn');
        if (!gid) { gid = uniqueId(slug(gr.name), function (x) { return !!S.db.optionGroups[x]; }); gr.id = gid; }
        S.db.optionGroups[gid] = gr;
        S.save('options'); ui.toast('Grupo guardado'); m.close(); A.render();
      }
    });
  }
  function crossSellView(box) {
    var rules = S.db.settings.crossSell;
    box.innerHTML = A.panel('Venta cruzada (sin IA, reglas configurables)', 'sparkles', '<p class="small muted">Cuando el cliente ve o tiene en su carrito un producto de la categoría indicada, se sugiere el producto elegido con el texto configurado.</p>' +
      rules.map(function (r, i) {
        return '<div class="cat-row" data-ri="' + i + '"><label class="switch"><input type="checkbox" data-ron' + (r.active ? ' checked' : '') + '><span class="track"></span><span class="sr-only">Activa</span></label>' +
          '<select class="select" data-rcat style="width:auto" aria-label="Categoría">' + S.db.categories.filter(function (c) { return !c.virtual; }).map(function (c) { return '<option value="' + c.id + '"' + (r.when.category === c.id ? ' selected' : '') + '>Si compra: ' + esc(c.name) + '</option>'; }).join('') + '</select>' +
          '<select class="select" data-rsug style="width:auto" aria-label="Producto sugerido">' + S.db.products.map(function (p) { return '<option value="' + p.id + '"' + (r.suggest === p.id ? ' selected' : '') + '>Sugerir: ' + esc(p.name) + '</option>'; }).join('') + '</select>' +
          '<input class="input" data-rtxt value="' + esc(r.text) + '" aria-label="Texto de la sugerencia" style="flex:1;min-width:180px"></div>';
      }).join(''), '<button class="btn sm" id="cs-save">' + icon('check', { size: 16 }) + 'Guardar reglas</button>');
    ui.$('#cs-save').addEventListener('click', function () {
      box.querySelectorAll('[data-ri]').forEach(function (row) { var r = rules[row.dataset.ri]; r.active = row.querySelector('[data-ron]').checked; r.when = { category: row.querySelector('[data-rcat]').value }; r.suggest = row.querySelector('[data-rsug]').value; r.text = row.querySelector('[data-rtxt]').value.trim(); });
      S.save('settings'); ui.toast('Reglas de venta cruzada guardadas');
    });
  }

  /* ---------- Categorías ---------- */
  A.views.categorias = function (el) {
    var cats = S.db.categories.slice().sort(function (a, b) { return a.order - b.order; });
    el.innerHTML = A.panel('Categorías', 'layers', '<p class="small muted">Usa las flechas para cambiar el orden en que aparecen en la tienda. "Promociones" es automática: muestra los productos con promoción vigente.</p>' +
      cats.map(function (c, i) {
        var n = S.db.products.filter(function (p) { return p.category === c.id; }).length;
        return '<div class="cat-row" data-cid="' + c.id + '"><img src="' + esc(c.img) + '" alt=""><b>' + esc(c.name) + '<br><span class="tiny muted" style="font-weight:600">' + (c.virtual ? 'Automática' : n + ' productos') + '</span></b>' + (c.active ? '<span class="badge ok">Activa</span>' : '<span class="badge muted">Inactiva</span>') +
          '<div class="actions"><button class="btn xs ghost" data-cmv="-1" aria-label="Subir"' + (i === 0 ? ' disabled' : '') + '>' + icon('arrow-up', { size: 14 }) + '</button><button class="btn xs ghost" data-cmv="1" aria-label="Bajar"' + (i === cats.length - 1 ? ' disabled' : '') + '>' + icon('arrow-down', { size: 14 }) + '</button>' +
          '<button class="btn xs secondary" data-ctog>' + (c.active ? 'Desactivar' : 'Activar') + '</button><button class="btn xs" data-cedit aria-label="Editar">' + icon('pencil', { size: 14 }) + '</button>' + (c.virtual ? '' : '<button class="btn xs danger" data-cdel aria-label="Eliminar">' + icon('trash-2', { size: 14 }) + '</button>') + '</div></div>';
      }).join(''), '<button class="btn sm" id="new-cat">' + icon('plus', { size: 16 }) + 'Nueva categoría</button>');
    var reorder = function () { cats.forEach(function (c, i) { c.order = i + 1; }); };
    el.querySelectorAll('[data-cid]').forEach(function (row) {
      var c = S.category(row.dataset.cid);
      row.addEventListener('click', function (e) {
        var mv = e.target.closest('[data-cmv]');
        if (mv) { var i = cats.indexOf(c), j = i + Number(mv.dataset.cmv); cats.splice(i, 1); cats.splice(j, 0, c); reorder(); S.save('categories'); A.render(); }
        if (e.target.closest('[data-ctog]')) { c.active = !c.active; S.save('categories'); A.render(); }
        if (e.target.closest('[data-cedit]')) catForm(c);
        if (e.target.closest('[data-cdel]')) {
          var n = S.db.products.filter(function (p) { return p.category === c.id; }).length;
          if (n) return ui.toast('No se puede eliminar: tiene ' + n + ' productos. Muévelos a otra categoría primero.', 'warn');
          ui.confirm('Eliminar categoría', '¿Eliminar "' + c.name + '"?', 'Eliminar', true).then(function (ok) { if (ok) { S.db.categories = S.db.categories.filter(function (x) { return x !== c; }); S.save('categories'); A.render(); } });
        }
      });
    });
    ui.$('#new-cat').addEventListener('click', function () { catForm(null); });
  };
  function catForm(c) {
    var isNew = !c, img = c ? c.img : '../recursos/logos/memin-isotipo.svg';
    var m = ui.modal({
      title: isNew ? 'Nueva categoría' : 'Editar categoría',
      body: '<div class="img-edit" style="margin-bottom:14px"><img id="cf-img" src="' + esc(img) + '" alt=""><label class="btn sm secondary" style="cursor:pointer">' + icon('upload', { size: 16 }) + 'Cambiar imagen<input type="file" accept="image/*" class="sr-only" id="cf-file"></label></div>' +
        '<label class="field"><span>Nombre</span><input class="input" id="cf-name" value="' + esc(c ? c.name : '') + '"></label><label class="field"><span>Descripción</span><input class="input" id="cf-desc" value="' + esc(c ? c.desc : '') + '"></label>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    m.el.querySelector('#cf-file').addEventListener('change', function (e) { A.imageToData(e.target.files[0], 200).then(function (d) { img = d; m.el.querySelector('#cf-img').src = d; }).catch(function (er) { ui.toast(er.message, 'error'); }); });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var name = m.el.querySelector('#cf-name').value.trim();
      if (!name) return ui.toast('Escribe un nombre', 'warn');
      if (isNew) { c = { id: uniqueId(slug(name), function (x) { return !!S.category(x); }), order: S.db.categories.length + 1, active: true }; S.db.categories.push(c); }
      c.name = name; c.desc = m.el.querySelector('#cf-desc').value.trim(); c.img = img;
      S.save('categories'); ui.toast('Categoría guardada'); m.close(); A.render();
    });
  }

  /* ---------- Promociones, combos y cupones ---------- */
  var promoTab = 'promos';
  function dateIn(iso) { return iso ? iso.slice(0, 10) : ''; }
  A.views.promociones = function (el) {
    var now = new Date();
    var state = function (x) { return !x.active ? '<span class="badge muted">Inactiva</span>' : new Date(x.to) < now ? '<span class="badge muted">Vencida</span>' : new Date(x.from) > now ? '<span class="badge info">Programada</span>' : '<span class="badge ok">Vigente</span>'; };
    var tabs = '<div class="tabs" role="tablist" style="margin-bottom:14px">' + [['promos', 'Promociones', 'badge-percent'], ['combos', 'Combos', 'boxes'], ['cupones', 'Cupones', 'ticket']].map(function (t) { return '<button class="tab" role="tab" data-ptb="' + t[0] + '" aria-selected="' + (promoTab === t[0]) + '">' + icon(t[2], { size: 16 }) + t[1] + '</button>'; }).join('') + '</div>';
    var body;
    if (promoTab === 'promos') {
      body = A.panel('Promociones', 'badge-percent', '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Promoción</th><th>Tipo</th><th>Aplica a</th><th>Vigencia</th><th>Sucursales</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>' +
        S.db.promotions.map(function (p) { return '<tr data-prid="' + p.id + '"><td data-l="Promoción"><b>' + esc(p.name) + '</b><br><span class="tiny muted">' + esc(p.desc) + '</span></td><td data-l="Tipo">' + (p.type === '2x1' ? '2x1' : p.type === 'percent' ? p.value + '%' : money(p.value)) + '</td><td data-l="Aplica a">' + esc(p.target.product ? (S.product(p.target.product) || {}).name : 'Categoría ' + (S.category(p.target.category) || {}).name) + '</td><td data-l="Vigencia" class="tiny">' + esc(S.util.fmtDate(p.from)) + ' → ' + esc(S.util.fmtDate(p.to)) + '</td><td data-l="Sucursales" class="tiny">' + esc(p.branches.map(A.branchName).join(', ')) + '</td><td data-l="Estado">' + state(p) + '</td><td data-l="Acciones"><div class="actions"><button class="btn xs secondary" data-ptog>' + (p.active ? 'Desactivar' : 'Activar') + '</button><button class="btn xs" data-pedit aria-label="Editar">' + icon('pencil', { size: 14 }) + '</button><button class="btn xs danger" data-pdel aria-label="Eliminar">' + icon('trash-2', { size: 14 }) + '</button></div></td></tr>'; }).join('') +
        '</tbody></table></div>', '<button class="btn sm" id="new-promo">' + icon('plus', { size: 16 }) + 'Nueva promoción</button>');
    } else if (promoTab === 'combos') {
      var combos = S.db.products.filter(function (p) { return p.category === 'combos'; });
      body = A.panel('Combos', 'boxes', '<p class="small muted">Los combos son productos con grupos de elección (por ejemplo, elegir 2 bubble teas y 1 roll) y precio propio.</p><div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Combo</th><th class="r">Precio</th><th>Incluye (elecciones)</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>' +
        combos.map(function (p) { return '<tr data-pid="' + p.id + '"><td data-l="Combo"><div class="cell-prod"><img class="thumb" src="' + esc(p.img) + '" alt=""><div><b>' + esc(p.name) + '</b><span class="tiny muted">' + esc(p.desc) + '</span></div></div></td><td data-l="Precio" class="r num">' + money(p.price) + '</td><td data-l="Incluye" class="tiny">' + esc(S.groupsOf(p).map(function (g2) { return g2.name; }).join(' + ')) + '</td><td data-l="Estado">' + (p.active ? '<span class="badge ok">Activo</span>' : '<span class="badge muted">Inactivo</span>') + '</td><td data-l="Acciones"><div class="actions"><button class="btn xs" data-cbedit>' + icon('pencil', { size: 14 }) + 'Editar</button></div></td></tr>'; }).join('') +
        '</tbody></table></div>', '<button class="btn sm" id="new-combo">' + icon('plus', { size: 16 }) + 'Nuevo combo</button>');
    } else {
      body = A.panel('Cupones', 'ticket', '<div class="table-wrap mobile-cards"><table class="tbl"><thead><tr><th>Código</th><th>Descuento</th><th class="r">Compra mín.</th><th>Vigencia</th><th class="r">Usos</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>' +
        S.db.coupons.map(function (c) { return '<tr data-code="' + esc(c.code) + '"><td data-l="Código"><b>' + esc(c.code) + '</b><br><span class="tiny muted">' + esc(c.desc) + '</span></td><td data-l="Descuento">' + (c.type === 'percent' ? c.value + '%' : c.type === 'fixed' ? money(c.value) : 'Delivery gratis') + '</td><td data-l="Compra mín." class="r num">' + money(c.minOrder) + '</td><td data-l="Vigencia" class="tiny">' + esc(S.util.fmtDate(c.from)) + ' → ' + esc(S.util.fmtDate(c.to)) + '</td><td data-l="Usos" class="r num">' + c.uses + ' / ' + (c.maxUses || '∞') + '</td><td data-l="Estado">' + state(c) + '</td><td data-l="Acciones"><div class="actions"><button class="btn xs secondary" data-ctg>' + (c.active ? 'Desactivar' : 'Activar') + '</button><button class="btn xs" data-cpedit aria-label="Editar">' + icon('pencil', { size: 14 }) + '</button><button class="btn xs danger" data-cpdel aria-label="Eliminar">' + icon('trash-2', { size: 14 }) + '</button></div></td></tr>'; }).join('') +
        '</tbody></table></div>', '<button class="btn sm" id="new-coupon">' + icon('plus', { size: 16 }) + 'Nuevo cupón</button>');
    }
    el.innerHTML = tabs + body;
    el.querySelectorAll('[data-ptb]').forEach(function (b) { b.addEventListener('click', function () { promoTab = b.dataset.ptb; A.render(); }); });
    el.querySelectorAll('[data-prid]').forEach(function (row) {
      var p = S.db.promotions.find(function (x) { return x.id === row.dataset.prid; });
      row.addEventListener('click', function (e) {
        if (e.target.closest('[data-ptog]')) { p.active = !p.active; S.save('promo'); A.render(); }
        if (e.target.closest('[data-pedit]')) promoForm(p);
        if (e.target.closest('[data-pdel]')) ui.confirm('Eliminar promoción', '¿Eliminar "' + p.name + '"?', 'Eliminar', true).then(function (ok) { if (ok) { S.db.promotions = S.db.promotions.filter(function (x) { return x !== p; }); S.save('promo'); A.render(); } });
      });
    });
    el.querySelectorAll('[data-cbedit]').forEach(function (b) { b.addEventListener('click', function () { productForm(S.product(b.closest('[data-pid]').dataset.pid)); }); });
    var nc = ui.$('#new-combo'); if (nc) nc.addEventListener('click', function () { productForm(null, { category: 'combos', groups: ['comboDrink1', 'comboRoll'], price: 30, img: '../recursos/productos/cb-duo.svg', name: '' }); });
    el.querySelectorAll('[data-code]').forEach(function (row) {
      var c = S.db.coupons.find(function (x) { return x.code === row.dataset.code; });
      row.addEventListener('click', function (e) {
        if (e.target.closest('[data-ctg]')) { c.active = !c.active; S.save('coupon'); A.render(); }
        if (e.target.closest('[data-cpedit]')) couponForm(c);
        if (e.target.closest('[data-cpdel]')) ui.confirm('Eliminar cupón', '¿Eliminar el cupón ' + c.code + '?', 'Eliminar', true).then(function (ok) { if (ok) { S.db.coupons = S.db.coupons.filter(function (x) { return x !== c; }); S.save('coupon'); A.render(); } });
      });
    });
    var np = ui.$('#new-promo'); if (np) np.addEventListener('click', function () { promoForm(null); });
    var ncp = ui.$('#new-coupon'); if (ncp) ncp.addEventListener('click', function () { couponForm(null); });
  };
  function branchChecks(sel) { return '<fieldset class="fieldset full"><legend>Sucursales</legend><div class="chk-grid">' + S.db.branches.map(function (b) { return '<label class="check"><input type="checkbox" name="branches[]" value="' + b.id + '"' + (sel.indexOf(b.id) >= 0 ? ' checked' : '') + '>' + esc(b.name) + '</label>'; }).join('') + '</div></fieldset>'; }
  function promoForm(p) {
    var isNew = !p, now = new Date();
    p = p || { id: '', name: '', desc: '', type: 'percent', value: 10, target: { category: 'bubble-tea' }, minOrder: 0, from: now.toISOString(), to: new Date(now.getTime() + 14 * 86400000).toISOString(), branches: S.db.branches.map(function (b) { return b.id; }), active: true, color: 'pink' };
    var tgt = p.target.product ? 'p:' + p.target.product : 'c:' + p.target.category;
    var m = ui.modal({
      title: isNew ? 'Nueva promoción' : 'Editar promoción', wide: true,
      body: '<form id="prf" class="form-grid" novalidate><label class="field full"><span>Nombre *</span><input class="input" name="name" value="' + esc(p.name) + '"></label><label class="field full"><span>Descripción</span><input class="input" name="desc" value="' + esc(p.desc) + '"></label>' +
        '<label class="field"><span>Tipo</span><select class="select" name="type"><option value="percent"' + (p.type === 'percent' ? ' selected' : '') + '>Descuento porcentual</option><option value="fixed"' + (p.type === 'fixed' ? ' selected' : '') + '>Descuento fijo (Bs)</option><option value="2x1"' + (p.type === '2x1' ? ' selected' : '') + '>2x1</option></select></label>' +
        '<label class="field"><span>Valor</span><input class="input" type="number" name="value" min="0" step="0.5" value="' + (p.value || '') + '"><span class="hint">No aplica al 2x1.</span></label>' +
        '<label class="field full"><span>Aplica a</span><select class="select" name="target"><optgroup label="Categorías">' + S.db.categories.filter(function (c) { return !c.virtual; }).map(function (c) { return '<option value="c:' + c.id + '"' + (tgt === 'c:' + c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</optgroup><optgroup label="Productos">' + S.db.products.map(function (x) { return '<option value="p:' + x.id + '"' + (tgt === 'p:' + x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</optgroup></select></label>' +
        '<label class="field"><span>Desde</span><input class="input" type="date" name="from" value="' + dateIn(p.from) + '"></label><label class="field"><span>Hasta</span><input class="input" type="date" name="to" value="' + dateIn(p.to) + '"></label>' +
        '<label class="field"><span>Compra mínima (Bs)</span><input class="input" type="number" name="minOrder" min="0" value="' + (p.minOrder || 0) + '"></label><label class="check field"><input type="checkbox" name="active"' + (p.active ? ' checked' : '') + '>Activa</label>' +
        branchChecks(p.branches) + '</form>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var f = A.readForm(m.el.querySelector('#prf'));
      if (!f.name) return ui.toast('Escribe un nombre', 'warn');
      if (!f.from || !f.to || f.to < f.from) return ui.toast('Revisa las fechas de vigencia', 'warn');
      if (f.type !== '2x1' && !(f.value > 0)) return ui.toast('Indica el valor del descuento', 'warn');
      var t = f.target.split(':');
      var target = isNew ? { id: 'pr' + Date.now().toString(36), color: 'pink' } : p;
      Object.assign(target, { name: f.name, desc: f.desc, type: f.type, value: f.type === '2x1' ? 0 : f.value, target: t[0] === 'p' ? { product: t[1] } : { category: t[1] }, from: new Date(f.from + 'T00:00:00').toISOString(), to: new Date(f.to + 'T23:59:59').toISOString(), minOrder: f.minOrder || 0, branches: f.branches, active: f.active });
      if (isNew) S.db.promotions.unshift(target);
      S.save('promo'); ui.toast('Promoción guardada'); m.close(); A.render();
    });
  }
  function couponForm(c) {
    var isNew = !c, now = new Date();
    c = c || { code: '', desc: '', type: 'percent', value: 10, minOrder: 0, from: now.toISOString(), to: new Date(now.getTime() + 30 * 86400000).toISOString(), branches: S.db.branches.map(function (b) { return b.id; }), maxUses: 100, uses: 0, active: true };
    var m = ui.modal({
      title: isNew ? 'Nuevo cupón' : 'Editar cupón ' + c.code, wide: true,
      body: '<form id="cpf" class="form-grid" novalidate><label class="field"><span>Código *</span><input class="input" name="code" value="' + esc(c.code) + '" style="text-transform:uppercase"' + (isNew ? '' : ' readonly') + '></label><label class="field"><span>Descripción</span><input class="input" name="desc" value="' + esc(c.desc) + '"></label>' +
        '<label class="field"><span>Tipo</span><select class="select" name="type"><option value="percent"' + (c.type === 'percent' ? ' selected' : '') + '>Porcentaje</option><option value="fixed"' + (c.type === 'fixed' ? ' selected' : '') + '>Monto fijo</option><option value="shipping"' + (c.type === 'shipping' ? ' selected' : '') + '>Delivery gratis</option></select></label>' +
        '<label class="field"><span>Valor</span><input class="input" type="number" name="value" min="0" value="' + c.value + '"></label>' +
        '<label class="field"><span>Compra mínima (Bs)</span><input class="input" type="number" name="minOrder" min="0" value="' + c.minOrder + '"></label><label class="field"><span>Usos máximos</span><input class="input" type="number" name="maxUses" min="0" value="' + (c.maxUses || '') + '"></label>' +
        '<label class="field"><span>Desde</span><input class="input" type="date" name="from" value="' + dateIn(c.from) + '"></label><label class="field"><span>Hasta</span><input class="input" type="date" name="to" value="' + dateIn(c.to) + '"></label>' +
        '<label class="check field"><input type="checkbox" name="active"' + (c.active ? ' checked' : '') + '>Activo</label>' + branchChecks(c.branches) + '</form>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var f = A.readForm(m.el.querySelector('#cpf'));
      f.code = f.code.toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9]{4,20}$/.test(f.code)) return ui.toast('El código debe tener de 4 a 20 letras o números', 'warn');
      if (isNew && S.db.coupons.some(function (x) { return x.code === f.code; })) return ui.toast('Ya existe un cupón con ese código', 'warn');
      if (!f.from || !f.to || f.to < f.from) return ui.toast('Revisa las fechas de vigencia', 'warn');
      var target = isNew ? { uses: 0 } : c;
      Object.assign(target, { code: f.code, desc: f.desc, type: f.type, value: f.value || 0, minOrder: f.minOrder || 0, maxUses: f.maxUses || 0, from: new Date(f.from + 'T00:00:00').toISOString(), to: new Date(f.to + 'T23:59:59').toISOString(), branches: f.branches, active: f.active });
      if (isNew) S.db.coupons.unshift(target);
      S.save('coupon'); ui.toast('Cupón guardado'); m.close(); A.render();
    });
  }

  /* ---------- Sucursales ---------- */
  A.views.sucursales = function (el) {
    var u = S.currentUser();
    var list = S.db.branches.filter(function (b) { return u.role === 'admin' || b.id === u.branchId; });
    el.innerHTML = '<div class="panels three">' + list.map(function (b) {
      var st = S.branchStatus(b);
      var avail = S.db.products.filter(function (p) { return p.branches.indexOf(b.id) >= 0; }).length;
      return '<section class="panel" data-bid="' + b.id + '"><div class="panel-head"><h2>' + icon('store', { size: 18 }) + esc(b.name) + '</h2><span class="badge ' + (st.open ? 'ok' : 'danger') + '">' + esc(st.label) + '</span></div>' +
        '<dl class="dl"><dt>Dirección</dt><dd>' + esc(b.address) + '</dd><dt>Teléfono</dt><dd>' + esc(b.phone) + '</dd><dt>Modalidades</dt><dd>' + [b.modes.pickup ? 'Recojo' : '', b.modes.delivery ? 'Delivery (' + money(b.deliveryFee) + ')' : ''].filter(Boolean).join(' · ') + '</dd><dt>Pedido mínimo</dt><dd>' + money(b.minOrder) + '</dd><dt>Tiempo estimado</dt><dd>' + b.prepMin + ' min recojo' + (b.modes.delivery ? ' · ' + b.deliveryMin + ' min delivery' : '') + '</dd><dt>Productos</dt><dd>' + avail + ' disponibles</dd><dt>Notificar a</dt><dd>' + esc(b.managerName) + ' · ' + esc(b.managerWa) + (b.notifyManager ? '' : ' (desactivado)') + '</dd></dl>' +
        '<div class="row wrap" style="margin-top:14px"><label class="switch"><input type="checkbox" data-pause' + (b.paused ? ' checked' : '') + '><span class="track"></span>Pausar pedidos</label><span class="spacer"></span><button class="btn sm" data-bedit>' + icon('pencil', { size: 16 }) + 'Configurar</button></div></section>';
    }).join('') + '</div>' +
      (u.role === 'admin' ? '<div class="panel" style="margin-top:14px"><div class="row wrap"><label class="switch"><input type="checkbox" id="g-pause"' + (S.db.settings.paused ? ' checked' : '') + '><span class="track"></span>Pausar TODA la tienda online</label><label class="switch"><input type="checkbox" id="g-demo"' + (S.db.settings.demoForceOpen ? ' checked' : '') + '><span class="track"></span>Modo demostración: ignorar horario</label></div><p class="tiny muted" style="margin:8px 0 0">Con el modo demostración apagado, la tienda bloquea los pedidos fuera del horario configurado de cada sucursal.</p></div>' : '');
    el.querySelectorAll('[data-bid]').forEach(function (sec) {
      var b = S.branch(sec.dataset.bid);
      sec.querySelector('[data-pause]').addEventListener('change', function (e) { b.paused = e.target.checked; S.save('branch'); ui.toast(b.name + (b.paused ? ': recepción de pedidos pausada' : ': recibiendo pedidos'), b.paused ? 'warn' : 'ok'); A.render(); });
      sec.querySelector('[data-bedit]').addEventListener('click', function () { branchForm(b); });
    });
    var gp = ui.$('#g-pause'); if (gp) gp.addEventListener('change', function (e) { S.db.settings.paused = e.target.checked; S.save('settings'); ui.toast(e.target.checked ? 'Tienda online pausada' : 'Tienda online activa', e.target.checked ? 'warn' : 'ok'); A.render(); });
    var gd = ui.$('#g-demo'); if (gd) gd.addEventListener('change', function (e) { S.db.settings.demoForceOpen = e.target.checked; S.save('settings'); A.render(); });
  };
  function branchForm(b) {
    var m = ui.modal({
      title: 'Configurar ' + b.name, wide: true,
      body: '<form id="bf" class="form-grid" novalidate>' +
        '<label class="field"><span>Nombre</span><input class="input" name="name" value="' + esc(b.name) + '"></label><label class="field"><span>Teléfono</span><input class="input" name="phone" value="' + esc(b.phone) + '"></label>' +
        '<label class="field full"><span>Dirección</span><input class="input" name="address" value="' + esc(b.address) + '"></label><label class="field full"><span>Enlace de ubicación (Google Maps)</span><input class="input" name="mapUrl" value="' + esc(b.mapUrl) + '"></label>' +
        '<fieldset class="fieldset full"><legend>Horarios</legend>' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { var h = b.hours[d]; return '<div class="row wrap" style="margin-bottom:6px"><b style="width:90px">' + DAYS[d] + '</b><label class="check"><input type="checkbox" name="open' + d + '"' + (h ? ' checked' : '') + '>Abre</label><input class="input" type="time" name="from' + d + '" value="' + (h ? h[0] : '10:00') + '" style="width:auto" aria-label="Apertura ' + DAYS[d] + '"><input class="input" type="time" name="to' + d + '" value="' + (h ? h[1] : '21:00') + '" style="width:auto" aria-label="Cierre ' + DAYS[d] + '"></div>'; }).join('') + '</fieldset>' +
        '<fieldset class="fieldset full"><legend>Entrega y tiempos</legend><div class="form-grid"><label class="check field"><input type="checkbox" name="pickup"' + (b.modes.pickup ? ' checked' : '') + '>Recojo en tienda</label><label class="check field"><input type="checkbox" name="delivery"' + (b.modes.delivery ? ' checked' : '') + '>Delivery</label>' +
        '<label class="field"><span>Tarifa de delivery (Bs)</span><input class="input" type="number" min="0" step="0.5" name="deliveryFee" value="' + b.deliveryFee + '"></label><label class="field"><span>Pedido mínimo (Bs)</span><input class="input" type="number" min="0" name="minOrder" value="' + b.minOrder + '"></label>' +
        '<label class="field"><span>Preparación (min)</span><input class="input" type="number" min="1" name="prepMin" value="' + b.prepMin + '"></label><label class="field"><span>Delivery (min)</span><input class="input" type="number" min="0" name="deliveryMin" value="' + b.deliveryMin + '"></label>' +
        '<label class="check field"><input type="checkbox" name="paused"' + (b.paused ? ' checked' : '') + '>Pausa temporal de pedidos</label><label class="check field"><input type="checkbox" name="closed"' + (b.closed ? ' checked' : '') + '>Cerrada temporalmente</label></div></fieldset>' +
        '<fieldset class="fieldset full"><legend>Notificaciones de nuevos pedidos (WhatsApp)</legend><div class="form-grid"><label class="field"><span>Encargado</span><input class="input" name="managerName" value="' + esc(b.managerName) + '"></label><label class="field"><span>WhatsApp del encargado</span><input class="input" name="managerWa" value="' + esc(b.managerWa) + '"></label><label class="check field"><input type="checkbox" name="notifyManager"' + (b.notifyManager ? ' checked' : '') + '>Enviar aviso al encargado</label></div></fieldset>' +
        '<fieldset class="fieldset full"><legend>Productos disponibles en esta sucursal</legend><div class="chk-grid">' + S.db.products.map(function (p) { return '<label class="check"><input type="checkbox" name="prods[]" value="' + p.id + '"' + (p.branches.indexOf(b.id) >= 0 ? ' checked' : '') + '>' + esc(p.name) + '</label>'; }).join('') + '</div></fieldset></form>',
      foot: '<button class="btn secondary" data-close>Cancelar</button><button class="btn" data-save>Guardar</button>'
    });
    m.el.querySelector('[data-save]').addEventListener('click', function () {
      var f = A.readForm(m.el.querySelector('#bf'));
      if (!f.pickup && !f.delivery) return ui.toast('Activa al menos una modalidad de entrega', 'warn');
      var hours = {};
      for (var d = 0; d < 7; d++) { if (f['open' + d]) { if (f['to' + d] <= f['from' + d]) return ui.toast('Revisa el horario del ' + DAYS[d].toLowerCase(), 'warn'); hours[d] = [f['from' + d], f['to' + d]]; } else hours[d] = null; }
      Object.assign(b, { name: f.name || b.name, phone: f.phone, address: f.address, mapUrl: f.mapUrl, hours: hours, modes: { pickup: f.pickup, delivery: f.delivery }, deliveryFee: f.deliveryFee || 0, minOrder: f.minOrder || 0, prepMin: f.prepMin || 10, deliveryMin: f.deliveryMin || 0, paused: f.paused, closed: f.closed, managerName: f.managerName, managerWa: f.managerWa, notifyManager: f.notifyManager });
      S.db.products.forEach(function (p) { var has = p.branches.indexOf(b.id) >= 0, want = f.prods.indexOf(p.id) >= 0; if (has && !want) p.branches.splice(p.branches.indexOf(b.id), 1); if (!has && want) p.branches.push(b.id); });
      S.save('branch'); ui.toast('Sucursal guardada'); m.close(); A.render();
    });
  }
})(window);

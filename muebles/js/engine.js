/* Motor de cálculo de la cotización: precios efectivos, subtotales, descuentos, hosting,
   inversión del primer año, forma de pago y cronograma. Sin DOM: lo prueban los tests en Node.
   Todos los totales se calculan desde los precios individuales; no hay totales fijos. */
(function (g) {
  'use strict';
  var catalog = g.MP && g.MP.catalog ? g.MP.catalog : require('./modules.js');

  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function round2(v) { return Math.round(v * 100) / 100; }

  // Precio efectivo de un módulo según la configuración de la empresa (null = por evaluar).
  function price(cfg, id) {
    var m = catalog.byId(id);
    if (!m) return 0;
    var p = cfg && cfg.precios && cfg.precios[id] !== undefined ? cfg.precios[id] : m.price;
    return p === null || p === '' ? null : num(p, 0);
  }

  function hostingTable(cfg) {
    return catalog.hostingTiers.map(function (t) {
      var o = (cfg && cfg.hosting && cfg.hosting[t.id]) || {};
      return { id: t.id, name: t.name, hosting: num(o.hosting, t.hosting), soporte: num(o.soporte, t.soporte), test: t.test };
    });
  }

  function suggestTier(cfg, selected) {
    var main = selected.filter(function (id) { return id <= 32; });
    var tiers = hostingTable(cfg), pick = null;
    tiers.forEach(function (t) { if (t.test(main)) pick = t; });
    if (!pick && selected.length) pick = tiers[0];
    return pick;
  }

  function listTotal(cfg, ids) { return ids.reduce(function (s, id) { return s + (price(cfg, id) || 0); }, 0); }

  function schemeFor(cfg, total) {
    var schemes = (cfg && cfg.formasPago) || catalog.paymentSchemes;
    for (var i = 0; i < schemes.length; i++) if (schemes[i].upTo === null || schemes[i].upTo === undefined || total <= schemes[i].upTo) return schemes[i];
    return schemes[schemes.length - 1];
  }

  function splitPayments(total, parts) {
    var out = [], acc = 0;
    parts.forEach(function (p, i) {
      var amt = i === parts.length - 1 ? round2(total - acc) : Math.round(total * num(p.pct, 0) / 100);
      acc += amt;
      out.push({ label: p.label, pct: num(p.pct, 0), amount: amt, modules: p.modules || null });
    });
    var sum = parts.reduce(function (s, p) { return s + num(p.pct, 0); }, 0);
    return { parts: out, pctSum: round2(sum), valid: Math.abs(sum - 100) < 0.001 };
  }

  function interp(curve, amount, key) {
    if (amount <= 0) return 0;
    for (var i = 1; i < curve.length; i++) {
      var a = curve[i - 1], b = curve[i];
      if (amount <= b.amount) return a[key] + (b[key] - a[key]) * (amount - a.amount) / (b.amount - a.amount);
    }
    var l = curve[curve.length - 1], p = curve[curve.length - 2];
    return l[key] + (l[key] - p[key]) * (amount - l.amount) / (l.amount - p.amount);
  }

  // Cronograma: semanas según la curva de referencia (precio de lista como medida de alcance)
  // más los módulos premium en paralelo (el mayor completo y el 30 % de los demás).
  function schedule(cfg, selected) {
    var curve = (cfg && cfg.cronograma && cfg.cronograma.curva) || catalog.scheduleCurve;
    var main = selected.filter(function (id) { return id <= 32; });
    var amount = main.reduce(function (s, id) { return s + (catalog.byId(id).price || 0); }, 0);
    var min = interp(curve, amount, 'min'), max = interp(curve, amount, 'max');
    var prem = selected.filter(function (id) { return id > 32; }).map(function (id) { return catalog.byId(id).dias; })
      .filter(function (d) { return d[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    prem.forEach(function (d, i) { var f = i === 0 ? 1 : 0.3; min += f * d[0] / 5; max += f * d[1] / 5; });
    min = Math.max(selected.length ? 1 : 0, Math.round(min)); max = Math.max(min, Math.round(max));
    var phases = [];
    if (selected.length) {
      catalog.schedulePhases.forEach(function (ph) {
        if (ph.onlyIf && !ph.onlyIf.some(function (x) { return selected.indexOf(x) >= 0; })) return;
        if (ph.byGroup) {
          var gs = catalog.groups.filter(function (gr) { return main.some(function (id) { return catalog.byId(id).group === gr.id; }); });
          if (selected.some(function (id) { return id > 32; })) gs = gs.concat([{ id: 'P', name: 'Módulos premium' }]);
          var w = gs.map(function (gr) {
            if (gr.id === 'P') return 0.6;
            return main.filter(function (id) { return catalog.byId(id).group === gr.id; }).reduce(function (s, id) { return s + catalog.byId(id).price; }, 0) / 5000;
          });
          var tot = w.reduce(function (s, x) { return s + x; }, 0) || 1, t = ph.start;
          gs.forEach(function (gr, i) {
            var len = ph.len * w[i] / tot;
            // Solapamiento del 35 % entre grupos consecutivos: se desarrollan en paralelo parcial.
            var start = i === 0 ? t : t - len * 0.35;
            phases.push({ id: 'dev-' + gr.id, name: 'Desarrollo · ' + (gr.id === 'P' ? gr.name : 'Grupo ' + gr.id + ' — ' + gr.name), start: Math.max(ph.start, start), len: len * (i === 0 ? 1 : 1.35), dev: true });
            t = start + len * (i === 0 ? 1 : 1.35);
          });
        } else phases.push({ id: ph.id, name: ph.name, start: ph.start, len: ph.len });
      });
      phases.forEach(function (p) { p.end = Math.min(1, p.start + p.len); });
    }
    return { minWeeks: min, maxWeeks: max, phases: phases };
  }

  /* state = { selected: [ids], hosting: { tier: 'auto'|id, mode: 'none'|'hosting'|'soporte' },
               discount: { id: string|null, pct: number|null }, payment: { scheme: 'auto'|id, parts: [...]|null } } */
  function compute(cfg, state) {
    cfg = cfg || {};
    var sel = (state.selected || []).map(Number).filter(function (id) { return catalog.byId(id); });
    var main = sel.filter(function (id) { return id <= 32; }).sort(function (a, b) { return a - b; });
    var prem = sel.filter(function (id) { return id > 32; }).sort(function (a, b) { return a - b; });

    var groups = catalog.groups.map(function (gr) {
      var ids = catalog.modules.filter(function (m) { return m.group === gr.id; }).map(function (m) { return m.id; });
      var chosen = ids.filter(function (id) { return main.indexOf(id) >= 0; });
      return { id: gr.id, name: gr.name, list: listTotal(cfg, ids), selected: listTotal(cfg, chosen), count: chosen.length, of: ids.length };
    });
    var catalogMainTotal = listTotal(cfg, catalog.MAIN_IDS);
    var mainSubtotal = listTotal(cfg, main);
    var allMain = main.length === catalog.MAIN_IDS.length;
    var fullDiscount = allMain ? num(cfg.descuentoCompleto, 4500) : 0;

    // Descuento autorizado: porcentaje sobre los módulos principales (no aplica a premium).
    var auth = null;
    if (state.discount && (state.discount.id || state.discount.pct)) {
      var list = cfg.descuentosAutorizados || [];
      var d = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === state.discount.id) d = list[i];
      var pct = d ? num(d.pct, 0) : num(state.discount.pct, 0);
      var maxPct = num(cfg.descuentoMaximoPct, 15);
      pct = Math.max(0, Math.min(pct, maxPct));
      if (pct > 0) auth = { id: d ? d.id : 'manual', name: d ? d.name : 'Descuento autorizado', pct: pct, amount: Math.round((mainSubtotal - fullDiscount) * pct / 100) };
    }
    var premiumSubtotal = listTotal(cfg, prem);
    var pendingPremium = prem.filter(function (id) { return price(cfg, id) === null; });
    var discounts = (fullDiscount ? [{ id: 'completo', name: 'Descuento comercial por contratación completa', amount: fullDiscount }] : []).concat(auth ? [auth] : []);
    var discountTotal = discounts.reduce(function (s, x) { return s + x.amount; }, 0);
    var total = mainSubtotal - discountTotal + premiumSubtotal;

    var h = state.hosting || {};
    var suggested = suggestTier(cfg, sel);
    var tiers = hostingTable(cfg);
    var tier = h.tier && h.tier !== 'auto' ? tiers.filter(function (t) { return t.id === h.tier; })[0] : suggested;
    var mode = h.mode || 'soporte';
    var monthly = !tier || mode === 'none' ? 0 : (mode === 'hosting' ? tier.hosting : tier.soporte);

    var scheme = null, parts;
    var schemes = cfg.formasPago || catalog.paymentSchemes;
    if (state.payment && state.payment.scheme && state.payment.scheme !== 'auto') scheme = schemes.filter(function (s) { return s.id === state.payment.scheme; })[0];
    if (!scheme) scheme = schemeFor(cfg, total);
    parts = (state.payment && state.payment.parts) || scheme.parts;
    var pay = splitPayments(total, parts);

    return {
      selected: sel, main: main, premium: prem, groups: groups,
      catalogMainTotal: catalogMainTotal, mainSubtotal: mainSubtotal, allMain: allMain,
      premiumSubtotal: premiumSubtotal, pendingPremium: pendingPremium,
      discounts: discounts, discountTotal: discountTotal, total: total,
      hosting: { suggested: suggested ? suggested.id : null, tier: tier ? tier.id : null, tierName: tier ? tier.name : '', mode: mode, monthly: monthly, yearly: monthly * 12 },
      firstYear: total + monthly * 12,
      payment: { scheme: scheme.id, schemeName: scheme.name, parts: pay.parts, pctSum: pay.pctSum, valid: pay.valid },
      schedule: schedule(cfg, sel)
    };
  }

  // Precio de un paquete calculado desde sus módulos (incluye el descuento si cubre los 32).
  function packagePrice(cfg, pkg) {
    var r = compute(cfg, { selected: pkg.modules, hosting: { mode: 'none' } });
    return { list: r.mainSubtotal, total: r.total, discount: r.discountTotal };
  }

  function money(v, cfg) {
    if (v === null || v === undefined) return 'Por evaluar';
    var sym = (cfg && cfg.moneda && cfg.moneda.simbolo) || 'Bs';
    var neg = v < 0; v = Math.abs(v);
    var s = (Math.round(v * 100) / 100).toFixed(Math.round(v) === v ? 0 : 2).replace('.', ',');
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '− ' : '') + s + ' ' + sym;
  }
  function usd(v, cfg) {
    var tc = num(cfg && cfg.moneda && cfg.moneda.tipoCambio, 12);
    return '≈ US$ ' + Math.round(v / tc).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  var api = { price: price, compute: compute, packagePrice: packagePrice, hostingTable: hostingTable, suggestTier: suggestTier, splitPayments: splitPayments, schedule: schedule, schemeFor: schemeFor, money: money, usd: usd };
  g.MP = g.MP || {};
  g.MP.engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

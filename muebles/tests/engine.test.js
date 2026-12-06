// Pruebas del motor (sin navegador): precios, paquetes, dependencias, descuentos, pagos, hosting,
// cronograma y planificación de cortes. Uso: node tests/engine.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = undefined;
require(path.join(ROOT, 'config.js'));
const catalog = require(path.join(ROOT, 'js/modules.js'));
globalThis.MP.catalog = catalog;
const deps = require(path.join(ROOT, 'js/dependencies.js'));
const engine = require(path.join(ROOT, 'js/engine.js'));
const cutting = require(path.join(ROOT, 'js/cutting.js'));
const C = globalThis.MP.config;
const cfgOf = (id) => C.merge(JSON.parse(JSON.stringify(C.DEFAULTS)), Object.assign(JSON.parse(fs.readFileSync(path.join(ROOT, 'empresas', id + '.json'), 'utf8')), { id }));
const emp = cfgOf('ejemplo'), demo = cfgOf('demo');

let n = 0, fails = 0;
function t(name, fn) { n++; try { fn(); } catch (e) { fails++; console.log('✗ ' + name + '\n  ' + e.message); } }

t('32 módulos principales y 9 premium', () => {
  assert.strictEqual(catalog.modules.length, 32);
  assert.deepStrictEqual(catalog.premium.map((m) => m.id), [33, 34, 35, 36, 37, 38, 39, 40, 41]);
  assert.strictEqual(catalog.byId(41).price, null);
});
t('Suma dinámica de los 32 módulos = 34.500 Bs y precio preferencial 30.000 Bs', () => {
  const r = engine.compute(emp, { selected: catalog.MAIN_IDS, hosting: { mode: 'none' } });
  assert.strictEqual(r.mainSubtotal, 34500);
  assert.strictEqual(r.discountTotal, 4500);
  assert.strictEqual(r.total, 30000);
  assert.strictEqual(r.groups.reduce((s, g) => s + g.list, 0), 34500);
});
t('Sin los 32 módulos no aplica el descuento completo', () => {
  const r = engine.compute(emp, { selected: catalog.MAIN_IDS.slice(0, 31), hosting: { mode: 'none' } });
  assert.strictEqual(r.discountTotal, 0);
});
t('Paquetes comerciales calculados desde sus módulos', () => {
  const got = catalog.packages.map((p) => engine.packagePrice(emp, p).total);
  assert.deepStrictEqual(got, [2000, 3500, 4500, 5000, 12000, 20000, 30000, 30000].slice(0, got.length));
});
t('Dependencias recursivas: sin ciclos y agregado transitivo', () => {
  assert.deepStrictEqual(deps.validate(), []);
  catalog.all.forEach((m) => {
    const r = deps.add([], m.id);
    assert.ok(r.selected.includes(m.id));
    m.deps.forEach((d) => assert.ok(r.selected.includes(d), m.id + ' requiere ' + d));
    assert.deepStrictEqual(deps.missing(r.selected), []);
  });
});
t('Quitar un módulo informa y quita sus dependientes', () => {
  const all = deps.add(catalog.MAIN_IDS.slice(), 37).selected;
  const anyWithDependents = catalog.modules.find((m) => deps.dependents(m.id, all).length);
  const r = deps.remove(all, anyWithDependents.id);
  assert.ok(r.affected.length > 0);
  assert.ok(!r.selected.includes(anyWithDependents.id));
  assert.deepStrictEqual(deps.missing(r.selected), []);
});
t('Descuento autorizado limitado al máximo y solo sobre principales', () => {
  const r = engine.compute(emp, { selected: [1, 2, 33], discount: { pct: 50 }, hosting: { mode: 'none' } });
  const max = emp.descuentoMaximoPct;
  const base = engine.price(emp, 1) + engine.price(emp, 2);
  assert.strictEqual(r.discounts[0].pct, max);
  assert.strictEqual(r.discounts[0].amount, Math.round(base * max / 100));
  assert.strictEqual(r.total, base - Math.round(base * max / 100) + engine.price(emp, 33));
});
t('Formas de pago: 50/50, 40/30/30 y 30/30/25/15 suman 100 % y el total exacto', () => {
  const ids = catalog.paymentSchemes.map((s) => s.parts.map((p) => p.pct).join('/'));
  assert.deepStrictEqual(ids, ['50/50', '40/30/30', '30/30/25/15']);
  [3000, 12000, 30000, 12345].forEach((tot) => catalog.paymentSchemes.forEach((s) => {
    const sp = engine.splitPayments(tot, s.parts);
    assert.ok(sp.valid);
    assert.strictEqual(Math.round(sp.parts.reduce((a, p) => a + p.amount, 0) * 100) / 100, tot);
  }));
  assert.strictEqual(engine.splitPayments(1000, [{ pct: 60 }, { pct: 30 }]).valid, false);
  assert.strictEqual(engine.compute(emp, { selected: catalog.MAIN_IDS }).payment.parts.length, 4);
});
t('Hosting sugerido según módulos y modo', () => {
  assert.strictEqual(engine.compute(emp, { selected: [1] }).hosting.suggested, 'estatica');
  const full = engine.compute(emp, { selected: catalog.MAIN_IDS, hosting: { mode: 'hosting' } });
  assert.ok(full.hosting.monthly > 0);
  assert.strictEqual(full.firstYear, full.total + full.hosting.monthly * 12);
  assert.strictEqual(engine.compute(emp, { selected: [1], hosting: { mode: 'none' } }).hosting.monthly, 0);
});
t('Cronograma no suma tiempos: plataforma completa 12–16 semanas', () => {
  const s = engine.compute(emp, { selected: catalog.MAIN_IDS }).schedule;
  assert.strictEqual(s.minWeeks, 12); assert.strictEqual(s.maxWeeks, 16);
  const naive = catalog.modules.reduce((a, m) => a + m.dias[1], 0) / 5;
  assert.ok(s.maxWeeks < naive);
});
t('Configuración por empresa: precios propios de la empresa demo', () => {
  assert.strictEqual(engine.price(demo, 1), 2200);
  const r = engine.compute(demo, { selected: catalog.MAIN_IDS, hosting: { mode: 'none' } });
  assert.strictEqual(r.mainSubtotal, 34500 - 2000 - catalog.byId(13).price + 2200 + 2200);
  assert.strictEqual(r.discountTotal, 4000);
});
t('Datos incluidos de la empresa de ejemplo coinciden con empresas/ejemplo.json', () => {
  assert.deepStrictEqual(C.EMBEDDED.ejemplo, JSON.parse(fs.readFileSync(path.join(ROOT, 'empresas/ejemplo.json'), 'utf8')));
});
t('Formato de moneda boliviano', () => {
  assert.strictEqual(engine.money(30000, emp), '30.000 Bs');
  assert.strictEqual(engine.money(null, emp), 'Por evaluar');
});
t('Cortes: 600 casos aleatorios sin superposición, dentro de márgenes y respetando la veta', () => {
  let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 600; i++) {
    const pieces = Array.from({ length: 1 + Math.floor(rnd() * 8) }, (_, k) => ({ id: 'p' + k, name: 'P' + k, L: 100 + Math.floor(rnd() * 2000), W: 60 + Math.floor(rnd() * 900), qty: 1 + Math.floor(rnd() * 4), grain: rnd() < 0.3, rotate: rnd() < 0.8 }));
    const r = cutting.optimize({ sheet: { L: 2440, W: 1830 }, kerf: 4, margin: 10, algorithm: i % 2 ? 'guillotina' : 'maxrects', pieces });
    assert.deepStrictEqual(cutting.validate(r), [], 'caso ' + i);
    const placed = r.sheets.reduce((a, s) => a + s.placements.length, 0);
    assert.strictEqual(placed + r.unplaced.length, pieces.reduce((a, p) => a + p.qty, 0));
    assert.ok(r.stats.utilization > 0 && r.stats.utilization <= 1);
  }
});
t('Cortes: pieza mayor a la lámina queda sin colocar con motivo', () => {
  const r = cutting.optimize({ sheet: { L: 2440, W: 1830 }, kerf: 4, margin: 10, pieces: [{ id: 'x', name: 'Grande', L: 3000, W: 500, qty: 1 }] });
  assert.strictEqual(r.unplaced.length, 1);
});
t('Retazos compatibles respetan material, espesor y veta', () => {
  const off = [{ code: 'A', materialId: 'm1', T: 18, L: 800, W: 400, status: 'disponible' }, { code: 'B', materialId: 'm1', T: 18, L: 400, W: 800, status: 'disponible' }, { code: 'C', materialId: 'm2', T: 18, L: 900, W: 900, status: 'disponible' }, { code: 'D', materialId: 'm1', T: 18, L: 900, W: 900, status: 'usado' }];
  assert.deepStrictEqual(cutting.matchOffcuts(off, { materialId: 'm1', T: 18, L: 700, W: 300, grain: true }).map((o) => o.code), ['A']);
  assert.deepStrictEqual(cutting.matchOffcuts(off, { materialId: 'm1', T: 18, L: 700, W: 300, rotate: true }).map((o) => o.code).sort(), ['A', 'B']);
});

console.log(`${n - fails}/${n} pruebas del motor correctas`);
if (fails) process.exit(1);

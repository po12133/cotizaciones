// Pruebas del motor de precios (recursos/js/precios.js).  Uso: node tests/precios.test.js
const assert = require('assert');
const P = require('../recursos/js/precios.js');
let n = 0;
function t(name, fn) { fn(); n++; console.log('  ok  ' + name); }

console.log('Motor de precios COT-MEM-001');

t('el desarrollo base suma exactamente 5.000 Bs en 13 partidas', () => {
  assert.strictEqual(P.BASE_ITEMS.length, 13);
  assert.strictEqual(P.BASE, 5000);
  assert.deepStrictEqual(P.BASE_ITEMS.map((x) => x[1]), [500, 400, 400, 400, 600, 400, 500, 300, 200, 300, 200, 600, 200]);
});

t('WhatsApp al personal y correo están incluidos en los 5.000 Bs', () => {
  const item = P.BASE_ITEMS.find((x) => /WhatsApp al personal y correo/.test(x[0]));
  assert.ok(item, 'falta la partida de notificaciones');
  assert.strictEqual(item[1], 600);
});

t('WhatsApp a clientes NO está incluido en los 5.000 Bs (es opcional, 800 Bs)', () => {
  assert.ok(!P.BASE_ITEMS.some((x) => /cliente/i.test(x[0]) && /WhatsApp/.test(x[0])));
  const q = P.quote({});
  assert.strictEqual(q.dev, 5000);
  assert.strictEqual(q.modules.length, 0);
  assert.strictEqual(P.byId['wa-clientes'].price, 800);
  assert.strictEqual(P.quote({ modules: ['wa-clientes'] }).dev, 5800);
});

t('los cuatro escenarios de referencia coinciden con la propuesta', () => {
  // Sin mensualidad del plan: los 3 meses de garantía incluyen hosting y soporte.
  const exp = { 'h-c': [5299.90, '300 Bs + 1%'], 'h-f': [5500, '550 Bs'], 's-c': [5299.90, '1.000 Bs + 1%'], 's-f': [5500, '1.250 Bs'] };
  P.SCENARIOS.forEach((s) => {
    const q = P.quote({ plan: s.plan, pagosya: s.pagosya, domain: true });
    assert.strictEqual(q.initial, exp[s.id][0], s.label);
    assert.strictEqual(q.monthlyLabel, exp[s.id][1], s.label);
  });
});

t('el Plan Soporte Integral (1.000 Bs) incluye el hosting y nunca se suma con los 300 Bs', () => {
  const s = P.quote({ plan: 'soporte', pagosya: 'comision' });
  assert.strictEqual(s.monthlyFixed, 1000);
  assert.ok(P.PLANS.soporte.includesHosting);
  const sf = P.quote({ plan: 'soporte', pagosya: 'fijo' });
  assert.strictEqual(sf.monthlyFixed, 1250); // 1.000 + 250 de PagosYA, no 1.550
  assert.notStrictEqual(sf.monthlyFixed, 1550);
  assert.strictEqual(P.quote({ plan: 'hosting' }).monthlyFixed, 300);
});

t('los 18 módulos tienen los precios indicados', () => {
  assert.deepStrictEqual(P.MODULES.map((m) => m.price), [800, 1200, 600, 700, 800, 800, 500, 1000, 1500, 2500, 2500, 1500, 600, 400, 700, 1200, 4500, 2000]);
  assert.ok(P.byId.app.from && P.byId.facturacion.from);
});

t('Pedidos desde la mesa incluye el Menú QR: no se cobran ambos', () => {
  const q = P.quote({ modules: ['mesa', 'menuqr'] });
  assert.strictEqual(q.modulesTotal, 1000);
  assert.strictEqual(q.notes.length, 1);
  assert.deepStrictEqual(P.toggle(['menuqr'], 'mesa').ids, ['mesa']);
  assert.deepStrictEqual(P.toggle(['mesa'], 'menuqr').ids, ['mesa']);
});

t('MEMIN Rewards y la Tarjeta digital son alternativas: se cobra una sola', () => {
  assert.strictEqual(P.quote({ modules: ['rewards', 'tarjeta'] }).modulesTotal, 1200);
  assert.deepStrictEqual(P.toggle(['rewards'], 'tarjeta').ids, ['tarjeta']);
});

t('la forma de pago 50/30/20 se recalcula con los módulos', () => {
  assert.deepStrictEqual(P.quote({}).payments.map((p) => p.amount), [2500, 1500, 1000]);
  const q = P.quote({ modules: ['wa-clientes'] });
  assert.deepStrictEqual(q.payments.map((p) => p.amount), [2900, 1740, 1160]);
  assert.strictEqual(q.payments.reduce((s, p) => s + p.amount, 0), q.dev);
});

t('PagosYA: punto de equilibrio en 25.000 Bs y tabla comparativa', () => {
  assert.strictEqual(P.pagosyaCompare(25000).breakEven, 25000);
  assert.strictEqual(P.pagosyaCompare(25000).best, 'igual');
  assert.strictEqual(P.pagosyaCompare(10000).commission, 100);
  assert.strictEqual(P.pagosyaCompare(10000).best, 'comision');
  assert.strictEqual(P.pagosyaCompare(40000).best, 'fijo');
  assert.strictEqual(P.pagosyaCompare(0, 349).breakEven, 34900);
});

t('simulador de PagosYA: ventas, procesado y primer mes', () => {
  const r = P.pagosyaSim({ ticket: 30, perDay: 20, days: 30, share: 80 });
  assert.strictEqual(r.sales, 18000);
  assert.strictEqual(r.processed, 14400);
  assert.strictEqual(r.commission, 144);
  assert.strictEqual(r.firstMonthComision, 193.9);
  assert.strictEqual(r.best, 'comision');
});

t('simulador de WhatsApp en USD y Bs; los avisos a clientes solo cuentan con el módulo', () => {
  const base = { orders: 600, staffPer: 2, clientPer: 3, priceUsd: 0.01, fx: 13, providerFixedUsd: 0 };
  const a = P.waCost(Object.assign({ clientsEnabled: false }, base));
  assert.strictEqual(a.messages, 1200);
  assert.strictEqual(a.totalUsd, 12);
  assert.strictEqual(a.totalBs, 156);
  const b = P.waCost(Object.assign({ clientsEnabled: true }, base));
  assert.strictEqual(b.messages, 3000);
  assert.strictEqual(b.totalBs, 390);
  const q = P.quote({ wa: base });
  assert.strictEqual(q.wa.clientMsgs, 0, 'sin el módulo no se cuentan mensajes a clientes');
  assert.strictEqual(P.quote({ modules: ['wa-clientes'], wa: base }).wa.clientMsgs, 1800);
});

t('mensualidades: fijas, variables y primer año', () => {
  const q = P.quote({ plan: 'hosting', pagosya: 'comision', monthlySales: 20000 });
  assert.strictEqual(q.commission, 200);
  assert.strictEqual(q.monthlyVariable, 200);
  assert.strictEqual(q.firstYear, 5000 + 49.9 + 250 + 9 * 300 + 12 * 200);
  const f = P.quote({ plan: 'soporte', pagosya: 'fijo', monthlySales: 20000, domain: false });
  assert.strictEqual(f.commission, 0);
  assert.strictEqual(f.annual, 0);
  assert.strictEqual(f.initial, 5000 + 250);
  assert.strictEqual(f.firstYear, 5000 + 9 * 1000 + 12 * 250);
});

t('garantía de 3 meses con hosting y soporte incluidos: el plan se cobra desde el mes 4', () => {
  assert.strictEqual(P.WARRANTY_MONTHS, 3);
  const h = P.quote({ plan: 'hosting', pagosya: 'comision', domain: false });
  assert.strictEqual(h.initial, 5000 + 49.9, 'la inversión inicial no lleva mensualidad del plan');
  assert.strictEqual(h.billedPlanMonths, 9);
  assert.strictEqual(P.quote({ plan: 'soporte', pagosya: 'comision', domain: false }).initial, h.initial);
});

t('formato de importes en bolivianos', () => {
  assert.strictEqual(P.money(5599.9), '5.599,90 Bs');
  assert.strictEqual(P.money(5000), '5.000 Bs');
  assert.strictEqual(P.money(49.9), '49,90 Bs');
  assert.strictEqual(P.usd(23.0769), 'USD 23,08');
});

console.log(`\n${n} pruebas superadas.`);

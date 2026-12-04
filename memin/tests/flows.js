// Pruebas de flujo de MEMIN ONLINE en Chrome headless (CDP, sin dependencias).
// Uso: node --experimental-websocket tests/flows.js      (Node 22+ no necesita la bandera)
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { serve, launch, sleep } = require('./lib-cdp.js');

const PORT = 5191, BASE = `http://localhost:${PORT}/`;
let b, passed = 0;
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { console.log('  FALLO  ' + name + '\n        ' + (e && e.message)); throw e; }
}
const ev = (expr) => b.eval(expr);
async function waitFor(expr, ms = 5000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await ev(`!!(${expr})`)) return; await sleep(100); }
  throw new Error('Tiempo agotado esperando: ' + expr);
}
const click = (sel) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('No existe ${sel.replace(/'/g, '')}'); e.click(); return true})()`);
function noErrors(where) { const errs = b.errors.filter((e) => !/favicon/.test(e)); b.errors.length = 0; assert.deepStrictEqual(errs, [], 'Errores de consola en ' + where); }

(async () => {
  const srv = await serve(PORT);
  b = await launch({ port: 9391 });
  await b.viewport(1366, 900, false);
  let order;
  try {
    console.log('Flujos MEMIN ONLINE');

    await step('restablecer datos y abrir la tienda', async () => {
      await b.goto(BASE + 'prototipo/index.html', 600);
      await ev('localStorage.clear(); sessionStorage.clear(); true');
      await b.goto(BASE + 'prototipo/index.html', 900);
      assert.ok(await ev('MI.store.db.products.length >= 20'), 'menos de 20 productos');
      await ev("MI.store.setPrefs({ branchId: 'b1', mode: 'pickup', coupon: '' }); true");
      noErrors('inicio');
    });

    await step('búsqueda de productos', async () => {
      await b.goto(BASE + 'prototipo/menu.html', 700);
      await ev("(()=>{const q=document.querySelector('#q'); q.value='maracuy'; q.dispatchEvent(new Event('input',{bubbles:true})); return true})()");
      await sleep(500);
      const names = await ev("[...document.querySelectorAll('.pcard h3, .pcard .pname, .pcard b')].map(e=>e.textContent).join('|')");
      const n = await ev("document.querySelectorAll('.pcard').length");
      assert.ok(n >= 2, 'pocos resultados: ' + n);
      assert.ok(/aracuy/i.test(names));
      noErrors('menú');
    });

    await step('filtro por categoría (Rolls)', async () => {
      await b.goto(BASE + 'prototipo/menu.html?cat=rolls', 700);
      const ids = await ev("[...document.querySelectorAll('.pcard a.pimg')].map(a=>new URL(a.href).searchParams.get('id'))");
      assert.ok(ids.length >= 3);
      assert.ok(ids.every((id) => id.startsWith('rl-')), 'productos fuera de la categoría: ' + ids);
    });

    await step('personalización, validación y cálculo de precio', async () => {
      await b.goto(BASE + 'prototipo/producto.html?id=mc-box', 800);
      await click('#add'); // la caja exige elegir al menos un sabor
      await sleep(200);
      assert.strictEqual(await ev('MI.store.cartCount()'), 0, 'agregó sin completar opciones obligatorias');
      await b.goto(BASE + 'prototipo/producto.html?id=bt-maracuya', 800);
      const pick = (g, v) => ev(`(()=>{const i=document.querySelector('input[name="${g}"][value="${v}"]'); i.click(); return true})()`);
      await pick('size', 'g'); await pick('pearls', 'pop-maracuya'); await pick('toppings', 'x-pop'); await pick('toppings', 'cheese');
      await click('[data-q="1"]');
      await sleep(200);
      const tot = await ev("document.querySelector('#tot').textContent");
      assert.ok(/62/.test(tot), 'total esperado 2 × (18 + 4 + 4 + 5) = 62 Bs, se obtuvo ' + tot);
      await click('#add');
      await sleep(300);
      assert.strictEqual(await ev('MI.store.cartCount()'), 2);
      const unit = await ev('MI.store.cart()[0].qty && MI.store.cartTotals(MI.store.cart()).subtotal');
      assert.strictEqual(unit, 62);
      noErrors('producto');
    });

    await step('carrito: cupón inválido y cupón válido', async () => {
      await b.goto(BASE + 'prototipo/carrito.html', 700);
      await ev("document.querySelector('#coupon').value='VERANO25'; true"); await click('[data-apply]'); await sleep(200);
      assert.ok(!(await ev('MI.store.cartTotals(MI.store.cart()).coupon.ok')), 'aceptó un cupón vencido');
      await ev("document.querySelector('#coupon').value='BIENVENIDO10'; true"); await click('[data-apply]'); await sleep(200);
      const t = await ev('(()=>{const t=MI.store.cartTotals(MI.store.cart()); return {ok:t.coupon.ok, d:t.couponDiscount, total:t.total}})()');
      assert.ok(t.ok); assert.strictEqual(t.d, 6.2); assert.strictEqual(t.total, 55.8);
      noErrors('carrito');
    });

    await step('checkout: validación y envío sin cuenta', async () => {
      await b.goto(BASE + 'prototipo/checkout.html', 800);
      await ev("document.querySelector('#form').requestSubmit(); true"); await sleep(200);
      assert.ok(/checkout/.test(await ev('location.pathname')), 'avanzó con el formulario vacío');
      assert.ok(await ev("[...document.querySelectorAll('[data-err]')].some(e=>e.textContent.trim())"), 'no muestra errores');
      await ev(`(()=>{const f=document.querySelector('#form'); f.name.value='Valeria Rojas'; f.phone.value='71234567'; f.email.value='valeria@ejemplo.bo'; f.terms.checked=true; f.requestSubmit(); return true})()`);
      await waitFor("location.pathname.endsWith('pago.html')");
      await sleep(600);
      order = await ev("new URLSearchParams(location.search).get('pedido')");
      assert.ok(order);
      noErrors('checkout');
    });

    await step('pago QR simulado e idempotencia (doble clic sin duplicar)', async () => {
      await ev("(()=>{const b=document.querySelector('[data-sim=\"success\"]'); b.click(); b.click(); return true})()");
      await waitFor("location.pathname.endsWith('confirmacion.html')", 6000);
      await sleep(500);
      const r = await ev(`(()=>{const S=MI.store; const before=S.db.notifications.length; S.simulatePayment('${order}','success'); S.reload();
        const o=S.order('${order}'); const n=S.db.notifications.filter(x=>x.orderId==='${order}');
        return {status:o.status, pay:o.payment.status, orders:S.db.orders.filter(x=>x.id==='${order}').length, before, after:S.db.notifications.length,
          staff:n.filter(x=>x.channel==='wa_staff'&&x.event==='newOrder').length, adminMail:n.filter(x=>x.channel==='email_admin'&&x.event==='newOrder').length,
          clientMail:n.filter(x=>x.channel==='email_client'&&x.event==='paid').length, waClient:n.filter(x=>x.channel==='wa_client').length,
          keys:new Set(n.map(x=>x.key)).size===n.length, coupon:o.couponCode}})()`);
      assert.strictEqual(r.orders, 1, 'pedido duplicado');
      assert.strictEqual(r.pay, 'confirmed');
      assert.strictEqual(r.status, 'paid');
      assert.strictEqual(r.after, r.before, 'un segundo webhook generó notificaciones');
      assert.strictEqual(r.staff, 2, 'WhatsApp al administrador y al encargado (incluido)');
      assert.strictEqual(r.adminMail, 1, 'correo a administración (incluido)');
      assert.strictEqual(r.clientMail, 1, 'correo al cliente (incluido)');
      assert.strictEqual(r.waClient, 0, 'WhatsApp a clientes no debe enviarse sin el módulo opcional');
      assert.ok(r.keys, 'notificaciones duplicadas');
      assert.strictEqual(r.coupon, 'BIENVENIDO10');
      noErrors('pago/confirmación');
    });

    await step('panel operativo + sincronización en vivo con el seguimiento (otra ventana)', async () => {
      const tr = await ev(`MI.store.order('${order}').track`);
      await b.goto(BASE + 'prototipo/pedidos.html', 800);
      await ev(`(()=>{const f=document.createElement('iframe'); f.id='trk'; f.style.cssText='width:600px;height:500px'; f.src='seguimiento.html?pedido=${order}&t=${tr}'; document.body.appendChild(f); return true})()`);
      await waitFor("document.querySelector('#trk').contentDocument && document.querySelector('#trk').contentDocument.querySelector('#cur-status')");
      assert.ok(await ev(`!!document.querySelector('.ticket[data-id="${order}"]')`), 'el pedido no aparece en el tablero');
      for (let i = 0; i < 3; i++) { await click(`.ticket[data-id="${order}"] [data-adv]`); await sleep(350); }
      assert.strictEqual(await ev(`MI.store.order('${order}').status`), 'ready');
      await waitFor(`/listo/i.test(document.querySelector('#trk').contentDocument.querySelector('#cur-status').textContent)`, 4000);
      const ready = await ev(`MI.store.db.notifications.filter(n=>n.orderId==='${order}'&&n.channel==='email_client'&&n.event==='ready').length`);
      assert.strictEqual(ready, 1, 'correo «listo para recoger»');
      noErrors('panel operativo');
    });

    await step('simuladores de WhatsApp y correo muestran los avisos', async () => {
      await b.goto(BASE + 'prototipo/whatsapp.html?chat=branch:b1', 800);
      const wa = await ev('document.querySelector(".wa-thread").textContent');
      assert.ok(wa.includes(order), 'el encargado no recibió el pedido');
      await b.goto(BASE + 'prototipo/correo.html?buzon=cliente&para=valeria@ejemplo.bo', 800);
      const subj = await ev("[...document.querySelectorAll('.mail-item .subj')].map(e=>e.textContent).join('|')");
      assert.ok(subj.includes(order), 'sin correos del pedido en la bandeja del cliente');
      assert.ok(await ev("document.querySelector('#frame').srcdoc.length > 500"), 'correo HTML vacío');
      noErrors('simuladores');
    });

    await step('módulo opcional: WhatsApp a clientes (activación, consentimiento y envío)', async () => {
      await b.goto(BASE + 'prototipo/admin.html#/notificaciones', 900);
      const r = await ev(`(()=>{const S=MI.store; S.db.settings.modules.waClients=true; S.save('settings');
        S.clearCart(); S.addToCart('bt-taro', S.defaultSelection(S.product('bt-taro')), 2, ''); S.setPrefs({coupon:''});
        const c=S.createOrder({name:'Mario Paz', phone:'+591 76543210', email:'', waConsent:true}); S.simulatePayment(c.order.id,'success');
        S.setStatus(c.order.id,'received','Prueba'); S.setStatus(c.order.id,'preparing','Prueba'); S.setStatus(c.order.id,'ready','Prueba');
        const n=S.db.notifications.filter(x=>x.orderId===c.order.id&&x.channel==='wa_client');
        const off=S.db.notifications.filter(x=>x.orderId==='${order}'&&x.channel==='wa_client').length;
        return {id:c.order.id, events:n.map(x=>x.event), off}})()`);
      assert.deepStrictEqual(r.events.sort(), ['paid', 'ready'], 'eventos recomendados del módulo');
      assert.strictEqual(r.off, 0);
      await b.goto(BASE + 'prototipo/checkout.html', 700);
      assert.ok(await ev("!!document.querySelector('input[name=waConsent]')"), 'el checkout no pide consentimiento con el módulo activo');
      await ev("MI.store.db.settings.modules.waClients=false; MI.store.save('settings'); true");
      await b.goto(BASE + 'prototipo/checkout.html', 700);
      assert.ok(await ev("!document.querySelector('input[name=waConsent]')"), 'pide consentimiento con el módulo desactivado');
      noErrors('módulo opcional');
    });

    await step('CRUD de productos en el panel administrativo', async () => {
      await b.goto(BASE + 'prototipo/admin.html#/productos', 900);
      await click('#new-prod'); await sleep(200);
      await ev(`(()=>{const f=document.querySelector('#pf'); f.name.value='Bubble Tea de Prueba'; f.price.value='21'; return true})()`);
      await click('.modal [data-save]'); await sleep(300);
      let p = await ev("MI.store.db.products.find(p=>p.name==='Bubble Tea de Prueba')");
      assert.ok(p, 'no se creó'); assert.strictEqual(p.price, 21);
      await click(`[data-pid="${p.id}"] [data-act="edit"]`); await sleep(200);
      await ev("(()=>{const f=document.querySelector('#pf'); f.price.value='23'; return true})()");
      await click('.modal [data-save]'); await sleep(300);
      assert.strictEqual(await ev(`MI.store.product('${p.id}').price`), 23, 'no se editó');
      await click(`[data-pid="${p.id}"] [data-act="delete"]`); await sleep(200);
      await click('.modal [data-ok]'); await sleep(300);
      assert.ok(!(await ev(`!!MI.store.product('${p.id}')`)), 'no se eliminó');
      noErrors('productos');
    });

    await step('exportación CSV de pedidos y reportes', async () => {
      await b.goto(BASE + 'prototipo/admin.html#/pedidos', 900);
      await ev("document.querySelector('#of-date') && (document.querySelector('#of-date').value='all', document.querySelector('#of-date').dispatchEvent(new Event('change',{bubbles:true}))); true");
      await sleep(200);
      await click('#of-csv'); await sleep(200);
      const csv = await ev('MI.adm.lastCsv');
      assert.ok(csv && csv.rows > 2, 'CSV vacío'); assert.ok(csv.text.includes(order), 'el CSV no incluye el pedido');
      await b.goto(BASE + 'prototipo/admin.html#/reportes', 900);
      await click('#r-all'); await sleep(200);
      assert.ok((await ev('MI.adm.lastCsv.name')).startsWith('reportes'), 'no exportó reportes');
      assert.ok(await ev("document.querySelectorAll('svg').length > 3"), 'reportes sin gráficos');
      noErrors('CSV/reportes');
    });

    await step('cotización: base de 5.000 Bs sin WhatsApp a clientes y planes sin doble cobro', async () => {
      await b.goto(BASE + 'cotizacion/index.html', 900);
      await ev("localStorage.removeItem('memin:quote'); true");
      await b.goto(BASE + 'cotizacion/index.html', 900);
      let q = await ev('MEMIN_QUOTE.current()');
      assert.strictEqual(q.dev, 5000); assert.strictEqual(q.initial, 5299.9); assert.strictEqual(q.warrantyMonths, 3);
      assert.ok(!q.modules.some((m) => m.id === 'wa-clientes'));
      assert.ok(/WhatsApp al personal y correo/.test(await ev("document.querySelector('#tbl-base').textContent")), 'la partida incluida no aparece');
      await ev("(()=>{const r=document.querySelector('input[name=plan][value=soporte]'); r.click(); return true})()"); await sleep(200);
      q = await ev('MEMIN_QUOTE.current()');
      assert.strictEqual(q.monthlyFixed, 1000, 'el soporte integral debe ser 1.000 Bs (hosting incluido)');
      assert.strictEqual(q.initial, 5299.9, 'la garantía de 3 meses cubre hosting y soporte: sin mensualidad inicial');
      assert.ok(/desde el mes 4/.test(await ev("document.querySelector('#q-table').textContent")));
      assert.ok(!/1\.300 Bs/.test(await ev("document.querySelector('#q-table').textContent")));
      await ev("(()=>{const s=document.querySelector('#q-py'); s.value='fijo'; s.dispatchEvent(new Event('change',{bubbles:true})); return true})()"); await sleep(150);
      q = await ev('MEMIN_QUOTE.current()');
      assert.strictEqual(q.monthlyFixed, 1250); assert.strictEqual(q.initial, 5500);
      noErrors('cotización');
    });

    await step('módulos adicionales: selección compartida, sin doble cobro y pagos recalculados', async () => {
      await b.goto(BASE + 'prototipo/adicionales.html', 900);
      await click('[data-add="wa-clientes"]'); await click('[data-add="menuqr"]'); await click('[data-add="mesa"]');
      const sel = await ev("JSON.parse(localStorage.getItem('memin:quote')).modules");
      assert.deepStrictEqual(sel.sort(), ['mesa', 'wa-clientes']);
      await b.goto(BASE + 'cotizacion/index.html#simulador', 900);
      const q = await ev('MEMIN_QUOTE.current()');
      assert.strictEqual(q.dev, 6800);
      assert.deepStrictEqual(q.payments.map((p) => p.amount), [3400, 2040, 1360]);
      assert.ok(await ev("document.querySelector('#tbl-mods tr.covered') !== null"), 'Menú QR debe figurar como incluido');
      noErrors('adicionales/cotización');
    });

    await step('simuladores económicos de la cotización', async () => {
      const set = (id, v) => ev(`(()=>{const i=document.querySelector('#${id}'); i.value='${v}'; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`);
      await set('py-ticket', 40); await set('py-day', 30); await set('py-days', 30); await set('py-share', 100);
      assert.ok(/36\.000 Bs/.test(await ev("document.querySelector('#py-results').textContent")));
      assert.ok(/Plan mensual fijo/.test(await ev("document.querySelector('#py-results').textContent")));
      await set('wa-orders', 1000);
      const wa = await ev("document.querySelector('#wa-results').textContent");
      assert.ok(/2\.000 \/ mes/.test(wa) && /3\.000 \/ mes/.test(wa), 'con el módulo: 2.000 avisos al personal y 3.000 a clientes');
    });

    await step('impresión de la cotización (PDF carta)', async () => {
      const r = await b.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true });
      const buf = Buffer.from(r.data, 'base64');
      const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      fs.mkdirSync(path.join(__dirname, 'salida'), { recursive: true });
      fs.writeFileSync(path.join(__dirname, 'salida', 'COT-MEM-001.pdf'), buf);
      assert.ok(pages >= 12 && pages <= 22, 'páginas: ' + pages);
      const box = await ev("(()=>{const m=matchMedia('print'); return document.querySelector('#q-params').textContent})()");
      assert.ok(/Soporte Integral/.test(box), 'los valores elegidos deben imprimirse');
      console.log('        PDF de ' + pages + ' páginas en tests/salida/COT-MEM-001.pdf');
    });

    console.log(`\n${passed} flujos superados.`);
  } catch (e) {
    process.exitCode = 1;
  } finally {
    await b.close(); srv.close();
  }
})();

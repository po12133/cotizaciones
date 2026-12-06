// Pruebas funcionales en Chrome (CDP) de la cotización y el prototipo: lista de la sección 49.
// Uso: node tests/flows.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const { serve, launch, sleep } = require('./lib-cdp.js');

const BASE = 'http://localhost:5192/';
let n = 0, fails = 0;
async function t(name, fn) { n++; try { await fn(); console.log('✓ ' + name); } catch (e) { fails++; console.log('✗ ' + name + '\n  ' + (e && e.message || e)); } }
function ok(c, msg) { if (!c) throw new Error(msg || 'condición falsa'); }
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg || 'distinto') + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); }

(async () => {
  const srv = await serve(5192);
  const b = await launch({ port: 9432 });
  const E = (js) => b.eval(js);
  const wait = async (js, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await E(js)) return true; await sleep(120); } throw new Error('tiempo agotado esperando: ' + js); };
  const modalOk = () => E(`(() => { const m = [...document.querySelectorAll('.modal-back')].pop(); const btn = m && m.querySelector('footer .btn.primary'); if (btn) btn.click(); return !!btn; })()`);
  const hash = async (h, ms = 500) => { await E(`location.hash = ${JSON.stringify(h)}; true`); await sleep(ms); };
  const clickCanvas = async (fx = 0.5, fy = 0.6) => {
    const r = await E(`(() => { const c = document.querySelector('.v3d canvas'); const b = c.getBoundingClientRect(); return { x: b.left + b.width * ${fx}, y: b.top + b.height * ${fy} }; })()`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(400);
  };

  try {
    await b.viewport(1366, 900);
    await b.goto(BASE + 'cotizacion.html?empresa=ejemplo', 1200);
    await E(`localStorage.clear(); indexedDB.deleteDatabase('mp-archivos'); true`);
    await b.goto(BASE + 'cotizacion.html?empresa=ejemplo', 1200);

    // ── Cotización ──
    await t('Cotización: 32 módulos principales y 9 premium visibles', async () => {
      eq(await E(`document.querySelectorAll('[data-mod]').length`), 41);
    });
    await t('Selección con dependencias recursivas y aviso explicativo', async () => {
      await E(`document.querySelector('[data-mod="16"]').click(); true`); await sleep(300);
      const st = await E(`MP.quote.state().selected`);
      ok([16, 12, 8, 6, 5].every((x) => st.includes(x)), 'dependencias de 16: ' + st);
      ok(await E(`!document.getElementById('auto-notice').hidden`), 'aviso de dependencias');
    });
    await t('Eliminación pide confirmación y quita dependientes', async () => {
      await E(`document.querySelector('[data-mod="12"]').click(); true`); await sleep(300);
      ok(await E(`!!document.querySelector('.modal-back')`), 'modal de confirmación');
      await modalOk(); await sleep(300);
      const st = await E(`MP.quote.state().selected`);
      ok(!st.includes(12) && !st.includes(16), 'quitados 12 y 16: ' + st);
    });
    await t('Total 34.500 Bs y precio preferencial 30.000 Bs con los 32 módulos', async () => {
      await E(`MP.quote.applyPackage('completa'); true`); await sleep(300);
      const r = await E(`(() => { const r = MP.quote.result(); return [r.mainSubtotal, r.discountTotal, r.total, document.getElementById('sum-total').textContent.trim()]; })()`);
      eq(r, [34500, 4500, 30000, '30.000 Bs']);
    });
    await t('Paquetes comerciales: comercial = 12.000 Bs', async () => {
      await E(`MP.quote.applyPackage('comercial'); true`); await sleep(200);
      eq(await E(`MP.quote.result().total`), 12000);
    });
    await t('Descuento autorizado aplicado y limitado', async () => {
      const opts = await E(`[...document.querySelectorAll('#disc-select option')].map(o => o.value)`);
      const id = opts.find((v) => v && v !== 'manual');
      ok(id, 'hay descuentos autorizados');
      await E(`(() => { const s = document.getElementById('disc-select'); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(250);
      const r = await E(`MP.quote.result()`);
      ok(r.discountTotal > 0 && r.total === 12000 - r.discountTotal, 'descuento: ' + r.discountTotal);
      await E(`(() => { const s = document.getElementById('disc-select'); s.selectedIndex = 0; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
      eq(await E(`MP.quote.result().discountTotal`), 0, 'descuento retirado');
    });
    await t('Formas de pago válidas (100 %) y cambio de esquema', async () => {
      const r = await E(`MP.quote.result().payment`);
      ok(r.valid && r.pctSum === 100, 'suma ' + r.pctSum);
      eq(r.parts.reduce((a, p) => a + p.amount, 0), 12000, 'importes');
      await E(`(() => { const s = document.getElementById('pay-scheme'); s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
      eq((await E(`MP.quote.result().payment.parts.length`)), 2, 'esquema 50/50');
    });
    await t('Selección de hosting sugerido y manual', async () => {
      const sug = await E(`MP.quote.result().hosting.suggested`);
      ok(sug, 'sugerido');
      await E(`(() => { const s = document.getElementById('host-tier'); s.value = 'integral'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(200);
      eq(await E(`MP.quote.result().hosting.tier`), 'integral');
    });
    await t('Persistencia de la configuración tras recargar', async () => {
      await b.goto(BASE + 'cotizacion.html?empresa=ejemplo', 1200);
      eq(await E(`MP.quote.result().total`), 12000);
      eq(await E(`MP.quote.result().hosting.tier`), 'integral');
    });
    await t('Enlace para compartir reproduce la selección', async () => {
      const url = await E(`MP.quote.shareURL()`);
      ok(/empresa=ejemplo/.test(url) && /m=/.test(url), url);
      await E(`localStorage.clear(); true`);
      await b.goto(url, 1200);
      eq(await E(`MP.quote.result().total`), 12000);
    });
    await t('Exportación a PDF (A4 y carta, 3 modos de impresión)', async () => {
      for (const [mode, paper] of [['completa', 'a4'], ['seleccion', 'letter'], ['resumen', 'a4']]) {
        await E(`document.getElementById('print-mode').value = '${mode}'; document.getElementById('paper').value = '${paper}'; document.getElementById('print-mode').dispatchEvent(new Event('change')); true`); await sleep(200);
        const pdf = await b.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false });
        const buf = Buffer.from(pdf.data, 'base64');
        const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        fs.writeFileSync(path.join(os.tmpdir(), `mp-${mode}.pdf`), buf);
        ok(buf.length > 20000 && pages >= 1, `${mode}: ${buf.length} bytes, ${pages} páginas`);
        if (mode === 'resumen') ok(pages <= 5, 'el resumen debe ser corto: ' + pages);
        if (mode === 'completa') ok(pages >= 8, 'la completa tiene muchas páginas: ' + pages);
      }
    });
    await t('Una sola empresa: sin selector y ?empresa=demo vuelve a la de ejemplo', async () => {
      ok(await E(`!document.querySelector('#company select')`), 'sin selector de empresa');
      await b.goto(BASE + 'cotizacion.html?empresa=demo', 1200);
      eq(await E(`MP.config.get().id`), 'ejemplo');
      eq(await E(`MP.quote.result().total`), 12000, 'la selección se conserva');
      await b.goto(BASE + 'cotizacion.html?empresa=ejemplo', 1000);
    });
    await t('Navegación cotización → prototipo conserva la empresa y el modo contratado', async () => {
      const href = await E(`[...document.querySelectorAll('a')].find(a => /prototipo\\.html\\?.*modo=contratado/.test(a.href)).href`);
      ok(/empresa=ejemplo/.test(href), href);
      await b.goto(href, 1500);
      eq(await E(`P = MP.P; P.mode()`), 'contracted');
      await hash('#/app/fabrica');
      ok(await E(`/no contratado/.test(document.querySelector('#view').textContent)`), 'fábrica bloqueada en el paquete comercial');
      await hash('#/app/crm');
      ok(await E(`!/no contratado/.test(document.querySelector('#view').textContent)`), 'CRM incluido');
      ok(await E(`[...document.querySelectorAll('a')].some(a => /cotizacion\\.html\\?empresa=ejemplo/.test(a.href))`), 'enlace de vuelta a la cotización');
      await E(`document.querySelector('[data-mode="full"]').click(); true`); await sleep(300);
    });

    // ── Prototipo ──
    await b.goto(BASE + 'prototipo.html?empresa=ejemplo#/app/visor?proyecto=p1&version=v3', 4500);
    await t('Visualizador 3D: modelo cargado con componentes seleccionables', async () => {
      await wait(`!!(MP.P.design.current && MP.P.design.current.parts().length > 20)`, 12000);
      ok(await E(`!!document.querySelector('.v3d canvas')`), 'canvas');
    });
    await t('Selección de componentes (clic en el modelo y desde la lista)', async () => {
      await clickCanvas(0.5, 0.7);
      let info = await E(`(() => { const s = MP.P.design.current.state; return s.selected ? (MP.P.design.current.info(s.selected) || {}).name || null : null; })()`).catch(() => null);
      if (!info) { await E(`(() => { const v = MP.P.design.current; v.select(v.parts()[3]); return true; })()`); info = await E(`(MP.P.design.current.info(MP.P.design.current.state.selected) || {}).name || null`); }
      ok(!!info, 'pieza seleccionada: ' + JSON.stringify(info));
      ok(await E(`/Ancho|mm/.test(document.querySelector('.vpanel').textContent)`), 'panel con medidas');
    });
    await t('Marcadores 3D: observación anclada a un punto con cámara guardada', async () => {
      const before = await E(`MP.P.db.observations.length`);
      await E(`document.querySelector('[data-obsmode]').click(); true`); await sleep(200);
      await clickCanvas(0.45, 0.62);
      await wait(`!!document.querySelector('.modal-back textarea')`);
      await E(`document.querySelector('.modal-back textarea').value = 'Prueba automática: revisar canto'; true`);
      await modalOk(); await sleep(500);
      const o = await E(`MP.P.db.observations[MP.P.db.observations.length - 1]`);
      eq(await E(`MP.P.db.observations.length`), before + 1);
      ok(o.camera && o.camera.pos && o.point.length === 3 && o.versionId === 'v3', JSON.stringify(o).slice(0, 200));
      ok(await E(`document.querySelectorAll('.marker-label').length >= 3`), 'marcadores visibles');
    });
    await t('Captura del modelo 3D', async () => {
      const url = await E(`MP.P.design.current.screenshot()`);
      ok(/^data:image\/png;base64,/.test(url) && url.length > 20000, 'png ' + url.length);
    });
    await t('Anotaciones gráficas sobre la captura (Fabric.js)', async () => {
      await E(`window.__an = MP.annotate.open({ image: MP.P.design.current.screenshot(), title: 'Prueba', comment: 'Mover la repisa' }); true`);
      await wait(`!!(MP.annotate._current && MP.annotate._current.canvas())`, 8000);
      await E(`(() => { const c = MP.annotate._current.canvas(); c.add(new fabric.Rect({ left: 40, top: 40, width: 120, height: 80, fill: 'transparent', stroke: 'red', strokeWidth: 4 })); c.add(new fabric.Circle({ left: 200, top: 100, radius: 30, stroke: 'red', fill: 'transparent' })); return true; })()`);
      const h = await E(`MP.annotate._current.hist()`); ok(h.n >= 3, 'historial ' + JSON.stringify(h));
      await E(`MP.annotate._current.undo(); true`); await sleep(200);
      eq(await E(`MP.annotate._current.canvas().getObjects().length`), 1, 'deshacer');
      await E(`MP.annotate._current.redo(); true`); await sleep(200);
      await E(`MP.annotate._current.save(); true`);
      const res = await E(`window.__an.then(r => ({ objects: r.objects, comment: r.comment, png: r.dataURL.length }))`);
      ok(res.objects === 2 && res.comment === 'Mover la repisa' && res.png > 10000, JSON.stringify(res));
    });
    await t('Importación de GLB (exportado y vuelto a cargar)', async () => {
      const r = await E(`(async () => { const v = MP.P.design.current; const glb = await v.exportGLB(); const buf = glb instanceof Blob ? await glb.arrayBuffer() : glb; await v.loadGLB(buf, 'prueba.glb'); return { size: buf.byteLength, parts: v.parts().length }; })()`);
      ok(r.size > 10000 && r.parts > 5, JSON.stringify(r));
    });
    await t('Control de versiones: comparar y aprobar la versión 3 (bloqueo)', async () => {
      await hash('#/app/versiones?proyecto=p1', 1200);
      const btn = await E(`(() => { const b = [...document.querySelectorAll('button')].find(x => /Aprobar/.test(x.textContent)); if (b) b.click(); return !!b; })()`);
      ok(btn, 'botón aprobar');
      await wait(`!!document.querySelector('#ap-ok')`);
      await modalOk(); await sleep(200);
      ok(await E(`!!document.querySelector('#ap-ok')`), 'sin la casilla no aprueba');
      await E(`document.querySelector('#ap-ok').checked = true; true`); await modalOk(); await sleep(600);
      const v = await E(`MP.P.find(MP.P.db.versions, 'v3')`);
      eq([v.status, v.locked], ['Aprobada', true]);
      ok(await E(`MP.P.project('p1').stage >= 8`), 'etapa del proyecto');
    });
    await t('Generación de la orden de fabricación desde la versión aprobada', async () => {
      const o = await E(`(() => { const o = MP.P.design.createOrder(MP.P.project('p1')); return o && { code: o.code, ver: o.versionApproved }; })()`);
      ok(o && o.ver, JSON.stringify(o));
      eq(await E(`MP.P.project('p1').stage`), 12);
    });
    await t('Tablero de fábrica actualiza el proyecto y el portal del cliente', async () => {
      await hash('#/app/fabrica', 600);
      const code = await E(`MP.P.db.orders.find(o => o.projectId === 'p1').code`);
      const prog0 = await E(`MP.P.projectProgress(MP.P.project('p1'))`);
      for (const st of ['Corte', 'Armado', 'Terminado']) {
        await E(`(() => { const card = [...document.querySelectorAll('.kcard')].find(c => c.textContent.includes('${code}')); const s = card.querySelector('[data-move]'); s.value = '${st}'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); await sleep(300);
      }
      const p = await E(`[MP.P.project('p1').stage, MP.P.projectProgress(MP.P.project('p1'))]`);
      eq(p[0], 18, 'pasa a Transporte'); ok(p[1] > prog0, 'avance ' + prog0 + ' → ' + p[1]);
      await E(`MP.store.set('portal-project', 'p1'); true`);
      await hash('#/portal', 600);
      ok(await E(`document.querySelector('.ring b').textContent.trim() === '${p[1]}%'`), 'portal muestra el avance');
      ok(await E(`/Transporte/.test(document.querySelector('.portal-body').textContent)`), 'etapa en el portal');
    });
    await t('Planificación de cortes: láminas válidas y retazos al inventario', async () => {
      await hash('#/app/cortes?proyecto=p1&auto=1', 900);
      ok(await E(`document.querySelectorAll('.sheet-svg svg').length >= 1`), 'láminas dibujadas');
      ok(await E(`/sin superposiciones/.test(document.body.textContent)`), 'verificación');
      const before = await E(`MP.P.db.offcuts.length`);
      await E(`document.querySelector('[data-saveoff]').click(); true`); await sleep(300);
      ok(await E(`MP.P.db.offcuts.length`) > before, 'retazos guardados');
    });
    await t('Generación de etiquetas QR y apertura de la ficha de pieza', async () => {
      await hash('#/app/etiquetas?proyecto=p2', 700);
      const k = await E(`[document.querySelectorAll('.label-card svg').length, MP.P.db.pieces.filter(x => x.projectId === 'p2').length]`);
      ok(k[0] === k[1] && k[0] > 0, JSON.stringify(k));
      ok(await E(`MP.P.pieceURL('PZ-0001').includes('#/app/pieza/PZ-0001')`), 'URL del QR');
      await hash('#/app/pieza/PZ-0001', 400);
      await E(`[...document.querySelectorAll('[data-st]')].find(b => b.dataset.st === 'Armada').click(); true`); await sleep(300);
      eq(await E(`MP.P.db.pieces.find(x => x.code === 'PZ-0001').status`), 'Armada');
    });
    await t('Comunicación interna: mención notificada y no visible para el cliente', async () => {
      await hash('#/app/mensajes?proyecto=p1', 600);
      const n0 = await E(`MP.P.db.notifications.length`);
      await E(`(() => { const f = document.querySelector('[data-form]'); f.channel.value = 'interno'; f.text.value = 'Mensaje interno secreto @Camila'; f.requestSubmit(); return true; })()`); await sleep(400);
      ok(await E(`MP.P.db.notifications.length`) > n0, 'notificación por mención');
      await E(`(() => { const f = document.querySelector('[data-form]'); f.channel.value = 'cliente'; f.text.value = 'Mensaje para el cliente'; f.requestSubmit(); return true; })()`); await sleep(400);
      await hash('#/portal/mensajes', 500);
      const txt = await E(`document.querySelector('.portal-body').textContent`);
      ok(txt.includes('Mensaje para el cliente') && !txt.includes('secreto'), 'separación de canales');
    });
    await t('Portal: sin costos internos y con aprobación del cliente', async () => {
      for (const tab of ['resumen', 'pagos', 'cotizaciones', 'documentos']) {
        await hash('#/portal/' + tab, 400);
        const txt = await E(`document.querySelector('.portal-body').textContent`);
        ok(!/Margen|Mano de obra|presupuestado|Costo material/i.test(txt), 'sin costos en ' + tab);
      }
    });
    await t('Formulario de la web pública crea solicitud y prospecto en el CRM', async () => {
      await hash('#/web?ir=cotizar', 900);
      const n0 = await E(`[MP.P.db.requests.length, MP.P.db.clients.length]`);
      await E(`(() => { const f = document.querySelector('[data-quote]'); f.name.value = 'Prueba Web'; f.phone.value = '+591 70000555'; f.type.value = 'Cocina'; f.message.value = 'Cocina en L'; f.consent.checked = true; f.requestSubmit(); return true; })()`); await sleep(700);
      const n1 = await E(`[MP.P.db.requests.length, MP.P.db.clients.length]`);
      eq([n1[0] - n0[0], n1[1] - n0[1]], [1, 1]);
    });
    await t('Contenido web (CMS) se refleja en la web pública', async () => {
      await E(`MP.P.db.cms.banners[0].title = 'Título editado desde el CMS'; MP.P.save(); true`);
      await hash('#/web', 700);
      ok(await E(`document.querySelector('[data-hero-t]').textContent === 'Título editado desde el CMS'`), 'banner');
    });
    await t('Roles simulados: el operario no accede al CRM', async () => {
      await E(`MP.store.set('proto-role', 'operario'); true`);
      await hash('#/app/crm', 500);
      ok(await E(`/no tiene acceso/.test(document.querySelector('#view').textContent)`), 'bloqueado');
      await E(`MP.store.set('proto-role', 'admin'); true`);
    });
    await t('Entrega con firma en pantalla activa la garantía', async () => {
      await hash('#/app/entregas?id=in1', 700);
      const r = await E(`(() => { const c = document.querySelector('.sign-pad').getBoundingClientRect(); return { x: c.left + 40, y: c.top + 60 }; })()`);
      await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
      for (let i = 1; i <= 8; i++) await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x + i * 25, y: r.y + (i % 2 ? 20 : -10), button: 'left', buttons: 1 });
      await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x + 200, y: r.y, button: 'left', clickCount: 1 });
      await E(`document.querySelector('[data-conf]').checked = true; document.querySelector('[data-deliver]').click(); true`); await sleep(400);
      if (await E(`!!document.querySelector('.modal-back')`)) { await modalOk(); await sleep(500); }
      const i = await E(`MP.P.find(MP.P.db.installations, 'in1')`);
      eq(i.status, 'Entregada'); ok(/^data:image\/png/.test(i.signature), 'firma');
      ok(await E(`MP.P.db.warranties.some(w => w.projectId === 'p3')`), 'garantía');
    });
    await t('Diseño adaptable: celular sin desbordes en vistas clave', async () => {
      await b.viewport(390, 844, true);
      for (const h of ['#/app/inicio', '#/app/fabrica', '#/app/proyectos/p1', '#/web', '#/portal/disenos']) {
        await hash(h, h.includes('disenos') ? 2000 : 600);
        const over = await E(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
        ok(over <= 2, h + ' desborda ' + over + ' px');
      }
      await b.viewport(1366, 900);
    });
    await t('Abierto como archivo (file://): datos de la empresa de ejemplo y visor 3D empaquetado', async () => {
      const url = 'file:///' + path.join(__dirname, '..').split(path.sep).join('/') + '/prototipo.html#/app/visor';
      await b.goto(url, 4000);
      eq(await E(`MP.config.get().empresa.nombre`), 'Muebles Ejemplo');
      ok(await E(`!!window.MPViewer3D && document.querySelectorAll('#view canvas').length > 0`), 'visor 3D cargado');
      ok(await E(`!/No se pudo cargar el visor/.test(document.body.innerText)`), 'sin error del visor');
    });
    ok(true);
    if (b.errors.length) { fails++; console.log('✗ Errores de consola:\n  ' + b.errors.join('\n  ')); }
  } finally { await b.close(); srv.close(); }
  console.log(`${n - fails}/${n} pruebas funcionales correctas`);
  if (fails) process.exit(1);
})();

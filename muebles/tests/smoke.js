// Recorrido de humo: abre cada vista del prototipo, la cotización y la presentación en escritorio,
// tableta y celular; falla si hay errores de consola, vistas con error o desbordes horizontales.
// Uso: node tests/smoke.js [empresa]
const { serve, launch, sleep } = require('./lib-cdp.js');

const EMPRESA = process.argv[2] || 'ejemplo';
const APP = ['inicio', 'solicitudes', 'crm', 'agenda', 'cotizaciones', 'pagos', 'proyectos', 'proyectos/p1', 'medidas', 'medidas/me1', 'mensajes', 'archivos', 'visor', 'observaciones', 'anotaciones', 'versiones',
  'materiales', 'inventario', 'compras', 'compras?tab=proveedores', 'compras?tab=precios', 'despiece', 'cortes?auto=1', 'retazos', 'ordenes', 'fabrica', 'etiquetas', 'pieza/PZ-0001', 'instalaciones', 'instalaciones/in1', 'entregas', 'garantias',
  'costos', 'reportes', 'notificaciones', 'cms', 'cms?tab=medios', 'cms?tab=cabecera', 'portafolio', 'portafolio?tab=catalogo', 'portafolio?tab=comparaciones', 'usuarios'];
const PTABS = ['resumen', 'cliente', 'ambientes', 'muebles', 'medidas', 'disenos', 'versiones', 'observaciones', 'cotizaciones', 'contratos', 'pagos', 'materiales', 'despiece', 'fabricacion', 'comunicacion', 'instalaciones', 'documentos', 'costos', 'garantia', 'historial'];
const PORTAL = ['resumen', 'disenos', 'versiones', 'cotizaciones', 'pagos', 'mensajes', 'instalacion', 'documentos', 'garantia'];
const PREMIUM = [33, 34, 35, 36, 37, 38, 39, 40, 41];

(async () => {
  const srv = await serve(5191);
  const b = await launch({ port: 9431 });
  const fails = [];
  let checked = 0;
  const check = async (label, waitMs) => {
    await sleep(waitMs || 350);
    const r = await b.eval(`(() => {
      const v = document.querySelector('#view');
      const err = v && /Error al mostrar la vista/.test(v.textContent);
      const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return { err, over, empty: v ? v.textContent.trim().length < 20 : true };
    })()`);
    checked++;
    if (r.err) fails.push(label + ': error de vista');
    if (r.empty) fails.push(label + ': vista vacía');
    if (r.over > 2) fails.push(label + ': desborde horizontal de ' + r.over + ' px');
    if (b.errors.length) { fails.push(label + ': ' + b.errors.join(' | ')); b.errors.length = 0; }
  };
  try {
    for (const [w, h, name] of [[1366, 900, 'escritorio'], [820, 1180, 'tableta'], [390, 844, 'celular']]) {
      await b.viewport(w, h, w < 700);
      await b.goto(`http://localhost:5191/prototipo.html?empresa=${EMPRESA}#/app/inicio`, 1500);
      await b.eval(`localStorage.clear(); indexedDB.deleteDatabase('mp-archivos'); true`);
      await b.goto(`http://localhost:5191/prototipo.html?empresa=${EMPRESA}#/app/inicio`, 1500);
      await check(`[${name}] app/inicio`);
      for (const r of APP) { await b.eval(`location.hash = '#/app/${r}'; true`); await check(`[${name}] app/${r}`, /visor|observaciones|cortes/.test(r) ? 1600 : 400); }
      if (name === 'escritorio') {
        for (const t of PTABS) { await b.eval(`location.hash = '#/app/proyectos/p1/${t}'; true`); await check(`[${name}] proyecto/${t}`); }
        for (const p of PREMIUM) { await b.eval(`location.hash = '#/app/premium/${p}'; true`); await check(`[${name}] premium/${p}`, p === 37 || p === 40 ? 1800 : 400); }
      }
      await b.eval(`location.hash = '#/web'; true`); await check(`[${name}] web`, 900);
      await b.eval(`document.getElementById('modelo-3d') && document.getElementById('modelo-3d').scrollIntoView(); true`); await check(`[${name}] web 3D`, 2200);
      await b.eval(`location.hash = '#/web/proyecto/pf1'; true`); await check(`[${name}] web/proyecto`, 600);
      for (const t of PORTAL) { await b.eval(`location.hash = '#/portal/${t}'; true`); await check(`[${name}] portal/${t}`, t === 'disenos' ? 2000 : 400); }
      for (const page of ['index.html', 'cotizacion.html']) {
        await b.goto(`http://localhost:5191/${page}?empresa=${EMPRESA}`, 900);
        const over = await b.eval('document.documentElement.scrollWidth - document.documentElement.clientWidth');
        checked++;
        if (over > 2) fails.push(`[${name}] ${page}: desborde horizontal de ${over} px`);
        if (b.errors.length) { fails.push(`[${name}] ${page}: ` + b.errors.join(' | ')); b.errors.length = 0; }
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log(`Vistas revisadas: ${checked}`);
  if (fails.length) { console.log('FALLAS (' + fails.length + '):\n- ' + fails.join('\n- ')); process.exit(1); }
  console.log('OK: sin errores de consola ni desbordes.');
})();

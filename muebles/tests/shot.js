// Captura rápida: node tests/shot.js <ruta> <archivo.png> [ancho] [alto] [full] [espera ms] [js]
const { serve, launch, sleep } = require('./lib-cdp.js');
(async () => {
  const [, , route, out, w = 1366, h = 900, full = '', wait = 1500, js = ''] = process.argv;
  const srv = await serve(5197);
  const b = await launch({ port: 9497 });
  try {
    await b.viewport(Number(w), Number(h), Number(w) < 700);
    await b.goto('http://localhost:5197/' + route, Number(wait));
    if (js) { console.log(JSON.stringify(await b.eval(js))); await sleep(800); }
    await b.screenshot(out, { full: full === 'full' });
    console.log('errores:', JSON.stringify(b.errors));
  } finally { await b.close(); srv.close(); }
})();

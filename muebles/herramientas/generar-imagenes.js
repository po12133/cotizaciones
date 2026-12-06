// Genera los renders ilustrativos de assets/images/ con Chrome headless (WebGL por SwiftShader).
// Uso: node herramientas/generar-imagenes.js   (no se publica)
const fs = require('fs');
const path = require('path');
const { serve, launch, sleep, ROOT } = require('../tests/lib-cdp.js');
(async () => {
  const srv = await serve(5299, { tools: true });
  const b = await launch({ port: 9499 });
  try {
    await b.viewport(1600, 1000);
    await b.goto('http://localhost:5299/herramientas/render.html', 500);
    for (let i = 0; i < 100 && !(await b.eval('!!window.READY')); i++) await sleep(200);
    if (b.errors.length) console.log('Errores:', b.errors);
    const names = await b.eval('SHOT_NAMES');
    const only = process.argv[2];
    for (const n of names) {
      if (only && n !== only) continue;
      const t = Date.now();
      const url = await b.eval(`renderShot(${JSON.stringify(n)}, 'image/webp', 0.82)`);
      const buf = Buffer.from(url.split(',')[1], 'base64');
      fs.writeFileSync(path.join(ROOT, 'assets/images', n + '.webp'), buf);
      console.log(n, Math.round(buf.length / 1024) + ' KB', (Date.now() - t) + ' ms');
    }
    const sw = await b.eval('swatches()');
    for (const s of sw) fs.writeFileSync(path.join(ROOT, 'assets/textures', s.id + '.png'), Buffer.from(s.url.split(',')[1], 'base64'));
    console.log('Texturas:', sw.map((s) => s.id).join(', '));
    if (b.errors.length) console.log('Errores:', b.errors);
  } finally { await b.close(); srv.close(); }
})();

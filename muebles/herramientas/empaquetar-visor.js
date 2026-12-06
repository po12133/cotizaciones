// Genera js/viewer3d.bundle.js: el visor 3D (Three.js incluido) como script clásico.
// Se usa cuando la página se abre con file://, donde el navegador bloquea los módulos ES.
// Uso: node herramientas/empaquetar-visor.js [ruta a esbuild]  (volver a ejecutarlo tras cambiar viewer3d.js o furniture.js)
const path = require('path');
const ROOT = path.join(__dirname, '..');
const esbuildPath = process.argv[2] || process.env.ESBUILD || 'esbuild';
const esbuild = require(esbuildPath);
const vendor = path.join(ROOT, 'assets/vendor/three');
esbuild.build({
  entryPoints: [path.join(ROOT, 'js/viewer3d.js')],
  bundle: true, minify: true, format: 'iife', globalName: 'MPViewer3D', target: 'es2020', legalComments: 'none',
  outfile: path.join(ROOT, 'js/viewer3d.bundle.js'),
  banner: { js: '/* Visor 3D empaquetado para file:// — generado por herramientas/empaquetar-visor.js; no editar. Incluye Three.js (licencia MIT). */' },
  plugins: [{
    name: 'three-vendor',
    setup(b) {
      b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(vendor, 'three.module.min.js') }));
      b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(vendor, 'addons', a.path.slice('three/addons/'.length)) }));
    }
  }]
}).then(() => console.log('js/viewer3d.bundle.js generado')).catch((e) => { console.error(e.message); process.exit(1); });

// Genera js/icons.js con un subconjunto de Lucide (ISC License, lucide.dev).
// Uso: node herramientas/generar-iconos.js <ruta a node_modules/lucide-static/icons>
// No se publica (carpeta herramientas/ excluida en .dockerignore).
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2];
if (!SRC || !fs.existsSync(SRC)) { console.error('Indica la carpeta lucide-static/icons'); process.exit(1); }

const NAMES = `globe layout-template images inbox users contact calendar-days folder-kanban ruler receipt file-signature
folder-open box message-square-dot pen-tool git-compare-arrows user-round-check layers warehouse truck scissors
layout-grid factory kanban qr-code messages-square car circle-check-big shield-check bell-ring chart-pie chart-column
message-circle puzzle scan-line glasses sliders-horizontal sparkles grid-3x3 smartphone cpu home house search plus
minus x check chevron-down chevron-right chevron-left chevron-up arrow-right arrow-left arrow-up arrow-down trash-2
pencil save download upload printer share-2 link copy file-json rotate-ccw undo-2 redo-2 settings lock lock-open eye
eye-off maximize minimize camera image move-3d move rotate-3d zoom-in zoom-out mouse-pointer-2 pencil-line slash
circle square type highlighter eraser palette info triangle-alert circle-alert circle-x clock map-pin phone mail
facebook instagram building building-2 store briefcase sofa armchair lamp bed-double door-open app-window
log-in log-out user user-plus filter list table-2 star quote send paperclip at-sign hammer wrench package
package-plus package-minus arrow-left-right clipboard-check clipboard-list file-text file-down hard-drive tag
tags percent wallet banknote credit-card calculator trending-up trending-down activity gauge timer list-checks
history award thumbs-up thumbs-down reply circle-dot crosshair focus scan expand shrink layers-2 boxes component
hand trees grip-vertical menu panel-left external-link refresh-cw play pause badge-check ban circle-help
music-2 video monitor tablet-smartphone square-pen calendar-clock map route signature circle-plus list-plus
building-2 handshake target split blend paint-bucket flip-horizontal-2 columns-2 arrow-up-right shapes
ruler-dimension-line notebook-pen chart-line layout-dashboard cloud database server
file-up circle-check archive shopping-cart list-tree folder-plus pencil-ruler bookmark clock
`.split(/\s+/).filter(Boolean);

const out = {};
const missing = [];
for (const n of new Set(NAMES)) {
  const f = path.join(SRC, n + '.svg');
  if (!fs.existsSync(f)) { missing.push(n); continue; }
  const svg = fs.readFileSync(f, 'utf8');
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s*\n\s*/g, '').trim();
  out[n] = inner;
}
// Lucide retiró los íconos de marcas: se agregan trazos simplificados propios.
const BRANDS = {
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  instagram: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>',
  tiktok: '<path d="M16 3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.7V15a6 6 0 1 1-6-6v3.2A2.8 2.8 0 1 0 13 15V3z"/>'
};
for (const k in BRANDS) { out[k] = BRANDS[k]; const i = missing.indexOf(k); if (i >= 0) missing.splice(i, 1); }
if (missing.length) console.warn('No encontrados:', missing.join(', '));

const js = `/* Íconos: subconjunto de Lucide (ISC License, https://lucide.dev). Generado por herramientas/generar-iconos.js.
   Uso: MP.icon('sofa', { size: 18 }) o <i data-icon="sofa"></i> + MP.paintIcons(). */
(function (g) {
  var P = ${JSON.stringify(out)};
  function icon(name, o) {
    o = o || {};
    var s = o.size || 18;
    return '<svg class="ico ' + (o.cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (o.stroke || 1.75) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || P.circle) + '</svg>';
  }
  function paintIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (el.dataset.painted === el.dataset.icon) return;
      el.innerHTML = icon(el.dataset.icon, { size: Number(el.dataset.size) || undefined });
      el.dataset.painted = el.dataset.icon;
    });
  }
  g.MP = g.MP || {};
  g.MP.icon = icon;
  g.MP.paintIcons = paintIcons;
  g.MP.iconNames = Object.keys(P);
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'icons.js'), js);
console.log('js/icons.js:', Object.keys(out).length, 'íconos');

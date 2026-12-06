/* Modelos de muebles de demostración construidos con geometrías de Three.js.
   Cada pieza es un Mesh independiente con userData { part, name, kind, dims:[ancho, alto, prof] mm, finish }.
   Unidades: la escena trabaja en metros; las medidas de las piezas se expresan en milímetros.
   Origen de cada mueble: centro de su huella, sobre el piso (y = 0). */
import * as THREE from 'three';

// ── Acabados de melamina (texturas procedurales, sin imágenes externas) ──
export const FINISHES = {
  nogal: { name: 'Melamina nogal', base: '#6E472B', grain: '#3E2614', wood: true },
  roble: { name: 'Melamina roble', base: '#BE9066', grain: '#8A5E3A', wood: true },
  cerezo: { name: 'Melamina cerezo', base: '#9A5A3A', grain: '#6A351E', wood: true },
  blanco: { name: 'Melamina blanca', base: '#F1EEE8', grain: null },
  grafito: { name: 'Melamina grafito', base: '#3C3D40', grain: null },
  arena: { name: 'Melamina arena', base: '#D8C8AC', grain: null },
  azul: { name: 'Melamina azul petróleo', base: '#2D4A63', grain: null }
};
const SPECIAL = {
  metal: () => new THREE.MeshStandardMaterial({ color: 0xB9B9B9, metalness: 0.85, roughness: 0.3 }),
  negro: () => new THREE.MeshStandardMaterial({ color: 0x1E1E1E, metalness: 0.4, roughness: 0.5 }),
  vidrio: () => new THREE.MeshPhysicalMaterial({ color: 0xDDEEF2, metalness: 0, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.35 }),
  led: () => new THREE.MeshStandardMaterial({ color: 0xFFF3D6, emissive: 0xFFE2A8, emissiveIntensity: 1.6 }),
  tela: () => new THREE.MeshStandardMaterial({ color: 0x3A4048, roughness: 0.95 }),
  planta: () => new THREE.MeshStandardMaterial({ color: 0x4F7A4A, roughness: 0.9 }),
  maceta: () => new THREE.MeshStandardMaterial({ color: 0xCFC6B8, roughness: 0.8 }),
  piso: () => woodFloor(),
  pared: () => new THREE.MeshStandardMaterial({ color: 0xEDE8E0, roughness: 0.95 }),
  paredVieja: () => new THREE.MeshStandardMaterial({ color: 0xD9D2C5, roughness: 1 }),
  cemento: () => new THREE.MeshStandardMaterial({ color: 0xA9A49B, roughness: 1 }),
  carton: () => new THREE.MeshStandardMaterial({ color: 0xB08A5A, roughness: 1 }),
  cuadro: () => new THREE.MeshStandardMaterial({ color: 0x9FB2BF, roughness: 0.7 }),
  libro: () => new THREE.MeshStandardMaterial({ color: 0x7A4B3A, roughness: 0.8 })
};

const texCache = {};
function noise(ctx, w, h, a) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function finishTexture(id) {
  if (texCache[id]) return texCache[id];
  const f = FINISHES[id]; const c = document.createElement('canvas'); c.width = c.height = 512;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = f.base; ctx.fillRect(0, 0, 512, 512);
  if (f.grain) {
    const r = seeded(id.length * 7919 + 13);
    for (let i = 0; i < 140; i++) {
      const y0 = r() * 512, amp = 2 + r() * 6, freq = 0.004 + r() * 0.01, ph = r() * 6.28;
      ctx.strokeStyle = f.grain; ctx.globalAlpha = 0.05 + r() * 0.22; ctx.lineWidth = 0.6 + r() * 2.4;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) { const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * 0.05 + i) * 0.6; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    noise(ctx, 512, 512, 10);
  } else noise(ctx, 512, 512, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  texCache[id] = t;
  return t;
}
function woodFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const ctx = c.getContext('2d', { willReadFrequently: true }); const r = seeded(42);
  for (let row = 0; row < 8; row++) {
    let x = -r() * 400;
    while (x < 1024) {
      const len = 500 + r() * 500, l = 52 + r() * 14;
      ctx.fillStyle = `hsl(28, 30%, ${l}%)`; ctx.fillRect(x, row * 128, len, 128);
      ctx.strokeStyle = 'rgba(70,45,25,.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, row * 128, len, 128);
      for (let k = 0; k < 10; k++) { ctx.strokeStyle = `rgba(90,60,35,${0.05 + r() * 0.1})`; ctx.beginPath(); const yy = row * 128 + r() * 128; ctx.moveTo(x, yy); ctx.lineTo(x + len, yy + (r() - 0.5) * 8); ctx.stroke(); }
      x += len;
    }
  }
  noise(ctx, 1024, 1024, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
}
export function finishMaterial(id) {
  if (SPECIAL[id]) return SPECIAL[id]();
  const f = FINISHES[id] || FINISHES.blanco;
  return new THREE.MeshStandardMaterial({ map: finishTexture(id in FINISHES ? id : 'blanco'), roughness: f.wood ? 0.62 : 0.5, metalness: 0 });
}
export function applyFinish(mesh, id) {
  if (!mesh.isMesh || !(id in FINISHES)) return;
  const old = mesh.material; mesh.material = finishMaterial(id);
  if (old && old.emissive && mesh.material.emissive) mesh.material.emissive.copy(old.emissive);
  if (old) old.dispose();
  mesh.userData.finish = id;
}
export function finishSwatch(id) { const t = finishTexture(id); return t.image.toDataURL('image/png'); }

// ── Constructor de piezas ──
const MM = 0.001;
function part(parent, spec) {
  const [w, h, d] = spec.size;
  let geo;
  if (spec.shape === 'cyl') geo = new THREE.CylinderGeometry(w / 2 * MM, (spec.r2 || w / 2) * MM, h * MM, 24);
  else if (spec.shape === 'sphere') geo = new THREE.SphereGeometry(w / 2 * MM, 20, 14);
  else geo = new THREE.BoxGeometry(w * MM, h * MM, d * MM);
  const m = new THREE.Mesh(geo, finishMaterial(spec.finish || 'blanco'));
  m.position.set(spec.pos[0] * MM, spec.pos[1] * MM, spec.pos[2] * MM);
  if (spec.rot) m.rotation.set(spec.rot[0] || 0, spec.rot[1] || 0, spec.rot[2] || 0);
  m.castShadow = spec.shadow !== false; m.receiveShadow = true;
  m.name = spec.name;
  m.userData = { part: true, id: spec.id || spec.name, name: spec.name, kind: spec.kind || 'tablero', dims: [w, h, d], finish: spec.finish, selectable: spec.selectable !== false, material: spec.material };
  parent.add(m);
  return m;
}
function furniture(id, name, dims, meta) {
  const g = new THREE.Group();
  g.name = name; g.userData = Object.assign({ furniture: true, id, name, dims }, meta || {});
  return g;
}
const E = 18; // espesor estándar de melamina (mm)

// ── Muebles ──
export function desk(o = {}) {
  const W = o.width || 1800, H = 750, D = o.depth || 800, f = o.finish || 'nogal', a = o.accent || 'grafito';
  const g = furniture('escritorio', 'Escritorio ejecutivo', [W, H, D], { room: 'Gerencia' });
  part(g, { name: 'Tablero superior', size: [W, 36, D], pos: [0, H - 18, 0], finish: f, material: 'Melamina 18 mm doble (36 mm)' });
  part(g, { name: 'Lateral izquierdo', size: [36, H - 36, D - 40], pos: [-W / 2 + 18, (H - 36) / 2, 0], finish: f });
  const pw = 450;
  part(g, { name: 'Cajonera (cuerpo)', size: [pw, H - 36 - 20, D - 80], pos: [W / 2 - pw / 2 - 10, (H - 56) / 2 + 20, -10], finish: a });
  for (let i = 0; i < 3; i++) {
    const fh = (H - 80) / 3 - 6, y = 30 + fh / 2 + i * (fh + 6);
    part(g, { name: `Frente de cajón ${3 - i}`, kind: 'frente', size: [pw - 8, fh, E], pos: [W / 2 - pw / 2 - 10, y, D / 2 - 40 + E / 2], finish: f });
    part(g, { name: `Tirador ${3 - i}`, kind: 'tirador', size: [160, 12, 16], pos: [W / 2 - pw / 2 - 10, y + fh / 2 - 30, D / 2 - 40 + E + 8], finish: 'metal', material: 'Tirador de aluminio 160 mm' });
  }
  part(g, { name: 'Faldón frontal', size: [W - 36 - pw - 20, 380, E], pos: [-W / 2 + 36 + (W - 36 - pw - 20) / 2, H - 36 - 190 - 40, -D / 2 + 120], finish: a });
  part(g, { name: 'Pasacables', kind: 'accesorio', size: [70, 6, 70], shape: 'cyl', pos: [-W / 2 + 260, H + 1, -D / 2 + 120], finish: 'negro', material: 'Pasacables 70 mm' });
  return g;
}

export function shelf(o = {}) {
  const W = o.width || 1200, H = o.height || 2000, D = 350, f = o.finish || 'nogal', a = o.accent || 'blanco', n = o.shelves || 4;
  const g = furniture('estanteria', o.name || 'Estantería / biblioteca', [W, H, D], { room: o.room || 'Gerencia' });
  part(g, { name: 'Lateral izquierdo', size: [E, H, D], pos: [-W / 2 + E / 2, H / 2, 0], finish: f });
  part(g, { name: 'Lateral derecho', size: [E, H, D], pos: [W / 2 - E / 2, H / 2, 0], finish: f });
  part(g, { name: 'Techo', size: [W - 2 * E, E, D], pos: [0, H - E / 2, 0], finish: f });
  part(g, { name: 'Zócalo', kind: 'zocalo', size: [W - 2 * E, 80, E], pos: [0, 40, D / 2 - 30], finish: a });
  part(g, { name: 'Base', size: [W - 2 * E, E, D], pos: [0, 80 + E / 2, 0], finish: f });
  part(g, { name: 'Fondo', kind: 'fondo', size: [W - 2 * E, H - 80 - E, 6], pos: [0, (H + 80) / 2, -D / 2 + 3], finish: a, material: 'MDF 6 mm' });
  part(g, { name: 'División central', size: [E, H - 80 - 2 * E, D - 10], pos: [0, (H + 80) / 2, 5], finish: f });
  const span = (H - 80 - 2 * E) / (n + 1);
  for (let i = 1; i <= n; i++) {
    for (const side of [-1, 1]) part(g, { name: `Repisa ${i} ${side < 0 ? 'izquierda' : 'derecha'}`, size: [W / 2 - E * 1.5, E, D - 20], pos: [side * (W / 4), 80 + E + span * i, 10], finish: f });
  }
  if (o.books !== false) {
    const r = seeded(7);
    for (let i = 1; i <= n; i++) {
      if (i % 2 === 0) continue;
      let x = -W / 2 + E + 20;
      const y = 80 + E + span * i + E / 2;
      while (x < -60) { const bw = 25 + r() * 25, bh = 180 + r() * 90; part(g, { name: 'Libros (referencia)', kind: 'decoracion', selectable: false, size: [bw, bh, 220], pos: [x + bw / 2, y + bh / 2, 0], finish: 'libro' }); x += bw + 2; }
    }
  }
  return g;
}

export function cabinet(o = {}) {
  const W = o.width || 500, H = o.height || 1100, D = 600, f = o.finish || 'grafito', fr = o.front || 'nogal';
  const g = furniture('archivador', 'Archivador', [W, H, D], { room: 'Gerencia' });
  part(g, { name: 'Cuerpo', size: [W, H - 25, D - E], pos: [0, (H - 25) / 2, -E / 2], finish: f });
  part(g, { name: 'Tapa superior', size: [W + 10, 25, D + 5], pos: [0, H - 12.5, 0], finish: fr });
  const n = o.drawers || 3, fh = (H - 25 - 60) / n - 5;
  for (let i = 0; i < n; i++) {
    const y = 50 + fh / 2 + i * (fh + 5);
    part(g, { name: `Cajón archivador ${n - i}`, kind: 'frente', size: [W - 6, fh, E], pos: [0, y, D / 2 - E / 2], finish: fr, material: 'Correderas telescópicas 500 mm' });
    part(g, { name: `Tirador ${n - i}`, kind: 'tirador', size: [128, 12, 16], pos: [0, y + fh / 2 - 40, D / 2 + 8], finish: 'metal' });
  }
  return g;
}

export function reception(o = {}) {
  const W = o.width || 2400, H = 1100, D = 700, f = o.finish || 'blanco', a = o.accent || 'nogal';
  const g = furniture('recepcion', 'Mostrador de recepción', [W, H, D], { room: 'Recepción' });
  part(g, { name: 'Frente principal', size: [W, H - 40, 36], pos: [0, (H - 40) / 2 + 40, D / 2 - 18], finish: f });
  part(g, { name: 'Franja decorativa', kind: 'frente', size: [W - 200, 160, 8], pos: [0, 520, D / 2 + 4], finish: a });
  part(g, { name: 'Luz LED lineal', kind: 'led', size: [W - 200, 12, 10], pos: [0, 430, D / 2 + 6], finish: 'led', material: 'Perfil LED cálido (referencia)' });
  part(g, { name: 'Lateral izquierdo', size: [36, H - 40, D], pos: [-W / 2 + 18, (H - 40) / 2 + 40, 0], finish: f });
  part(g, { name: 'Lateral derecho', size: [36, H - 40, D], pos: [W / 2 - 18, (H - 40) / 2 + 40, 0], finish: f });
  part(g, { name: 'Repisa de atención', size: [W + 40, 36, 300], pos: [0, H + 18, D / 2 - 120], finish: a });
  part(g, { name: 'Superficie de trabajo', size: [W - 72, 25, D - 60], pos: [0, 750, -20], finish: a });
  part(g, { name: 'Zócalo', kind: 'zocalo', size: [W - 40, 40, D - 80], pos: [0, 20, -20], finish: 'negro' });
  part(g, { name: 'Cajonera interior', size: [450, 680, D - 120], pos: [W / 2 - 300, 380, -40], finish: 'grafito' });
  return g;
}

export function meetingTable(o = {}) {
  const W = o.width || 2400, H = 750, D = 1100, f = o.finish || 'nogal';
  const g = furniture('mesa-reuniones', 'Mesa de reuniones', [W, H, D], { room: 'Sala de reuniones' });
  part(g, { name: 'Cubierta', size: [W, 36, D], pos: [0, H - 18, 0], finish: f });
  for (const s of [-1, 1]) part(g, { name: `Pedestal ${s < 0 ? 'izquierdo' : 'derecho'}`, size: [80, H - 36, D - 300], pos: [s * (W / 2 - 400), (H - 36) / 2, 0], finish: 'grafito' });
  part(g, { name: 'Viga de unión', size: [W - 800, 120, 40], pos: [0, H - 36 - 60, 0], finish: 'grafito' });
  part(g, { name: 'Caja de conexiones', kind: 'accesorio', size: [300, 8, 120], pos: [0, H + 4, 0], finish: 'negro', material: 'Caja de conexiones empotrable' });
  return g;
}

export function sideboard(o = {}) {
  const W = o.width || 1600, H = 800, D = 450, f = o.finish || 'grafito', fr = o.front || 'nogal';
  const g = furniture('auxiliar', o.name || 'Mueble auxiliar', [W, H, D], { room: o.room || 'Sala de reuniones' });
  part(g, { name: 'Cuerpo', size: [W, H - 100, D - E], pos: [0, 100 + (H - 100) / 2, -E / 2], finish: f });
  part(g, { name: 'Patas metálicas', kind: 'accesorio', size: [W - 100, 100, 30], pos: [0, 50, 0], finish: 'negro' });
  const n = 4, dw = (W - 10) / n;
  for (let i = 0; i < n; i++) {
    part(g, { name: `Puerta ${i + 1}`, kind: 'frente', size: [dw - 4, H - 110, E], pos: [-W / 2 + 5 + dw / 2 + i * dw, 100 + (H - 100) / 2, D / 2 - E / 2], finish: fr, material: 'Bisagras cierre suave' });
    part(g, { name: `Tirador puerta ${i + 1}`, kind: 'tirador', size: [12, 160, 16], pos: [-W / 2 + 5 + dw / 2 + i * dw + (i % 2 ? -1 : 1) * (dw / 2 - 40), 100 + (H - 100) / 2, D / 2 + 8], finish: 'metal' });
  }
  return g;
}

export function chair(o = {}) {
  const g = furniture('silla', o.name || 'Silla (referencia)', [600, 1050, 600], { reference: true });
  part(g, { name: 'Asiento (referencia)', kind: 'referencia', size: [500, 70, 480], pos: [0, 470, 0], finish: 'tela' });
  part(g, { name: 'Respaldo (referencia)', kind: 'referencia', size: [480, 520, 60], pos: [0, 790, -230], finish: 'tela', rot: [-0.08, 0, 0] });
  part(g, { name: 'Columna (referencia)', kind: 'referencia', size: [50, 380, 50], shape: 'cyl', pos: [0, 240, 0], finish: 'negro' });
  part(g, { name: 'Base (referencia)', kind: 'referencia', size: [560, 30, 560], shape: 'cyl', pos: [0, 40, 0], finish: 'negro' });
  return g;
}

export function wardrobe(o = {}) {
  const W = o.width || 2400, H = o.height || 2400, D = 600, f = o.finish || 'blanco', fr = o.front || 'roble';
  const g = furniture('ropero', 'Ropero empotrado', [W, H, D], { room: 'Dormitorio' });
  part(g, { name: 'Cuerpo', size: [W, H, D - E], pos: [0, H / 2, -E / 2], finish: f });
  const n = o.doors || 4, dw = W / n;
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + dw / 2 + i * dw;
    part(g, { name: `Puerta ${i + 1}`, kind: 'frente', size: [dw - 4, H - 500, E], pos: [x, 500 + (H - 500) / 2, D / 2 - E / 2], finish: fr });
    part(g, { name: `Tirador ${i + 1}`, kind: 'tirador', size: [12, 400, 16], pos: [x + (i % 2 ? -1 : 1) * (dw / 2 - 50), 1300, D / 2 + 8], finish: 'negro' });
    for (let k = 0; k < 2; k++) part(g, { name: `Cajón ${i + 1}.${k + 1}`, kind: 'frente', size: [dw - 4, 230, E], pos: [x, 20 + 115 + k * 240, D / 2 - E / 2], finish: f });
  }
  return g;
}

export function kitchen(o = {}) {
  const W = o.width || 3200, f = o.finish || 'blanco', fr = o.front || 'nogal', top = o.top || 'grafito';
  const g = furniture('cocina', 'Cocina lineal', [W, 2300, 600], { room: 'Cocina' });
  const mods = Math.round(W / 600), mw = W / mods;
  part(g, { name: 'Zócalo', kind: 'zocalo', size: [W, 100, 540], pos: [0, 50, -10], finish: 'negro' });
  part(g, { name: 'Muebles bajos (cuerpos)', size: [W, 760, 560], pos: [0, 100 + 380, -20], finish: f });
  part(g, { name: 'Mesón', size: [W + 20, 40, 620], pos: [0, 880, 0], finish: top, material: 'Mesón posformado 40 mm' });
  part(g, { name: 'Salpicadero', kind: 'fondo', size: [W, 600, 10], pos: [0, 1200, -295], finish: 'arena' });
  part(g, { name: 'Muebles altos (cuerpos)', size: [W, 700, 340], pos: [0, 1500 + 350, -130], finish: f });
  for (let i = 0; i < mods; i++) {
    const x = -W / 2 + mw / 2 + i * mw;
    if (i === 1) part(g, { name: 'Anafe (referencia)', kind: 'referencia', size: [mw - 80, 10, 480], pos: [x, 905, 0], finish: 'negro' });
    part(g, { name: `Frente bajo ${i + 1}`, kind: 'frente', size: [mw - 4, 756, E], pos: [x, 100 + 380, 270], finish: fr });
    part(g, { name: `Frente alto ${i + 1}`, kind: 'frente', size: [mw - 4, 696, E], pos: [x, 1850, 50], finish: fr });
    part(g, { name: `Tirador bajo ${i + 1}`, kind: 'tirador', size: [mw - 200, 12, 16], pos: [x, 830, 288], finish: 'metal' });
  }
  return g;
}

export function tvUnit(o = {}) {
  const W = o.width || 2200, f = o.finish || 'nogal', a = o.accent || 'blanco';
  const g = furniture('rack-tv', 'Mueble de TV', [W, 1800, 420], { room: 'Sala' });
  part(g, { name: 'Panel de fondo', size: [W, 1400, E], pos: [0, 400 + 700, -200], finish: f });
  part(g, { name: 'Mueble bajo', size: [W, 420, 420], pos: [0, 90 + 210, 0], finish: a });
  part(g, { name: 'Repisa flotante', size: [W * 0.4, 30, 260], pos: [W * 0.28, 1500, -80], finish: f });
  part(g, { name: 'Televisor (referencia)', kind: 'referencia', size: [1250, 720, 40], pos: [-W * 0.12, 1150, -170], finish: 'negro' });
  for (let i = 0; i < 3; i++) part(g, { name: `Frente ${i + 1}`, kind: 'frente', size: [W / 3 - 6, 400, E], pos: [-W / 3 + i * W / 3, 300, 210], finish: i === 1 ? f : a });
  part(g, { name: 'Luz LED', kind: 'led', size: [W - 40, 10, 10], pos: [0, 1795, -185], finish: 'led' });
  return g;
}

export function storeCounter(o = {}) {
  const g = furniture('tienda', 'Exhibidor y mostrador comercial', [3600, 2400, 1800], { room: 'Tienda' });
  const c = reception({ width: 1800, finish: o.finish || 'arena', accent: o.accent || 'nogal' });
  c.position.set(0.6, 0, 0.5); c.rotation.y = 0; g.add(c);
  const s = shelf({ width: 1800, height: 2400, finish: 'nogal', accent: 'grafito', shelves: 5, books: false, name: 'Exhibidor de pared', room: 'Tienda' });
  s.position.set(-0.9, 0, -1.1); g.add(s);
  const s2 = shelf({ width: 1400, height: 2400, finish: 'nogal', accent: 'grafito', shelves: 5, books: false, name: 'Exhibidor de pared 2', room: 'Tienda' });
  s2.position.set(1.0, 0, -1.1); g.add(s2);
  return g;
}

export function plant(o = {}) {
  const g = furniture('planta', 'Planta (referencia)', [400, 1200, 400], { reference: true });
  part(g, { name: 'Maceta (referencia)', kind: 'referencia', size: [320, 380, 320], shape: 'cyl', r2: 130, pos: [0, 190, 0], finish: 'maceta', selectable: false });
  part(g, { name: 'Follaje (referencia)', kind: 'referencia', size: [520, 520, 520], shape: 'sphere', pos: [0, 700, 0], finish: 'planta', selectable: false });
  part(g, { name: 'Follaje 2 (referencia)', kind: 'referencia', size: [380, 380, 380], shape: 'sphere', pos: [80, 980, 40], finish: 'planta', selectable: false });
  return g;
}

// ── Ambientes ──
export function room(o = {}) {
  const W = o.width || 6000, Dp = o.depth || 5000, H = o.height || 2700;
  const g = new THREE.Group(); g.name = 'Ambiente'; g.userData = { room: true };
  const floor = part(g, { name: 'Piso', kind: 'ambiente', size: [W, 20, Dp], pos: [0, -10, 0], finish: o.bare ? 'cemento' : 'piso', selectable: false });
  floor.castShadow = false;
  if (floor.material.map) floor.material.map.repeat.set(W / 1600, Dp / 1600);
  const wall = o.bare ? 'paredVieja' : 'pared';
  part(g, { name: 'Pared posterior', kind: 'ambiente', size: [W, H, 100], pos: [0, H / 2, -Dp / 2 - 50], finish: wall, selectable: false, shadow: false });
  const left = part(g, { name: 'Pared izquierda', kind: 'ambiente', size: [100, H, Dp], pos: [-W / 2 - 50, H / 2, 0], finish: wall, selectable: false, shadow: false });
  if (o.window !== false) {
    part(g, { name: 'Ventana', kind: 'ambiente', size: [20, 1300, 1800], pos: [-W / 2 + 5, 1500, Dp * 0.1], finish: 'vidrio', selectable: false, shadow: false });
    part(g, { name: 'Marco de ventana', kind: 'ambiente', size: [30, 1360, 60], pos: [-W / 2 + 10, 1500, Dp * 0.1 - 900], finish: 'negro', selectable: false });
    part(g, { name: 'Marco de ventana 2', kind: 'ambiente', size: [30, 1360, 60], pos: [-W / 2 + 10, 1500, Dp * 0.1 + 900], finish: 'negro', selectable: false });
  }
  left.userData.wall = true;
  if (o.clutter) {
    const r = seeded(11);
    for (let i = 0; i < 5; i++) part(g, { name: 'Caja (estado original)', kind: 'ambiente', size: [400 + r() * 300, 300 + r() * 250, 350 + r() * 200], pos: [-W / 4 + r() * W / 2, 180, -Dp / 4 + r() * Dp / 3], rot: [0, r() * 0.8, 0], finish: 'carton', selectable: false });
    part(g, { name: 'Mesa antigua (estado original)', kind: 'ambiente', size: [1200, 740, 600], pos: [W / 5, 370, -Dp / 2 + 500], finish: 'cemento', selectable: false });
  }
  if (o.art) part(g, { name: 'Cuadro (referencia)', kind: 'ambiente', size: [1100, 700, 30], pos: [o.artX || 0, 1650, -Dp / 2 + 15], finish: 'cuadro', selectable: false });
  return g;
}

// Oficina corporativa de demostración: recepción, gerencia y sala de reuniones en un solo ambiente.
// params permite generar versiones del diseño (v1, v2, v3).
export function office(p = {}) {
  const P = Object.assign({ deskWidth: 1800, main: 'nogal', accent: 'grafito', reception: 'blanco', shelves: 4, tableWidth: 2400, sideboard: true }, p);
  const g = new THREE.Group(); g.name = 'Oficina corporativa'; g.userData = { scene: true, params: P };
  g.add(room({ width: 9000, depth: 6500, art: true, artX: 1800 }));
  const r = reception({ finish: P.reception, accent: P.main }); r.position.set(-2.7, 0, 1.6); r.rotation.y = 0; g.add(r);
  const d = desk({ width: P.deskWidth, finish: P.main, accent: P.accent }); d.position.set(0.4, 0, -1.4); g.add(d);
  const c1 = chair({ name: 'Silla ejecutiva (referencia)' }); c1.position.set(0.4, 0, -2.2); c1.rotation.y = 0; g.add(c1);
  const sh = shelf({ finish: P.main, accent: P.accent === 'grafito' ? 'blanco' : P.accent, shelves: P.shelves }); sh.position.set(0.3, 0, -3.05); g.add(sh);
  const cb = cabinet({ finish: P.accent, front: P.main }); cb.position.set(1.6, 0, -2.9); g.add(cb);
  const t = meetingTable({ width: P.tableWidth, finish: P.main }); t.position.set(3.0, 0, 1.3); t.rotation.y = Math.PI / 2; g.add(t);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const ch = chair({ name: 'Silla de reunión (referencia)' }); ch.scale.setScalar(0.9); ch.position.set(3.0 + s * 0.85, 0, 0.55 + i * 0.75); ch.rotation.y = s * Math.PI / 2 * -1; g.add(ch); }
  if (P.sideboard) { const sb = sideboard({ finish: P.accent, front: P.main }); sb.position.set(4.3, 0, -2.95); g.add(sb); }
  const pl = plant(); pl.position.set(-4.0, 0, -2.7); g.add(pl);
  return g;
}

export const MODELS = {
  oficina: { name: 'Ambiente de oficina (varios muebles)', build: (p) => office(p) },
  escritorio: { name: 'Escritorio ejecutivo', build: (p) => desk(p) },
  estanteria: { name: 'Estantería / biblioteca', build: (p) => shelf(p) },
  archivador: { name: 'Archivador', build: (p) => cabinet(p) },
  recepcion: { name: 'Mostrador de recepción', build: (p) => reception(p) },
  mesa: { name: 'Mesa de reuniones', build: (p) => meetingTable(p) },
  auxiliar: { name: 'Mueble auxiliar', build: (p) => sideboard(p) },
  ropero: { name: 'Ropero empotrado', build: (p) => wardrobe(p) },
  cocina: { name: 'Cocina lineal', build: (p) => kitchen(p) },
  rack: { name: 'Mueble de TV', build: (p) => tvUnit(p) }
};

// Recorre las piezas seleccionables de un objeto.
export function parts(root) { const out = []; root.traverse((o) => { if (o.isMesh && o.userData.part && o.userData.selectable !== false && o.userData.kind !== 'ambiente') out.push(o); }); return out; }
export function owner(mesh) { let o = mesh; while (o && !(o.userData && o.userData.furniture)) o = o.parent; return o; }

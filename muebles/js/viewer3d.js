/* Visualizador 3D real (Three.js + OrbitControls + GLTFLoader).
   Uso: const v = await createViewer(contenedor, { model: 'oficina', params, toolbar: true, panel: elemento });
   Funciones: vistas, pantalla completa, selección por raycasting, resaltado, mostrar/ocultar, acabados,
   medidas, vista explosionada, capturas, importación GLB/glTF, marcadores 3D de observaciones. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as F from './furniture.js';

const esc = (s) => window.MP.ui.esc(s);
const ico = (n, s) => window.MP.ui.ico(n, s);
export const MODELS = F.MODELS;
export const FINISHES = F.FINISHES;
export { F as furniture };

export async function createViewer(host, opts = {}) {
  host.classList.add('v3d');
  host.innerHTML = '<div class="vloading">Cargando visualizador 3D…</div>';
  const W = () => host.clientWidth || 800, H = () => host.clientHeight || 500;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
  } catch (e) {
    host.innerHTML = '<div class="vloading">Este dispositivo no admite WebGL: no es posible mostrar el modelo 3D.</div>';
    throw e;
  }
  host.innerHTML = '';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W(), H());
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Modelo 3D interactivo: arrastre para rotar, rueda o pellizco para acercar, clic derecho o dos dedos para desplazar');
  renderer.domElement.setAttribute('role', 'img');

  const labels = new CSS2DRenderer();
  labels.setSize(W(), H());
  Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  host.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xE9E4DC);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xFFF6EA, 0x8A7560, 0.5));
  const sun = new THREE.DirectionalLight(0xFFF1DC, 1.8);
  sun.position.set(-6, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 40 });
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = -0.001;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.02, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true; controls.maxPolarAngle = Math.PI * 0.495;

  const content = new THREE.Group(); scene.add(content);
  const markers = new THREE.Group(); scene.add(markers);
  const dims = new THREE.Group(); scene.add(dims);

  const state = { selected: null, explode: 0, dims: false, obsMode: false, modelKey: null, params: null, listeners: {}, anim: null, home: null };
  const emit = (ev, data) => (state.listeners[ev] || []).forEach((fn) => fn(data));

  // ── Modelo ──
  function clear() {
    content.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); } });
    content.clear(); clearDims(); state.selected = null; state.explode = 0;
  }
  function prepare() {
    content.traverse((o) => { if (o.isMesh && o.userData.part) o.userData.basePos = o.position.clone(); if (o.userData && o.userData.furniture) o.userData.basePos = o.position.clone(); });
  }
  function setModel(key, params) {
    clear();
    const def = F.MODELS[key] || F.MODELS.oficina;
    const obj = def.build(params || {});
    content.add(obj);
    state.modelKey = key; state.params = params || {};
    ground.visible = key !== 'oficina';
    prepare(); frame('persp', false); emit('model', { key });
  }
  function loadGLB(buffer, name) {
    return new Promise((resolve, reject) => {
      new GLTFLoader().parse(buffer, '', (gltf) => {
        clear();
        const root = gltf.scene || gltf.scenes[0];
        if (!root) return reject(new Error('El archivo no contiene escenas.'));
        const wrap = new THREE.Group(); wrap.name = name || 'Modelo importado'; wrap.userData = { furniture: true, id: 'glb', name: wrap.name, imported: true };
        let n = 0;
        root.traverse((o) => {
          if (o.isMesh) {
            n++; o.castShadow = o.receiveShadow = true;
            if (Array.isArray(o.material)) o.material = o.material[0];
            o.material = o.material.clone();
            o.userData = Object.assign({}, o.userData, { part: true, id: o.uuid, name: o.name || (o.parent && o.parent.name) || 'Componente ' + n, kind: 'importado', selectable: true });
          }
        });
        if (!n) return reject(new Error('El archivo no contiene geometría visible.'));
        // Modelos exportados en milímetros o centímetros: se escalan a metros para la vista.
        const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
        const max = Math.max(size.x, size.y, size.z);
        if (max > 200) root.scale.setScalar(0.001); else if (max > 30) root.scale.setScalar(0.01);
        const b2 = new THREE.Box3().setFromObject(root), c = b2.getCenter(new THREE.Vector3());
        root.position.sub(new THREE.Vector3(c.x, b2.min.y, c.z));
        wrap.add(root); content.add(wrap);
        root.updateMatrixWorld(true);
        content.traverse((o) => { if (o.isMesh && o.userData.part) { const bb = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); o.userData.dims = [bb.x, bb.y, bb.z].map((v) => Math.round(v * 1000)); } });
        state.modelKey = 'glb'; ground.visible = true;
        prepare(); frame('persp', false); emit('model', { key: 'glb', parts: n });
        resolve({ parts: n });
      }, (err) => reject(new Error('No se pudo leer el modelo: ' + (err && err.message ? err.message : 'formato no compatible'))));
    });
  }

  // ── Cámara ──
  function bounds() {
    const box = new THREE.Box3();
    content.traverse((o) => { if (o.isMesh && o.visible && o.userData.kind !== 'ambiente') box.expandByObject(o); });
    if (box.isEmpty()) box.setFromObject(content);
    return box;
  }
  function frame(view, animate = true) {
    const box = bounds(), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const r = Math.max(s.x, s.y, s.z) * 0.5 + 0.2;
    const d = r / Math.sin((camera.fov * Math.PI / 180) / 2) * 0.9;
    const dirs = { front: [0, 0.08, 1], side: [1, 0.08, 0], top: [0, 1, 0.0001], persp: [-0.55, 0.5, 0.85] };
    const v = new THREE.Vector3(...(dirs[view] || dirs.persp)).normalize().multiplyScalar(d);
    const target = c.clone();
    moveTo(c.clone().add(v), target, animate);
    if (!state.home || view === 'persp') state.home = { pos: c.clone().add(v), target };
  }
  function moveTo(pos, target, animate = true) {
    if (!animate) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return; }
    const p0 = camera.position.clone(), t0 = controls.target.clone(), t1 = performance.now();
    state.anim = (now) => {
      const k = Math.min(1, (now - t1) / 450), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(p0, pos, e); controls.target.lerpVectors(t0, target, e);
      if (k >= 1) state.anim = null;
    };
  }
  const getCamera = () => ({ pos: camera.position.toArray().map((v) => +v.toFixed(3)), target: controls.target.toArray().map((v) => +v.toFixed(3)) });
  const setCamera = (c, animate = true) => moveTo(new THREE.Vector3(...c.pos), new THREE.Vector3(...c.target), animate);

  // ── Selección ──
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pick(ev, filter) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const targets = [];
    content.traverse((o) => { if (o.isMesh && o.visible && o.userData.part && filter(o)) targets.push(o); });
    return ray.intersectObjects(targets, false)[0] || null;
  }
  function highlight(mesh, on) {
    if (!mesh || !mesh.material || !mesh.material.emissive) return;
    if (on) { mesh.userData._em = mesh.material.emissive.getHex(); mesh.material.emissive.setHex(0x6B3A00); mesh.material.emissiveIntensity = 0.45; }
    else { mesh.material.emissive.setHex(mesh.userData._em || 0); mesh.material.emissiveIntensity = mesh.userData.kind === 'led' ? 1.6 : 1; }
  }
  function select(mesh) {
    if (state.selected) highlight(state.selected, false);
    state.selected = mesh || null;
    if (mesh) highlight(mesh, true);
    if (state.dims) showDims();
    emit('select', mesh ? info(mesh) : null);
  }
  function info(mesh) {
    const f = F.owner(mesh);
    return { mesh, id: mesh.uuid, name: mesh.userData.name, kind: mesh.userData.kind, dims: mesh.userData.dims, finish: mesh.userData.finish, finishName: F.FINISHES[mesh.userData.finish] ? F.FINISHES[mesh.userData.finish].name : (mesh.userData.material || 'Material del modelo'), material: mesh.userData.material, furniture: f ? f.userData.name : '', furnitureDims: f ? f.userData.dims : null, visible: mesh.visible };
  }
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    if (state.obsMode) {
      const hit = pick(e, () => true);
      if (!hit) { window.MP.ui.toast('Toque una superficie del modelo para ubicar la observación.', 'info'); return; }
      const f = F.owner(hit.object);
      emit('point', { point: hit.point.toArray().map((v) => +v.toFixed(3)), component: hit.object.userData.name, furniture: f ? f.userData.name : (hit.object.userData.kind === 'ambiente' ? 'Ambiente' : ''), camera: getCamera() });
      return;
    }
    const hit = pick(e, (o) => o.userData.selectable !== false && o.userData.kind !== 'ambiente');
    select(hit ? hit.object : null);
  });

  // ── Visibilidad, acabados, explosión, medidas ──
  const parts = () => F.parts(content);
  function setVisible(mesh, v) { mesh.visible = v; if (!v && state.selected === mesh) select(null); emit('visibility'); }
  function showAll() { parts().forEach((m) => (m.visible = true)); emit('visibility'); }
  function isolate(mesh) { const f = F.owner(mesh); parts().forEach((m) => (m.visible = F.owner(m) === f)); content.traverse((o) => { if (o.isMesh && o.userData.kind === 'ambiente') o.visible = false; }); emit('visibility'); frame('persp'); }
  function setFinish(id, scope) {
    const targets = scope === 'sel' && state.selected ? [state.selected] : scope === 'furniture' && state.selected ? parts().filter((m) => F.owner(m) === F.owner(state.selected)) : parts().filter((m) => m.userData.finish && F.FINISHES[m.userData.finish] && m.userData.kind !== 'tirador');
    let n = 0;
    targets.forEach((m) => { if (m.userData.finish in F.FINISHES || m.userData.kind === 'importado') { const was = m === state.selected; if (was) highlight(m, false); if (m.userData.kind === 'importado') { m.material.map = F.finishTexture(id); m.material.color.set(0xffffff); m.material.needsUpdate = true; m.userData.finish = id; } else F.applyFinish(m, id); if (was) highlight(m, true); n++; } });
    emit('finish', { id, count: n });
    return n;
  }
  function setExplode(f) {
    state.explode = f;
    content.traverse((o) => {
      if (o.userData && o.userData.furniture && o.userData.basePos) {
        const furnParts = []; o.children.forEach((c) => { if (c.isMesh && c.userData.basePos) furnParts.push(c); });
        if (!furnParts.length) return;
        const box = new THREE.Box3(); furnParts.forEach((c) => box.expandByPoint(c.userData.basePos));
        const center = box.getCenter(new THREE.Vector3());
        furnParts.forEach((c) => { const dir = c.userData.basePos.clone().sub(center); c.position.copy(c.userData.basePos).add(dir.multiplyScalar(f * 0.9)); });
      }
    });
    if (state.modelKey === 'glb') {
      const ps = parts();
      ps.forEach((m) => m.position.copy(m.userData.basePos));
      if (f) {
        content.updateMatrixWorld(true);
        const box = new THREE.Box3(); ps.forEach((m) => box.expandByObject(m));
        const c = box.getCenter(new THREE.Vector3());
        ps.forEach((m) => {
          const off = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).sub(c).multiplyScalar(f * 0.6);
          const s = m.parent.getWorldScale(new THREE.Vector3());
          m.position.add(new THREE.Vector3(off.x / s.x, off.y / s.y, off.z / s.z));
        });
      }
    }
    if (state.dims) showDims();
  }
  function clearDims() { dims.traverse((o) => { if (o.element) o.element.remove(); }); dims.clear(); }
  function showDims() {
    clearDims();
    if (!state.dims) return;
    let target = state.selected ? F.owner(state.selected) : null;
    const box = target ? new THREE.Box3().setFromObject(target) : bounds();
    if (box.isEmpty()) return;
    const s = box.getSize(new THREE.Vector3());
    const helper = new THREE.Box3Helper(box, 0xB9824A); dims.add(helper);
    const mk = (text, pos) => { const d = document.createElement('div'); d.className = 'dim-label'; d.textContent = text; const o = new CSS2DObject(d); o.position.copy(pos); dims.add(o); };
    const mm = (v) => Math.round(v * 1000).toLocaleString('es-BO') + ' mm';
    mk('Ancho ' + mm(s.x), new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, box.max.z));
    mk('Alto ' + mm(s.y), new THREE.Vector3(box.max.x, (box.min.y + box.max.y) / 2, box.max.z));
    mk('Prof. ' + mm(s.z), new THREE.Vector3(box.max.x, box.min.y, (box.min.z + box.max.z) / 2));
  }
  function toggleDims(on) { state.dims = on === undefined ? !state.dims : on; showDims(); return state.dims; }

  // ── Marcadores de observaciones ──
  function setMarkers(list, selectedId) {
    markers.traverse((o) => { if (o.element) o.element.remove(); });
    markers.clear();
    (list || []).forEach((ob) => {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: ob.status === 'Resuelta' ? 0x2E7D4F : 0xB9824A, depthTest: false }));
      sph.position.fromArray(ob.point); sph.renderOrder = 10; markers.add(sph);
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'marker-label ' + (ob.status || '') + (ob.id === selectedId ? ' sel' : '');
      el.textContent = ob.n; el.title = ob.text; el.setAttribute('aria-label', 'Observación ' + ob.n + ': ' + ob.text);
      el.addEventListener('click', (e) => { e.stopPropagation(); emit('marker', ob); });
      const lab = new CSS2DObject(el); lab.position.fromArray(ob.point); lab.position.y += 0.06; markers.add(lab);
    });
  }
  function setObsMode(on) { state.obsMode = on; host.classList.toggle('obs-mode', on); renderer.domElement.style.cursor = on ? 'crosshair' : ''; emit('obsmode', on); }

  // ── Captura y exportación ──
  function screenshot(type = 'image/png') { renderer.render(scene, camera); return renderer.domElement.toDataURL(type, 0.92); }
  function exportGLB() {
    return new Promise((res, rej) => new GLTFExporter().parse(content, (r) => res(new Blob([r], { type: 'model/gltf-binary' })), (e) => rej(e), { binary: true, onlyVisible: true }));
  }

  // ── Barra de herramientas ──
  if (opts.toolbar !== false) {
    const bar = document.createElement('div'); bar.className = 'vtools';
    const B = (act, icon, label, extra = '') => `<button type="button" class="btn sm" data-v="${act}" title="${label}" aria-label="${label}" ${extra}>${ico(icon, 15)}<span class="vt-l">${label}</span></button>`;
    bar.innerHTML = B('persp', 'rotate-3d', 'Perspectiva') + B('front', 'square', 'Frontal') + B('side', 'columns-2', 'Lateral') + B('top', 'layout-grid', 'Superior') + B('reset', 'rotate-ccw', 'Reiniciar') +
      B('dims', 'ruler-dimension-line', 'Medidas', 'aria-pressed="false"') + B('explode', 'boxes', 'Explosionar', 'aria-pressed="false"') + B('shot', 'camera', 'Captura') + B('full', 'maximize', 'Pantalla completa');
    host.appendChild(bar);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const a = b.dataset.v;
      if (['persp', 'front', 'side', 'top'].includes(a)) frame(a);
      if (a === 'reset') { showAll(); setExplode(0); bar.querySelector('[data-v="explode"]').classList.remove('on'); select(null); content.traverse((o) => { if (o.isMesh && o.userData.kind === 'ambiente') o.visible = true; }); frame('persp'); }
      if (a === 'dims') { const on = toggleDims(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
      if (a === 'explode') { const on = state.explode === 0; setExplode(on ? 0.6 : 0); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
      if (a === 'shot') emit('screenshot', screenshot());
      if (a === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else if (host.requestFullscreen) host.requestFullscreen().catch(() => window.MP.ui.toast('El navegador no permitió la pantalla completa.', 'warn')); }
    });
    if (opts.compact) bar.querySelectorAll('.vt-l').forEach((s) => s.remove());
    else bar.querySelectorAll('.vt-l').forEach((s) => { s.style.display = W() < 700 ? 'none' : ''; });
  }
  const hint = document.createElement('div'); hint.className = 'vhint';
  hint.textContent = 'Arrastre para rotar · rueda o pellizco para acercar · clic derecho o dos dedos para desplazar · clic para seleccionar';
  if (opts.hint !== false) host.appendChild(hint);

  // ── Bucle ──
  let visible = true;
  const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }); io.observe(host);
  const ro = new ResizeObserver(() => { const w = W(), h = H(); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); labels.setSize(w, h); });
  ro.observe(host);
  renderer.setAnimationLoop((now) => {
    if (!visible) return;
    if (state.anim) state.anim(now);
    controls.update();
    renderer.render(scene, camera); labels.render(scene, camera);
  });

  function dispose() {
    renderer.setAnimationLoop(null); io.disconnect(); ro.disconnect(); clear(); controls.dispose(); renderer.dispose(); pmrem.dispose();
    renderer.forceContextLoss && renderer.forceContextLoss();
  }

  if (opts.glb) await loadGLB(opts.glb, opts.glbName);
  else setModel(opts.model || 'oficina', opts.params);

  const api = {
    scene, camera, controls, renderer, content, setModel, loadGLB, frame, getCamera, setCamera, select, setVisible, showAll, isolate, parts, info,
    setFinish, setExplode, toggleDims, setMarkers, setObsMode, screenshot, exportGLB, dispose,
    get state() { return state; },
    on(ev, fn) { (state.listeners[ev] = state.listeners[ev] || []).push(fn); return api; },
    syncWith(other) { controls.addEventListener('change', () => { if (api._sync) return; other._sync = true; other.camera.position.copy(camera.position); other.controls.target.copy(controls.target); other.controls.update(); other._sync = false; }); }
  };
  if (opts.panel) buildPanel(api, opts.panel, opts);
  return api;
}

// Panel lateral: componentes (mostrar/ocultar), elemento seleccionado y acabados.
export function buildPanel(v, el, opts = {}) {
  el.classList.add('vpanel');
  el.innerHTML = '<section data-sel><h4>Elemento seleccionado</h4><p class="small muted">Haga clic en una pieza del modelo para ver su información.</p></section>' +
    '<section><h4>Acabados de melamina</h4><div class="swatches" data-sw></div><div class="seg" style="margin-top:8px;width:100%" role="group" aria-label="Aplicar acabado a"><button type="button" data-scope="sel" aria-pressed="true" style="flex:1">Pieza</button><button type="button" data-scope="furniture" aria-pressed="false" style="flex:1">Mueble</button><button type="button" data-scope="all" aria-pressed="false" style="flex:1">Todo</button></div></section>' +
    '<section><h4>Componentes</h4><div class="row" style="margin-bottom:6px"><button type="button" class="btn sm" data-all>Mostrar todo</button></div><ul class="comp-list" data-list></ul></section>' + (opts.extraPanel || '');
  let scope = 'sel';
  const sw = el.querySelector('[data-sw]');
  sw.innerHTML = Object.keys(F.FINISHES).map((id) => `<button type="button" data-fin="${id}" title="${esc(F.FINISHES[id].name)}" aria-label="${esc(F.FINISHES[id].name)}" style="background-image:url(${F.finishSwatch(id)})"></button>`).join('');
  el.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fin]');
    if (f) {
      if (scope !== 'all' && !v.state.selected) { window.MP.ui.toast('Seleccione primero una pieza del modelo o elija «Todo».', 'info'); return; }
      const n = v.setFinish(f.dataset.fin, scope);
      window.MP.ui.toast(n ? `Acabado «${F.FINISHES[f.dataset.fin].name}» aplicado a ${n} pieza(s).` : 'La pieza seleccionada no admite cambio de acabado (herraje o accesorio).', n ? 'ok' : 'info');
      drawSel(v.state.selected ? v.info(v.state.selected) : null);
    }
    const s = e.target.closest('[data-scope]');
    if (s) { scope = s.dataset.scope; el.querySelectorAll('[data-scope]').forEach((b) => b.setAttribute('aria-pressed', String(b === s))); }
    if (e.target.closest('[data-all]')) { v.showAll(); drawList(); }
    const it = e.target.closest('[data-pick]');
    if (it) { const m = v.parts().find((p) => p.uuid === it.dataset.pick); if (m) v.select(m); }
    if (e.target.closest('[data-isolate]') && v.state.selected) { v.isolate(v.state.selected); drawList(); }
    if (e.target.closest('[data-hide]') && v.state.selected) { v.setVisible(v.state.selected, false); drawList(); }
  });
  el.addEventListener('change', (e) => {
    const c = e.target.closest('[data-vis]');
    if (c) { const m = v.parts().find((p) => p.uuid === c.dataset.vis); if (m) v.setVisible(m, c.checked); }
  });
  function drawList() {
    const groups = new Map();
    v.parts().forEach((m) => { const f = F.owner(m); const k = f ? f.userData.name : 'Modelo'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
    el.querySelector('[data-list]').innerHTML = [...groups].map(([g, ms]) => `<li class="grp">${esc(g)}</li>` + ms.map((m) => `<li><input type="checkbox" data-vis="${m.uuid}" ${m.visible ? 'checked' : ''} aria-label="Mostrar ${esc(m.userData.name)}"><button type="button" data-pick="${m.uuid}" class="${v.state.selected === m ? 'sel' : ''}">${esc(m.userData.name)}</button></li>`).join('')).join('');
  }
  function drawSel(i) {
    const box = el.querySelector('[data-sel]');
    if (!i) { box.innerHTML = '<h4>Elemento seleccionado</h4><p class="small muted">Haga clic en una pieza del modelo para ver su información.</p>'; return; }
    const d = i.dims ? i.dims.map((x) => Math.round(x)).join(' × ') + ' mm' : '—';
    box.innerHTML = `<h4>Elemento seleccionado</h4><b>${esc(i.name)}</b><dl class="kv small" style="margin-top:6px"><dt>Mueble</dt><dd>${esc(i.furniture || '—')}</dd><dt>Tipo</dt><dd>${esc(i.kind)}</dd><dt>Medidas</dt><dd>${d}</dd><dt>Acabado</dt><dd>${esc(i.finishName)}</dd>${i.material ? `<dt>Detalle</dt><dd>${esc(i.material)}</dd>` : ''}${i.furnitureDims ? `<dt>Mueble</dt><dd>${i.furnitureDims.join(' × ')} mm</dd>` : ''}</dl><div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-isolate>Aislar mueble</button><button type="button" class="btn sm" data-hide>Ocultar pieza</button></div><p class="small muted" style="margin:6px 0 0">Medidas de demostración.</p>`;
  }
  v.on('select', (i) => { drawSel(i); el.querySelectorAll('[data-pick]').forEach((b) => b.classList.toggle('sel', i && b.dataset.pick === i.id)); });
  v.on('model', drawList); v.on('visibility', drawList);
  drawList();
}

/* Datos de demostración del prototipo (ficticios). Las fechas se calculan desde el día actual
   para que la demostración siempre parezca vigente. Subir DATA_VERSION si cambia la estructura. */
(function (g) {
  'use strict';
  var DATA_VERSION = 7;

  function iso(d) { return d.toISOString().slice(0, 10); }
  function day(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); }
  function at(n, h) { var d = new Date(); d.setDate(d.getDate() + n); d.setHours(h || 10, (n * 7) % 60, 0, 0); return d.toISOString(); }

  function seed(cfg) {
    var emp = (cfg && cfg.empresa && cfg.empresa.nombre) || 'Empresa';
    var users = [
      { id: 'u1', name: 'Lucía Fernández', role: 'admin', area: 'Administración', location: 'oficina', email: 'lucia@ejemplo.bo', active: true },
      { id: 'u2', name: 'Marco Antezana', role: 'gerencia', area: 'Gerencia', location: 'oficina', email: 'marco@ejemplo.bo', active: true },
      { id: 'u3', name: 'Valeria Soliz', role: 'asesor', area: 'Comercial', location: 'oficina', email: 'valeria@ejemplo.bo', active: true },
      { id: 'u4', name: 'Diego Quiroga', role: 'tecnico', area: 'Medición', location: 'oficina', email: 'diego@ejemplo.bo', active: true },
      { id: 'u5', name: 'Camila Rocha', role: 'disenador', area: 'Diseño', location: 'oficina', email: 'camila@ejemplo.bo', active: true },
      { id: 'u6', name: 'Raúl Mamani', role: 'fabrica', area: 'Fábrica', location: 'fabrica', email: 'raul@ejemplo.bo', active: true },
      { id: 'u7', name: 'Jhonny Choque', role: 'operario', area: 'Corte y canteado', location: 'fabrica', email: '', active: true },
      { id: 'u8', name: 'Wilson Flores', role: 'operario', area: 'Armado', location: 'fabrica', email: '', active: true },
      { id: 'u9', name: 'Rosa Gutiérrez', role: 'almacen', area: 'Almacén', location: 'fabrica', email: 'rosa@ejemplo.bo', active: true },
      { id: 'u10', name: 'Pablo Arce', role: 'compras', area: 'Compras', location: 'oficina', email: 'pablo@ejemplo.bo', active: true },
      { id: 'u11', name: 'Edwin Torrico', role: 'instalador', area: 'Instalación', location: 'fabrica', email: '', active: true },
      { id: 'u12', name: 'Germán Vela', role: 'instalador', area: 'Instalación', location: 'fabrica', email: '', active: true }
    ];
    var locations = [
      { id: 'oficina', name: 'Oficina comercial', type: 'Oficina', note: 'Atención al cliente, muestrario y diseño' },
      { id: 'fabrica', name: 'Fábrica · producción', type: 'Fábrica', note: 'Corte, canteado, perforado y armado' },
      { id: 'alm-mat', name: 'Almacén de materiales', type: 'Almacén', note: 'Láminas, herrajes y tapacantos (en fábrica)' },
      { id: 'alm-ret', name: 'Almacén de retazos', type: 'Almacén', note: 'Retazos aprovechables etiquetados' }
    ];

    var clients = [
      { id: 'c1', name: 'Consultora Altiplano (demo)', type: 'Empresa', contact: 'Ing. Sergio Paz', phone: '+591 70000001', email: 'sergio@demo.bo', source: 'Página web', status: 'Ganado', owner: 'u3', budget: 38000, next: { date: day(2), text: 'Revisión de versión 3 del diseño' }, isClient: true, created: day(-48), history: [{ date: day(-48), text: 'Solicitud desde la web: oficina corporativa de 3 ambientes.' }, { date: day(-44), text: 'Visita técnica realizada por Diego Quiroga.' }, { date: day(-30), text: 'Cotización COT-M-0012 enviada.' }, { date: day(-21), text: 'Contrato firmado y anticipo recibido.' }] },
      { id: 'c2', name: 'Familia Rojas (demo)', type: 'Hogar', contact: 'Andrea Rojas', phone: '+591 70000002', email: 'andrea@demo.bo', source: 'Instagram', status: 'Ganado', owner: 'u3', budget: 21000, next: { date: day(5), text: 'Confirmar fecha de instalación' }, isClient: true, created: day(-70), history: [{ date: day(-70), text: 'Consulta por Instagram: cocina lineal.' }, { date: day(-55), text: 'Contrato firmado.' }] },
      { id: 'c3', name: 'Boutique Luna (demo)', type: 'Negocio', contact: 'Paola Vera', phone: '+591 70000003', email: 'paola@demo.bo', source: 'Recomendación', status: 'Ganado', owner: 'u3', budget: 26000, next: { date: day(1), text: 'Instalación de exhibidores' }, isClient: true, created: day(-90), history: [{ date: day(-90), text: 'Referida por cliente anterior.' }] },
      { id: 'c4', name: 'Dr. Hugo Salinas (demo)', type: 'Hogar', contact: 'Hugo Salinas', phone: '+591 70000004', email: 'hugo@demo.bo', source: 'Facebook', status: 'Ganado', owner: 'u3', budget: 9800, next: null, isClient: true, created: day(-140), history: [{ date: day(-140), text: 'Ropero empotrado para dormitorio principal.' }] },
      { id: 'c5', name: 'Clínica Dental Sonrisa (demo)', type: 'Negocio', contact: 'Dra. Mónica Ríos', phone: '+591 70000005', email: 'monica@demo.bo', source: 'Página web', status: 'Ganado', owner: 'u3', budget: 17500, next: { date: day(3), text: 'Presentar diseño preliminar' }, isClient: true, created: day(-20), history: [] },
      { id: 'c6', name: 'Estudio Jurídico Prado (demo)', type: 'Oficina', contact: 'Abg. Luis Prado', phone: '+591 70000006', email: 'luis@demo.bo', source: 'Página web', status: 'Cotización enviada', owner: 'u3', budget: 15000, next: { date: day(1), text: 'Llamar para seguimiento de cotización' }, isClient: false, created: day(-12), history: [{ date: day(-12), text: 'Solicitud web: escritorios y archivadores.' }, { date: day(-6), text: 'Cotización enviada por correo.' }] },
      { id: 'c7', name: 'Carla Méndez (demo)', type: 'Hogar', contact: 'Carla Méndez', phone: '+591 70000007', email: '', source: 'TikTok', status: 'Nuevo', owner: 'u3', budget: 6000, next: { date: day(0), text: 'Primer contacto por WhatsApp' }, isClient: false, created: day(-1), history: [] },
      { id: 'c8', name: 'Cafetería Grano (demo)', type: 'Negocio', contact: 'Iván Torrez', phone: '+591 70000008', email: 'ivan@demo.bo', source: 'Recomendación', status: 'Visita programada', owner: 'u3', budget: 12000, next: { date: day(2), text: 'Visita técnica' }, isClient: false, created: day(-5), history: [{ date: day(-4), text: 'Contactado; se agenda visita.' }] },
      { id: 'c9', name: 'Inmobiliaria Cumbre (demo)', type: 'Empresa', contact: 'Silvia Paz', phone: '+591 70000009', email: 'silvia@demo.bo', source: 'Página web', status: 'Negociación', owner: 'u2', budget: 54000, next: { date: day(4), text: 'Reunión de negociación con gerencia' }, isClient: false, created: day(-25), history: [{ date: day(-18), text: 'Cotización para 6 departamentos modelo.' }] },
      { id: 'c10', name: 'Jorge Céspedes (demo)', type: 'Hogar', contact: 'Jorge Céspedes', phone: '+591 70000010', email: '', source: 'Instagram', status: 'Contactado', owner: 'u3', budget: 4500, next: { date: day(3), text: 'Enviar referencias de muebles de TV' }, isClient: false, created: day(-3), history: [] },
      { id: 'c11', name: 'Colegio San Martín (demo)', type: 'Empresa', contact: 'Lic. Teresa Gil', phone: '+591 70000011', email: 'teresa@demo.bo', source: 'Feria', status: 'En evaluación', owner: 'u2', budget: 32000, next: { date: day(6), text: 'Esperar aprobación del directorio' }, isClient: false, created: day(-15), history: [] },
      { id: 'c12', name: 'Panadería El Trigal (demo)', type: 'Negocio', contact: 'Nelson Rojas', phone: '+591 70000012', email: '', source: 'Facebook', status: 'Perdido', owner: 'u3', budget: 7000, next: null, isClient: false, created: day(-40), history: [{ date: day(-20), text: 'Eligió otro proveedor por plazo de entrega.' }], lostReason: 'Plazo de entrega' }
    ];

    // Ambientes y muebles del proyecto de demostración (oficina corporativa).
    var rooms1 = [
      { id: 'r1', name: 'Recepción', w: 4200, h: 2700, d: 3500, furniture: [
        { id: 'f1', name: 'Mostrador de recepción', model: 'recepcion', w: 2400, h: 1100, d: 700, material: 'Melamina blanca 18 mm + nogal', status: 'En diseño', price: 7800 },
        { id: 'f2', name: 'Estantería decorativa', model: 'estanteria', w: 1200, h: 2000, d: 350, material: 'Melamina nogal 18 mm', status: 'En diseño', price: 3200 }] },
      { id: 'r2', name: 'Gerencia', w: 4000, h: 2700, d: 3800, furniture: [
        { id: 'f3', name: 'Escritorio ejecutivo', model: 'escritorio', w: 1800, h: 750, d: 800, material: 'Melamina nogal 18 mm + grafito', status: 'En diseño', price: 5400 },
        { id: 'f4', name: 'Archivador', model: 'archivador', w: 500, h: 1100, d: 600, material: 'Melamina grafito 18 mm', status: 'En diseño', price: 2100 },
        { id: 'f5', name: 'Biblioteca', model: 'estanteria', w: 1200, h: 2000, d: 350, material: 'Melamina nogal 18 mm', status: 'En diseño', price: 3400 }] },
      { id: 'r3', name: 'Sala de reuniones', w: 5000, h: 2700, d: 4000, furniture: [
        { id: 'f6', name: 'Mesa de reuniones', model: 'mesa', w: 2400, h: 750, d: 1100, material: 'Melamina nogal 36 mm', status: 'En diseño', price: 6200 },
        { id: 'f7', name: 'Mueble auxiliar', model: 'auxiliar', w: 1600, h: 800, d: 450, material: 'Melamina grafito + frentes nogal', status: 'En diseño', price: 3900 }] }
    ];

    var projects = [
      { id: 'p1', code: 'P-2026-031', name: 'Oficina corporativa', clientId: 'c1', type: 'Oficina', stage: 5, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-44), due: day(52), address: 'Av. Ejemplo 450, piso 3 (ficticia)', budget: 38000, rooms: rooms1, image: 'assets/images/despues-oficina.webp', clientVisibleImages: ['assets/images/recepcion.webp', 'assets/images/gerencia.webp'],
        tasks: [{ id: 't1', text: 'Levantamiento de medidas de los 3 ambientes', owner: 'u4', due: day(-40), done: true, sub: [{ text: 'Recepción', done: true }, { text: 'Gerencia', done: true }, { text: 'Sala de reuniones', done: true }] },
          { id: 't2', text: 'Diseño en SketchUp versión 3', owner: 'u5', due: day(-1), done: true, sub: [] },
          { id: 't3', text: 'Revisión de la versión 3 con el cliente', owner: 'u3', due: day(2), done: false, sub: [] },
          { id: 't4', text: 'Despiece de muebles aprobados', owner: 'u5', due: day(8), done: false, sub: [] }] },
      { id: 'p2', code: 'P-2026-027', name: 'Cocina lineal y alacena', clientId: 'c2', type: 'Hogar', stage: 14, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-55), due: day(9), address: 'Calle Ficticia 123, zona norte', budget: 21000, rooms: [{ id: 'r21', name: 'Cocina', w: 3600, h: 2600, d: 2800, furniture: [{ id: 'f21', name: 'Cocina lineal 3,6 m', model: 'cocina', w: 3600, h: 2300, d: 600, material: 'Melamina blanca + frentes nogal', status: 'En fabricación', price: 16800 }, { id: 'f22', name: 'Alacena alta', model: 'estanteria', w: 900, h: 2100, d: 400, material: 'Melamina blanca 18 mm', status: 'En fabricación', price: 4200 }] }], image: 'assets/images/cocina.webp', clientVisibleImages: ['assets/images/cocina.webp'], tasks: [] },
      { id: 'p3', code: 'P-2026-024', name: 'Exhibidores de tienda', clientId: 'c3', type: 'Negocio', stage: 19, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-80), due: day(1), address: 'Galería Ejemplo, local 12', budget: 26000, rooms: [{ id: 'r31', name: 'Tienda', w: 6000, h: 2800, d: 5000, furniture: [{ id: 'f31', name: 'Mostrador comercial', model: 'recepcion', w: 1800, h: 1100, d: 700, material: 'Melamina arena + nogal', status: 'Terminado', price: 8200 }, { id: 'f32', name: 'Exhibidor de pared', model: 'estanteria', w: 1800, h: 2400, d: 350, material: 'Melamina nogal + grafito', status: 'Terminado', price: 9400 }] }], image: 'assets/images/tienda.webp', clientVisibleImages: ['assets/images/tienda.webp'], tasks: [] },
      { id: 'p4', code: 'P-2026-012', name: 'Ropero empotrado', clientId: 'c4', type: 'Hogar', stage: 21, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-140), due: day(-95), address: 'Calle Ficticia 77, zona sur', budget: 9800, rooms: [{ id: 'r41', name: 'Dormitorio principal', w: 4200, h: 2600, d: 3600, furniture: [{ id: 'f41', name: 'Ropero de 4 puertas', model: 'ropero', w: 3000, h: 2400, d: 600, material: 'Melamina blanca + frentes roble', status: 'Entregado', price: 9800 }] }], image: 'assets/images/dormitorio.webp', clientVisibleImages: ['assets/images/despues-dormitorio.webp'], tasks: [], deliveredAt: day(-96) },
      { id: 'p5', code: 'P-2026-033', name: 'Consultorio odontológico', clientId: 'c5', type: 'Negocio', stage: 4, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-15), due: day(45), address: 'Av. Demostración 900', budget: 17500, rooms: [{ id: 'r51', name: 'Consultorio', w: 3800, h: 2600, d: 3200, furniture: [{ id: 'f51', name: 'Mueble de instrumental', model: 'auxiliar', w: 1600, h: 800, d: 450, material: 'Melamina blanca', status: 'En diseño', price: 6100 }] }], image: 'assets/images/gerencia.webp', clientVisibleImages: [], tasks: [] },
      { id: 'p6', code: 'P-2026-029', name: 'Mueble de TV y repisas', clientId: 'c2', type: 'Hogar', stage: 13, owner: 'u3', designer: 'u5', technician: 'u4', start: day(-35), due: day(-2), address: 'Calle Ficticia 123, zona norte', budget: 5200, rooms: [{ id: 'r61', name: 'Sala', w: 5000, h: 2600, d: 4200, furniture: [{ id: 'f61', name: 'Mueble de TV', model: 'rack', w: 2200, h: 1800, d: 420, material: 'Melamina nogal + blanco', status: 'En fabricación', price: 5200 }] }], image: 'assets/images/sala-tv.webp', clientVisibleImages: ['assets/images/sala-tv.webp'], tasks: [] }
    ];

    // Visitas previas (cerradas) para reportes de ventas por mes.
    var history = [
      { month: -5, type: 'Hogar', furniture: 'Cocinas', amount: 18500 }, { month: -5, type: 'Oficina', furniture: 'Escritorios', amount: 12400 },
      { month: -4, type: 'Negocio', furniture: 'Exhibidores', amount: 22100 }, { month: -4, type: 'Hogar', furniture: 'Roperos', amount: 9800 },
      { month: -3, type: 'Hogar', furniture: 'Cocinas', amount: 21000 }, { month: -3, type: 'Empresa', furniture: 'Escritorios', amount: 30500 },
      { month: -2, type: 'Negocio', furniture: 'Exhibidores', amount: 26000 }, { month: -2, type: 'Hogar', furniture: 'Muebles de TV', amount: 5200 },
      { month: -1, type: 'Oficina', furniture: 'Escritorios', amount: 38000 }, { month: -1, type: 'Hogar', furniture: 'Roperos', amount: 11200 },
      { month: 0, type: 'Negocio', furniture: 'Muebles de consultorio', amount: 17500 }
    ];

    var versions = [
      { id: 'v1', projectId: 'p1', n: 1, date: day(-38), designer: 'u5', changes: 'Propuesta inicial: escritorio de 1,60 m, biblioteca con 3 repisas y mesa de 2,20 m.', params: { deskWidth: 1600, main: 'roble', accent: 'blanco', shelves: 3, tableWidth: 2200, sideboard: false }, status: 'Reemplazada', approvedBy: null, approvedAt: null, locked: true },
      { id: 'v2', projectId: 'p1', n: 2, date: day(-24), designer: 'u5', changes: 'Cambio a melamina nogal con grafito, se agrega mueble auxiliar en sala de reuniones.', params: { deskWidth: 1600, main: 'nogal', accent: 'grafito', shelves: 3, tableWidth: 2400, sideboard: true }, status: 'Cambios solicitados', approvedBy: null, approvedAt: null, locked: true },
      { id: 'v3', projectId: 'p1', n: 3, date: day(-1), designer: 'u5', changes: 'Escritorio ampliado a 1,80 m, biblioteca con 4 repisas y mostrador en blanco con franja nogal.', params: { deskWidth: 1800, main: 'nogal', accent: 'grafito', shelves: 4, tableWidth: 2400, sideboard: true }, status: 'En revisión', approvedBy: null, approvedAt: null, locked: false }
    ];
    var cam = function (p, t) { return { pos: p, target: t }; };
    var observations = [
      { id: 'o1', projectId: 'p1', versionId: 'v2', n: 1, point: [0.25, 0.77, -1.2], component: 'Tablero superior', furniture: 'Escritorio ejecutivo', camera: cam([0.9, 1.7, 0.6], [0.3, 0.7, -1.4]), text: 'El escritorio se ve corto para dos monitores. ¿Podemos llevarlo a 1,80 m?', author: 'Sergio Paz (cliente)', role: 'cliente', status: 'Corregida', assignee: 'u5', date: at(-22, 10), replies: [{ author: 'Camila Rocha', text: 'Lo ampliamos a 1,80 m en la versión 3.', date: at(-2, 16) }] },
      { id: 'o2', projectId: 'p1', versionId: 'v2', n: 2, point: [0.3, 1.25, -2.95], component: 'Repisa 2 izquierda', furniture: 'Estantería / biblioteca', camera: cam([0.4, 1.5, -0.6], [0.3, 1.1, -3.0]), text: 'Necesitamos una repisa más para archivos.', author: 'Sergio Paz (cliente)', role: 'cliente', status: 'Resuelta', assignee: 'u5', date: at(-22, 11), replies: [{ author: 'Camila Rocha', text: 'Agregada: ahora son 4 repisas.', date: at(-2, 16) }] },
      { id: 'o3', projectId: 'p1', versionId: 'v3', n: 1, point: [-2.7, 0.55, 1.96], component: 'Franja decorativa', furniture: 'Mostrador de recepción', camera: cam([-1.6, 1.3, 3.8], [-2.7, 0.6, 1.6]), text: '¿La franja puede ir en el color de la marca en lugar de nogal?', author: 'Sergio Paz (cliente)', role: 'cliente', status: 'Pendiente', assignee: 'u5', date: at(-1, 9), replies: [] },
      { id: 'o4', projectId: 'p1', versionId: 'v3', n: 2, point: [3.0, 0.77, 1.3], component: 'Cubierta', furniture: 'Mesa de reuniones', camera: cam([1.4, 1.9, 2.8], [3.0, 0.7, 1.2]), text: 'Confirmar la ubicación de la caja de conexiones antes de cortar.', author: 'Raúl Mamani', role: 'fabrica', status: 'En revisión', assignee: 'u5', date: at(0, 8), replies: [] }
    ];

    var materials = [
      { id: 'm1', code: 'MEL-NOG-18', name: 'Melamina nogal 18 mm', category: 'Melamina', finish: 'nogal', T: 18, L: 2440, W: 1830, unit: 'lámina', cost: 520, supplierId: 's1', min: 15, stock: { 'alm-mat': 22, fabrica: 4, oficina: 0 }, reserved: 8, sheet: 'Melamina de 18 mm, dos caras, textura madera nogal.' },
      { id: 'm2', code: 'MEL-BLA-18', name: 'Melamina blanca 18 mm', category: 'Melamina', finish: 'blanco', T: 18, L: 2440, W: 1830, unit: 'lámina', cost: 430, supplierId: 's1', min: 20, stock: { 'alm-mat': 31, fabrica: 6, oficina: 0 }, reserved: 12, sheet: 'Melamina blanca de alto brillo mate.' },
      { id: 'm3', code: 'MEL-ROB-15', name: 'Melamina roble 15 mm', category: 'Melamina', finish: 'roble', T: 15, L: 2440, W: 1830, unit: 'lámina', cost: 470, supplierId: 's2', min: 8, stock: { 'alm-mat': 5, fabrica: 1, oficina: 0 }, reserved: 2, sheet: 'Melamina roble claro para frentes.' },
      { id: 'm4', code: 'MEL-GRA-18', name: 'Melamina grafito 18 mm', category: 'Melamina', finish: 'grafito', T: 18, L: 2440, W: 1830, unit: 'lámina', cost: 540, supplierId: 's1', min: 10, stock: { 'alm-mat': 14, fabrica: 2, oficina: 0 }, reserved: 6, sheet: 'Melamina gris grafito texturada.' },
      { id: 'm5', code: 'MDF-06', name: 'MDF 6 mm (fondos)', category: 'MDF', finish: 'arena', T: 6, L: 2440, W: 1830, unit: 'lámina', cost: 180, supplierId: 's2', min: 10, stock: { 'alm-mat': 18, fabrica: 3, oficina: 0 }, reserved: 4, sheet: 'MDF crudo para fondos y cajones.' },
      { id: 'm6', code: 'TAP-NOG-22', name: 'Tapacanto nogal 22 × 0,45 mm', category: 'Tapacanto', finish: 'nogal', T: 0.45, unit: 'rollo 200 m', cost: 160, supplierId: 's1', min: 4, stock: { 'alm-mat': 6, fabrica: 2, oficina: 0 }, reserved: 1, sheet: 'PVC 0,45 mm a juego con melamina nogal.' },
      { id: 'm7', code: 'TAP-BLA-22', name: 'Tapacanto blanco 22 × 2 mm', category: 'Tapacanto', finish: 'blanco', T: 2, unit: 'rollo 100 m', cost: 210, supplierId: 's1', min: 4, stock: { 'alm-mat': 2, fabrica: 1, oficina: 0 }, reserved: 1, sheet: 'PVC 2 mm para cantos visibles.' },
      { id: 'm8', code: 'BIS-CS-35', name: 'Bisagra cierre suave 35 mm', category: 'Herraje', finish: 'metal', unit: 'par', cost: 28, supplierId: 's3', min: 60, stock: { 'alm-mat': 140, fabrica: 20, oficina: 6 }, reserved: 24, sheet: 'Bisagra cazoleta 35 mm, 110°, cierre suave.' },
      { id: 'm9', code: 'COR-TEL-45', name: 'Corredera telescópica 450 mm', category: 'Herraje', finish: 'metal', unit: 'par', cost: 45, supplierId: 's3', min: 40, stock: { 'alm-mat': 34, fabrica: 6, oficina: 0 }, reserved: 12, sheet: 'Extensión total, 35 kg.' },
      { id: 'm10', code: 'TIR-ALU-160', name: 'Tirador aluminio 160 mm', category: 'Herraje', finish: 'metal', unit: 'unidad', cost: 22, supplierId: 's3', min: 50, stock: { 'alm-mat': 95, fabrica: 10, oficina: 12 }, reserved: 18, sheet: 'Tirador barra, acabado aluminio cepillado.' },
      { id: 'm11', code: 'TOR-4X40', name: 'Tornillo 4 × 40 mm', category: 'Tornillería', finish: 'metal', unit: 'caja 500', cost: 65, supplierId: 's3', min: 6, stock: { 'alm-mat': 9, fabrica: 3, oficina: 0 }, reserved: 0, sheet: 'Tornillo aglomerado cabeza plana.' },
      { id: 'm12', code: 'ACC-PAS-70', name: 'Pasacables 70 mm', category: 'Accesorio', finish: 'negro', unit: 'unidad', cost: 18, supplierId: 's3', min: 20, stock: { 'alm-mat': 12, fabrica: 0, oficina: 4 }, reserved: 3, sheet: 'Pasacables plástico negro.' },
      { id: 'm13', code: 'ACC-LED-1M', name: 'Perfil LED cálido 1 m', category: 'Accesorio', finish: 'led', unit: 'metro', cost: 95, supplierId: 's3', min: 10, stock: { 'alm-mat': 7, fabrica: 0, oficina: 2 }, reserved: 3, sheet: 'Perfil de aluminio con difusor y tira LED 3000 K.' }
    ];
    var suppliers = [
      { id: 's1', name: 'Distribuidora de Tableros (demo)', contact: 'Carlos Pérez', phone: '+591 70000101', email: 'ventas@tableros-demo.bo', category: 'Melamina y tapacantos', leadDays: 3 },
      { id: 's2', name: 'Maderas del Valle (demo)', contact: 'Sandra Luna', phone: '+591 70000102', email: 'sandra@valle-demo.bo', category: 'MDF y melamina', leadDays: 5 },
      { id: 's3', name: 'Herrajes Andinos (demo)', contact: 'Iván Cruz', phone: '+591 70000103', email: 'pedidos@herrajes-demo.bo', category: 'Herrajes y accesorios', leadDays: 2 }
    ];
    var priceHistory = [
      { materialId: 'm1', date: day(-150), cost: 495 }, { materialId: 'm1', date: day(-90), cost: 505 }, { materialId: 'm1', date: day(-20), cost: 520 },
      { materialId: 'm2', date: day(-150), cost: 410 }, { materialId: 'm2', date: day(-60), cost: 430 }
    ];
    var purchases = [
      { id: 'oc1', code: 'OC-0041', supplierId: 's1', status: 'Pendiente de recepción', date: day(-3), expected: day(1), projectId: 'p1', items: [{ materialId: 'm1', qty: 10, cost: 520 }, { materialId: 'm7', qty: 4, cost: 210 }] },
      { id: 'oc2', code: 'OC-0040', supplierId: 's3', status: 'Recibida', date: day(-12), expected: day(-9), projectId: 'p2', received: day(-9), items: [{ materialId: 'm8', qty: 40, cost: 28 }, { materialId: 'm9', qty: 20, cost: 45 }] },
      { id: 'oc3', code: 'SC-0015', supplierId: 's2', status: 'Solicitud', date: day(0), expected: null, projectId: null, items: [{ materialId: 'm3', qty: 8, cost: 470 }] }
    ];
    var movements = [
      { id: 'mv1', date: at(-9, 15), type: 'Entrada', materialId: 'm8', qty: 40, from: '', to: 'alm-mat', projectId: 'p2', user: 'u9', note: 'Recepción OC-0040' },
      { id: 'mv2', date: at(-8, 9), type: 'Salida', materialId: 'm2', qty: 9, from: 'alm-mat', to: '', projectId: 'p2', user: 'u9', note: 'Consumo cocina lineal' },
      { id: 'mv3', date: at(-8, 9), type: 'Salida', materialId: 'm1', qty: 4, from: 'alm-mat', to: '', projectId: 'p2', user: 'u9', note: 'Frentes cocina' },
      { id: 'mv4', date: at(-5, 11), type: 'Transferencia', materialId: 'm10', qty: 12, from: 'alm-mat', to: 'oficina', projectId: '', user: 'u9', note: 'Muestrario de tiradores' },
      { id: 'mv5', date: at(-2, 14), type: 'Reserva', materialId: 'm1', qty: 8, from: 'alm-mat', to: '', projectId: 'p1', user: 'u6', note: 'Reserva para oficina corporativa' },
      { id: 'mv6', date: at(-1, 16), type: 'Salida', materialId: 'm1', qty: 3, from: 'alm-mat', to: '', projectId: 'p6', user: 'u9', note: 'Mueble de TV' }
    ];

    var pc = 0;
    function pz(projectId, room, furn, name, L, W, T, qty, mat, grain, edges, rotate, status) { pc++; return { id: 'pz' + pc, code: 'PZ-' + String(pc).padStart(4, '0'), projectId: projectId, room: room, furniture: furn, name: name, L: L, W: W, T: T, qty: qty, materialId: mat, grain: grain, edges: edges, rotate: rotate, status: status || 'Pendiente' }; }
    var pieces = [
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Lateral bajo', 720, 560, 18, 7, 'm2', false, 'L1', true, 'Cortada'),
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Base módulo bajo', 564, 560, 18, 6, 'm2', false, 'L1', true, 'Cortada'),
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Frente bajo', 716, 596, 18, 6, 'm1', true, 'L1 L2 A1 A2', false, 'Canteada'),
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Frente alto', 696, 596, 18, 6, 'm1', true, 'L1 L2 A1 A2', false, 'Canteada'),
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Lateral alto', 700, 320, 18, 7, 'm2', false, 'L1', true, 'Cortada'),
      pz('p2', 'Cocina', 'Cocina lineal 3,6 m', 'Repisa alta', 564, 300, 18, 6, 'm2', false, 'L1', true, 'Cortada'),
      pz('p2', 'Cocina', 'Alacena alta', 'Lateral alacena', 2100, 400, 18, 2, 'm2', false, 'L1', true, 'Pendiente'),
      pz('p2', 'Cocina', 'Alacena alta', 'Repisa alacena', 864, 380, 18, 5, 'm2', false, 'L1', true, 'Pendiente'),
      pz('p1', 'Gerencia', 'Escritorio ejecutivo', 'Tablero superior', 1800, 800, 18, 2, 'm1', true, 'L1 L2 A1 A2', false, 'Pendiente'),
      pz('p1', 'Gerencia', 'Escritorio ejecutivo', 'Lateral izquierdo', 714, 760, 18, 2, 'm1', true, 'L1 A1', false, 'Pendiente'),
      pz('p1', 'Gerencia', 'Escritorio ejecutivo', 'Faldón frontal', 1314, 380, 18, 1, 'm4', false, 'L1', true, 'Pendiente'),
      pz('p1', 'Gerencia', 'Escritorio ejecutivo', 'Cuerpo cajonera (lateral)', 694, 720, 18, 2, 'm4', false, 'L1', true, 'Pendiente'),
      pz('p1', 'Gerencia', 'Escritorio ejecutivo', 'Frente de cajón', 442, 222, 18, 3, 'm1', true, 'L1 L2 A1 A2', false, 'Pendiente'),
      pz('p1', 'Gerencia', 'Biblioteca', 'Lateral', 2000, 350, 18, 2, 'm1', true, 'L1', false, 'Pendiente'),
      pz('p1', 'Gerencia', 'Biblioteca', 'Repisa', 573, 330, 18, 8, 'm1', true, 'L1', false, 'Pendiente'),
      pz('p6', 'Sala', 'Mueble de TV', 'Panel de fondo', 2200, 1400, 18, 1, 'm1', true, 'L1 L2 A1 A2', false, 'Cortada'),
      pz('p6', 'Sala', 'Mueble de TV', 'Frente', 727, 400, 18, 3, 'm2', false, 'L1 L2 A1 A2', true, 'Pendiente')
    ];
    var offcuts = [
      { id: 'rt1', code: 'RT-0101', materialId: 'm1', color: 'Nogal', T: 18, L: 1200, W: 450, date: day(-30), location: 'alm-ret', status: 'disponible', projectId: 'p3', grain: true },
      { id: 'rt2', code: 'RT-0102', materialId: 'm2', color: 'Blanco', T: 18, L: 900, W: 600, date: day(-21), location: 'alm-ret', status: 'disponible', projectId: 'p2', grain: false },
      { id: 'rt3', code: 'RT-0103', materialId: 'm2', color: 'Blanco', T: 18, L: 1830, W: 320, date: day(-9), location: 'alm-ret', status: 'disponible', projectId: 'p2', grain: false },
      { id: 'rt4', code: 'RT-0104', materialId: 'm4', color: 'Grafito', T: 18, L: 760, W: 380, date: day(-45), location: 'alm-ret', status: 'reservado', projectId: 'p4', grain: false },
      { id: 'rt5', code: 'RT-0105', materialId: 'm1', color: 'Nogal', T: 18, L: 600, W: 300, date: day(-60), location: 'alm-ret', status: 'usado', projectId: 'p4', grain: true },
      { id: 'rt6', code: 'RT-0106', materialId: 'm3', color: 'Roble', T: 15, L: 1500, W: 700, date: day(-100), location: 'alm-ret', status: 'disponible', projectId: 'p4', grain: true }
    ];
    var FSTAGES = ['Pendiente', 'Preparación', 'Corte', 'Canteado', 'Perforado', 'Armado', 'Acabados', 'Control de calidad', 'Terminado'];
    var orders = [
      { id: 'of1', code: 'OF-0118', projectId: 'p2', furniture: ['Cocina lineal 3,6 m'], stage: 'Armado', priority: 'Alta', operators: ['u8'], start: day(-12), due: day(4), versionApproved: true, instructions: 'Verificar escuadra de módulos bajos antes de fijar zócalo.', materials: [{ materialId: 'm2', qty: 9 }, { materialId: 'm1', qty: 4 }, { materialId: 'm8', qty: 12 }], incidents: [{ date: at(-3, 11), text: 'Faltaron 2 bisagras; se repusieron desde almacén.', status: 'Resuelta' }] },
      { id: 'of2', code: 'OF-0119', projectId: 'p2', furniture: ['Alacena alta'], stage: 'Corte', priority: 'Media', operators: ['u7'], start: day(-4), due: day(6), versionApproved: true, instructions: 'Usar retazo RT-0103 para repisas si es compatible.', materials: [{ materialId: 'm2', qty: 2 }], incidents: [] },
      { id: 'of3', code: 'OF-0115', projectId: 'p3', furniture: ['Mostrador comercial', 'Exhibidor de pared'], stage: 'Terminado', priority: 'Alta', operators: ['u7', 'u8'], start: day(-30), due: day(-6), versionApproved: true, instructions: 'Empaque con esquineros para transporte.', materials: [{ materialId: 'm1', qty: 7 }], incidents: [], finishedAt: day(-6) },
      { id: 'of4', code: 'OF-0120', projectId: 'p6', furniture: ['Mueble de TV'], stage: 'Canteado', priority: 'Alta', operators: ['u7'], start: day(-10), due: day(-2), versionApproved: true, instructions: 'Canto 2 mm en frentes visibles.', materials: [{ materialId: 'm1', qty: 3 }, { materialId: 'm2', qty: 1 }], incidents: [{ date: at(-1, 15), text: 'Retraso por falta de tapacanto blanco 2 mm.', status: 'Abierta' }] }
    ];
    var messages = [
      { id: 'ms1', projectId: 'p1', channel: 'interno', area: 'Diseño', author: 'u5', text: 'Subí la versión 3 con el escritorio de 1,80 m. @Valeria ¿puedes coordinar la revisión con el cliente?', date: at(-1, 17), mentions: ['u3'] },
      { id: 'ms2', projectId: 'p1', channel: 'interno', area: 'Oficina', author: 'u3', text: 'Listo, reunión de revisión agendada para pasado mañana.', date: at(-1, 18), mentions: [] },
      { id: 'ms3', projectId: 'p1', channel: 'cliente', area: 'Oficina', author: 'u3', text: 'Estimado Sergio: ya puede revisar la versión 3 del diseño en su portal.', date: at(-1, 18), mentions: [] },
      { id: 'ms4', projectId: 'p1', channel: 'sistema', area: 'Sistema', author: null, text: 'Nueva versión de diseño publicada: versión 3.', date: at(-1, 17), mentions: [] },
      { id: 'ms5', projectId: 'p2', channel: 'interno', area: 'Fábrica', author: 'u6', text: 'Módulos bajos en armado. @Rosa necesitamos 2 pares de bisagras más.', date: at(-3, 10), mentions: ['u9'] },
      { id: 'ms6', projectId: 'p2', channel: 'interno', area: 'Almacén', author: 'u9', text: 'Entregadas en fábrica. Registré la salida.', date: at(-3, 11), mentions: [] },
      { id: 'ms7', projectId: 'p2', channel: 'cliente', area: 'Oficina', author: 'u3', text: 'Su cocina está en etapa de armado. Le confirmaremos la fecha de instalación esta semana.', date: at(-2, 9), mentions: [] },
      { id: 'ms8', projectId: 'p6', channel: 'interno', area: 'Fábrica', author: 'u6', text: 'El mueble de TV está retrasado por tapacanto blanco 2 mm. @Pablo ¿fecha de llegada?', date: at(-1, 15), mentions: ['u10'] }
    ];
    var quotes = [
      { id: 'q1', code: 'COT-M-0012', projectId: 'p1', version: 2, date: day(-30), validDays: 15, status: 'Aceptada', discountPct: 5, install: 1800, transport: 600, conditions: 'Anticipo del 50 %, saldo contra entrega. Plazo de fabricación: 25 días hábiles desde la aprobación del diseño.',
        items: rooms1.reduce(function (a, r) { return a.concat(r.furniture.map(function (f) { return { room: r.name, desc: f.name, material: f.material, qty: 1, price: f.price }; })); }, []) },
      { id: 'q2', code: 'COT-M-0010', projectId: 'p2', version: 1, date: day(-60), validDays: 15, status: 'Aceptada', discountPct: 0, install: 900, transport: 300, conditions: 'Anticipo del 60 %, saldo contra entrega.', items: [{ room: 'Cocina', desc: 'Cocina lineal 3,6 m', material: 'Melamina blanca + frentes nogal', qty: 1, price: 16800 }, { room: 'Cocina', desc: 'Alacena alta', material: 'Melamina blanca 18 mm', qty: 1, price: 4200 }] },
      { id: 'q3', code: 'COT-M-0014', projectId: null, clientId: 'c6', version: 1, date: day(-6), validDays: 15, status: 'Enviada', discountPct: 0, install: 700, transport: 300, conditions: 'Anticipo del 50 %.', items: [{ room: 'Oficina', desc: 'Escritorio en L', material: 'Melamina grafito', qty: 3, price: 3100 }, { room: 'Oficina', desc: 'Archivador 3 cajones', material: 'Melamina grafito', qty: 3, price: 1800 }] }
    ];
    var contracts = [
      { id: 'k1', code: 'CTR-031', projectId: 'p1', total: 38000, signedAt: day(-21), status: 'Vigente', template: 'Contrato estándar de fabricación e instalación' },
      { id: 'k2', code: 'CTR-027', projectId: 'p2', total: 21000, signedAt: day(-55), status: 'Vigente', template: 'Contrato estándar de fabricación e instalación' },
      { id: 'k3', code: 'CTR-024', projectId: 'p3', total: 26000, signedAt: day(-80), status: 'Vigente', template: 'Contrato comercial' },
      { id: 'k4', code: 'CTR-012', projectId: 'p4', total: 9800, signedAt: day(-138), status: 'Cerrado', template: 'Contrato estándar de fabricación e instalación' },
      { id: 'k5', code: 'CTR-033', projectId: 'p5', total: 17500, signedAt: day(-10), status: 'Vigente', template: 'Contrato comercial' },
      { id: 'k6', code: 'CTR-029', projectId: 'p6', total: 5200, signedAt: day(-35), status: 'Vigente', template: 'Contrato estándar de fabricación e instalación' }
    ];
    var payments = [
      { id: 'pg1', contractId: 'k1', projectId: 'p1', concept: 'Anticipo 50 %', amount: 19000, due: day(-21), paidAt: day(-21), method: 'Transferencia', receipt: 'REC-1201' },
      { id: 'pg2', contractId: 'k1', projectId: 'p1', concept: 'Saldo contra entrega', amount: 19000, due: day(52), paidAt: null, method: '', receipt: '' },
      { id: 'pg3', contractId: 'k2', projectId: 'p2', concept: 'Anticipo 60 %', amount: 12600, due: day(-55), paidAt: day(-55), method: 'QR', receipt: 'REC-1180' },
      { id: 'pg4', contractId: 'k2', projectId: 'p2', concept: 'Saldo contra entrega', amount: 8400, due: day(9), paidAt: null, method: '', receipt: '' },
      { id: 'pg5', contractId: 'k3', projectId: 'p3', concept: 'Anticipo 50 %', amount: 13000, due: day(-80), paidAt: day(-80), method: 'Transferencia', receipt: 'REC-1150' },
      { id: 'pg6', contractId: 'k3', projectId: 'p3', concept: 'Segundo pago 30 %', amount: 7800, due: day(-10), paidAt: null, method: '', receipt: '' },
      { id: 'pg7', contractId: 'k3', projectId: 'p3', concept: 'Saldo 20 %', amount: 5200, due: day(1), paidAt: null, method: '', receipt: '' },
      { id: 'pg8', contractId: 'k4', projectId: 'p4', concept: 'Pago total', amount: 9800, due: day(-96), paidAt: day(-96), method: 'Efectivo', receipt: 'REC-1102' },
      { id: 'pg9', contractId: 'k5', projectId: 'p5', concept: 'Anticipo 50 %', amount: 8750, due: day(-10), paidAt: day(-10), method: 'QR', receipt: 'REC-1210' },
      { id: 'pg10', contractId: 'k6', projectId: 'p6', concept: 'Anticipo 50 %', amount: 2600, due: day(-35), paidAt: day(-34), method: 'QR', receipt: 'REC-1190' },
      { id: 'pg11', contractId: 'k6', projectId: 'p6', concept: 'Saldo', amount: 2600, due: day(5), paidAt: null, method: '', receipt: '' }
    ];
    var installations = [
      { id: 'in1', projectId: 'p3', date: day(1), time: '08:30', team: ['u11', 'u12'], address: 'Galería Ejemplo, local 12', contact: 'Paola Vera · +591 70000003', items: ['Mostrador comercial', 'Exhibidor de pared'], tools: ['Taladro percutor', 'Nivel láser', 'Escalera', 'Tarugos 8 mm', 'Silicona transparente'], checklist: [{ t: 'Muebles completos según orden', done: true }, { t: 'Nivelación', done: false }, { t: 'Fijación a muro', done: false }, { t: 'Limpieza final', done: false }, { t: 'Revisión con el cliente', done: false }], timeLog: [], photos: [], incidents: [], pending: [], signature: null, signedBy: '', status: 'Programada' },
      { id: 'in2', projectId: 'p4', date: day(-96), time: '09:00', team: ['u11'], address: 'Calle Ficticia 77, zona sur', contact: 'Hugo Salinas', items: ['Ropero de 4 puertas'], tools: ['Taladro', 'Nivel'], checklist: [{ t: 'Muebles completos según orden', done: true }, { t: 'Nivelación', done: true }, { t: 'Fijación a muro', done: true }, { t: 'Limpieza final', done: true }, { t: 'Revisión con el cliente', done: true }], timeLog: [{ at: at(-96, 9), text: 'Llegada' }, { at: at(-96, 14), text: 'Fin de instalación' }], photos: ['assets/images/despues-dormitorio.webp'], incidents: [], pending: [], signature: null, signedBy: 'Hugo Salinas', status: 'Entregada', deliveredAt: day(-96) },
      { id: 'in3', projectId: 'p2', date: day(10), time: '09:00', team: ['u12'], address: 'Calle Ficticia 123, zona norte', contact: 'Andrea Rojas · +591 70000002', items: ['Cocina lineal 3,6 m', 'Alacena alta'], tools: ['Taladro', 'Nivel láser', 'Sierra caladora', 'Silicona'], checklist: [{ t: 'Muebles completos según orden', done: false }, { t: 'Nivelación', done: false }, { t: 'Fijación a muro', done: false }, { t: 'Instalación de mesón', done: false }, { t: 'Limpieza final', done: false }], timeLog: [], photos: [], incidents: [], pending: [], signature: null, signedBy: '', status: 'Programada' }
    ];
    var warranties = [
      { id: 'w1', projectId: 'p4', deliveredAt: day(-96), months: 12, claims: [{ id: 'cl1', date: day(-20), desc: 'Una puerta roza al cerrar.', owner: 'u11', status: 'Resuelta', visit: day(-15), history: [{ date: day(-20), text: 'Reclamo registrado desde el portal.' }, { date: day(-15), text: 'Visita: se regularon bisagras.' }] }] }
    ];
    var surveys = [
      { id: 'sv1', projectId: 'p4', date: day(-90), score: 5, comment: 'Muy buen acabado y puntualidad.' },
      { id: 'sv2', projectId: null, date: day(-120), score: 4, comment: 'Buen trabajo, la entrega tardó dos días más.' },
      { id: 'sv3', projectId: null, date: day(-60), score: 5, comment: 'Excelente atención.' }
    ];
    var costs = {
      p1: { budget: { Materiales: 13500, 'Mano de obra': 7200, Diseño: 1500, Transporte: 600, Instalación: 1800, Adicionales: 500 }, actual: { Materiales: 4200, 'Mano de obra': 1100, Diseño: 1650, Transporte: 0, Instalación: 0, Adicionales: 0 } },
      p2: { budget: { Materiales: 7600, 'Mano de obra': 4200, Diseño: 600, Transporte: 300, Instalación: 900, Adicionales: 300 }, actual: { Materiales: 7950, 'Mano de obra': 3600, Diseño: 600, Transporte: 0, Instalación: 0, Adicionales: 150 } },
      p3: { budget: { Materiales: 9200, 'Mano de obra': 5100, Diseño: 900, Transporte: 500, Instalación: 1200, Adicionales: 400 }, actual: { Materiales: 9050, 'Mano de obra': 5600, Diseño: 900, Transporte: 450, Instalación: 0, Adicionales: 300 } },
      p4: { budget: { Materiales: 3600, 'Mano de obra': 2100, Diseño: 300, Transporte: 150, Instalación: 450, Adicionales: 100 }, actual: { Materiales: 3500, 'Mano de obra': 2300, Diseño: 300, Transporte: 150, Instalación: 500, Adicionales: 180 } },
      p6: { budget: { Materiales: 1900, 'Mano de obra': 1100, Diseño: 200, Transporte: 100, Instalación: 250, Adicionales: 50 }, actual: { Materiales: 2050, 'Mano de obra': 700, Diseño: 200, Transporte: 0, Instalación: 0, Adicionales: 0 } }
    };
    var events = [
      { id: 'e1', date: day(0), time: '15:00', type: 'Reunión', title: 'Llamada con Carla Méndez', clientId: 'c7', projectId: null, userId: 'u3', location: 'WhatsApp', done: false },
      { id: 'e2', date: day(2), time: '10:00', type: 'Visita técnica', title: 'Visita técnica Cafetería Grano', clientId: 'c8', projectId: null, userId: 'u4', location: 'Av. Demo 230', done: false },
      { id: 'e3', date: day(2), time: '16:00', type: 'Reunión', title: 'Revisión versión 3 · Oficina corporativa', clientId: 'c1', projectId: 'p1', userId: 'u3', location: 'Oficina comercial', done: false },
      { id: 'e4', date: day(1), time: '08:30', type: 'Instalación', title: 'Instalación exhibidores Boutique Luna', clientId: 'c3', projectId: 'p3', userId: 'u11', location: 'Galería Ejemplo, local 12', done: false },
      { id: 'e5', date: day(4), time: '11:00', type: 'Reunión', title: 'Negociación Inmobiliaria Cumbre', clientId: 'c9', projectId: null, userId: 'u2', location: 'Oficina del cliente', done: false },
      { id: 'e6', date: day(-3), time: '09:30', type: 'Visita técnica', title: 'Medición consultorio odontológico', clientId: 'c5', projectId: 'p5', userId: 'u4', location: 'Av. Demostración 900', done: true },
      { id: 'e7', date: day(10), time: '09:00', type: 'Instalación', title: 'Instalación cocina Familia Rojas', clientId: 'c2', projectId: 'p2', userId: 'u12', location: 'Calle Ficticia 123', done: false }
    ];
    var requests = [
      { id: 'sl1', date: at(-1, 20), name: 'Carla Méndez', phone: '+591 70000007', email: '', type: 'Ropero', dims: '2,4 × 2,4 m', budget: '5.000 – 8.000 Bs', message: 'Quiero un ropero con espejo.', photos: 1, status: 'Convertida en interesado', leadId: 'c7' },
      { id: 'sl2', date: at(-12, 18), name: 'Luis Prado', phone: '+591 70000006', email: 'luis@demo.bo', type: 'Escritorio', dims: '3 escritorios de 1,4 m', budget: '10.000 – 20.000 Bs', message: 'Para estudio jurídico.', photos: 0, status: 'Convertida en interesado', leadId: 'c6' },
      { id: 'sl3', date: at(0, 9), name: 'Mariela Ortiz (demo)', phone: '+591 70000013', email: 'mariela@demo.bo', type: 'Cocina', dims: 'Cocina en L de 3 × 2 m', budget: '15.000 – 20.000 Bs', message: 'Departamento nuevo, necesito cotización.', photos: 2, status: 'Nueva', leadId: null }
    ];
    var files = [
      { id: 'fl1', projectId: 'p1', room: 'General', furniture: 'Todos', name: 'oficina-corporativa-v3.skp', type: 'skp', size: 18400000, version: 3, by: 'u5', date: day(-1), note: 'Original de SketchUp (registro simulado: el navegador no lo visualiza).', builtin: null },
      { id: 'fl2', projectId: 'p1', room: 'General', furniture: 'Todos', name: 'oficina-corporativa-v3.glb', type: 'glb', size: 2300000, version: 3, by: 'u5', date: day(-1), note: 'Modelo exportado a GLB para el visualizador (en la demostración se genera con Three.js).', builtin: 'oficina' },
      { id: 'fl3', projectId: 'p1', room: 'Gerencia', furniture: 'Escritorio ejecutivo', name: 'escritorio-ejecutivo.glb', type: 'glb', size: 420000, version: 3, by: 'u5', date: day(-1), note: 'Modelo individual.', builtin: 'escritorio' },
      { id: 'fl4', projectId: 'p1', room: 'Recepción', furniture: 'Mostrador de recepción', name: 'render-recepcion.webp', type: 'imagen', size: 34000, version: 3, by: 'u5', date: day(-1), note: 'Render ilustrativo.', url: 'assets/images/recepcion.webp' },
      { id: 'fl5', projectId: 'p1', room: 'General', furniture: 'Todos', name: 'oficina-corporativa-v2.skp', type: 'skp', size: 17900000, version: 2, by: 'u5', date: day(-24), note: 'Versión anterior.', builtin: null },
      { id: 'fl6', projectId: 'p2', room: 'Cocina', furniture: 'Cocina lineal 3,6 m', name: 'cocina-rojas.glb', type: 'glb', size: 900000, version: 1, by: 'u5', date: day(-50), note: 'Modelo aprobado.', builtin: 'cocina' },
      { id: 'fl7', projectId: 'p2', room: 'Cocina', furniture: 'Cocina lineal 3,6 m', name: 'despiece-cocina-opencutlist.csv', type: 'csv', size: 4200, version: 1, by: 'u5', date: day(-45), note: 'Exportado desde OpenCutList (formato a validar).', builtin: null }
    ];
    var notifications = [
      { id: 'n1', date: at(0, 9), text: 'Nueva solicitud de cotización desde la web: Mariela Ortiz (demo).', type: 'solicitud', read: false, link: 'app/solicitudes' },
      { id: 'n2', date: at(0, 8), text: 'Raúl Mamani dejó una observación en la versión 3 de Oficina corporativa.', type: 'observacion', read: false, link: 'app/visor' },
      { id: 'n3', date: at(-1, 15), text: 'Orden OF-0120 retrasada: fecha límite vencida.', type: 'retraso', read: false, link: 'app/fabrica' },
      { id: 'n4', date: at(-1, 8), text: 'Stock bajo: Tapacanto blanco 22 × 2 mm (3 de mínimo 4).', type: 'stock', read: true, link: 'app/inventario' },
      { id: 'n5', date: at(-2, 9), text: 'Pago vencido: Boutique Luna (demo), segundo pago 30 %.', type: 'pago', read: true, link: 'app/pagos' }
    ];
    var notifEvents = [
      { id: 'ev1', name: 'Nueva solicitud web', internal: true, email: true, push: true },
      { id: 'ev2', name: 'Observación del cliente en un diseño', internal: true, email: true, push: true },
      { id: 'ev3', name: 'Diseño aprobado', internal: true, email: true, push: false },
      { id: 'ev4', name: 'Orden de fabricación retrasada', internal: true, email: false, push: true },
      { id: 'ev5', name: 'Stock por debajo del mínimo', internal: true, email: true, push: false },
      { id: 'ev6', name: 'Pago vencido', internal: true, email: true, push: false },
      { id: 'ev7', name: 'Recordatorio de visita (24 h antes)', internal: true, email: true, push: true }
    ];
    var annotations = [];

    var cms = {
      colors: { primario: (cfg && cfg.colores && cfg.colores.primario) || '#1F3A5F', acento: (cfg && cfg.colores && cfg.colores.acento) || '#B9824A' },
      header: { cta: 'Solicitar cotización', menu: [{ id: 'mn1', label: 'Inicio', target: 'inicio' }, { id: 'mn2', label: 'Servicios', target: 'servicios' }, { id: 'mn3', label: 'Proyectos', target: 'proyectos' }, { id: 'mn4', label: 'Materiales', target: 'materiales' }, { id: 'mn5', label: 'Contacto', target: 'contacto' }] },
      footer: { text: 'Muebles a medida diseñados y fabricados en ' + ((cfg && cfg.empresa && cfg.empresa.ciudad) || 'Bolivia') + '.', legal: 'Sitio de demostración — contenido ilustrativo.' },
      banners: [
        { id: 'bn1', title: 'Muebles a medida que aprovechan cada centímetro', subtitle: 'Diseñamos en 3D, fabricamos con precisión e instalamos en hogares, oficinas y negocios.', image: 'assets/images/hero-oficina.webp', cta: 'Solicitar cotización', published: true },
        { id: 'bn2', title: 'Vea su mueble en 3D antes de fabricarlo', subtitle: 'Revise el diseño desde su celular y deje observaciones sobre el modelo.', image: 'assets/images/gerencia.webp', cta: 'Ver modelos 3D', published: true }
      ],
      pages: [
        { id: 'pg-inicio', slug: 'inicio', title: 'Inicio', desc: 'Página principal del sitio.', published: true, sections: [
          { id: 'sc1', type: 'hero', title: 'Banner principal', text: '', published: true },
          { id: 'sc2', type: 'about', title: 'Diseñamos y fabricamos muebles a medida', text: (cfg && cfg.empresa && cfg.empresa.descripcion) || 'Muebles a medida para hogares, oficinas y negocios.', published: true },
          { id: 'sc3', type: 'services', title: 'Servicios', text: 'Asesoramiento, medición, diseño 3D, fabricación e instalación.', published: true },
          { id: 'sc4', type: 'categories', title: 'Categorías de muebles', text: '', published: true },
          { id: 'sc5', type: 'projects', title: 'Proyectos destacados', text: '', published: true },
          { id: 'sc6', type: 'compare', title: 'Antes y después', text: 'Deslice para comparar el ambiente original con el resultado.', published: true },
          { id: 'sc7', type: 'model3d', title: 'Modelos 3D destacados', text: 'Gire, acerque y explore un diseño real de la demostración.', published: true },
          { id: 'sc8', type: 'materials', title: 'Materiales y acabados', text: 'Trabajamos principalmente con melamina de 15 y 18 mm y herrajes de cierre suave.', published: true },
          { id: 'sc9', type: 'process', title: 'Cómo trabajamos', text: '', published: true },
          { id: 'sc10', type: 'gallery', title: 'Galería', text: '', published: true },
          { id: 'sc11', type: 'testimonials', title: 'Lo que dicen nuestros clientes', text: '', published: true },
          { id: 'sc12', type: 'faq', title: 'Preguntas frecuentes', text: '', published: true },
          { id: 'sc13', type: 'quote', title: 'Solicite su cotización', text: 'Cuéntenos qué necesita y un asesor se comunicará con usted.', published: true },
          { id: 'sc14', type: 'contact', title: 'Contacto y ubicaciones', text: '', published: true }] },
        { id: 'pg-nosotros', slug: 'nosotros', title: 'Nosotros', desc: 'Historia y equipo.', published: false, sections: [{ id: 'sc20', type: 'text', title: 'Nuestra historia', text: 'Página en borrador para la demostración del panel administrativo.', published: true }] }
      ],
      media: [
        { id: 'md1', name: 'hero-oficina.webp', url: 'assets/images/hero-oficina.webp' }, { id: 'md2', name: 'gerencia.webp', url: 'assets/images/gerencia.webp' }, { id: 'md3', name: 'recepcion.webp', url: 'assets/images/recepcion.webp' },
        { id: 'md4', name: 'sala-reuniones.webp', url: 'assets/images/sala-reuniones.webp' }, { id: 'md5', name: 'cocina.webp', url: 'assets/images/cocina.webp' }, { id: 'md6', name: 'dormitorio.webp', url: 'assets/images/dormitorio.webp' },
        { id: 'md7', name: 'sala-tv.webp', url: 'assets/images/sala-tv.webp' }, { id: 'md8', name: 'tienda.webp', url: 'assets/images/tienda.webp' }
      ],
      seo: { title: emp + ' · Muebles a medida', description: 'Diseño, fabricación e instalación de muebles a medida en melamina para hogares, oficinas y negocios.' },
      faq: [
        { q: '¿Cuánto tarda un proyecto?', a: 'Depende del tamaño. Un mueble individual suele tardar de 2 a 3 semanas desde la aprobación del diseño; una oficina completa, de 4 a 6 semanas.' },
        { q: '¿Puedo ver el diseño antes de fabricar?', a: 'Sí. Compartimos un modelo 3D que puede revisar desde su celular y dejar observaciones.' },
        { q: '¿Qué materiales utilizan?', a: 'Principalmente melamina de 15 y 18 mm, tapacantos de PVC y herrajes de cierre suave.' },
        { q: '¿Ofrecen garantía?', a: 'Sí, todos los proyectos tienen garantía y atención posventa.' }
      ],
      testimonials: [
        { name: 'Cliente de demostración 1', text: 'Pudimos revisar el diseño en 3D y pedir cambios antes de fabricar. El resultado quedó igual al modelo.', role: 'Oficina' },
        { name: 'Cliente de demostración 2', text: 'Muy ordenados: sabíamos en qué etapa estaba nuestra cocina en todo momento.', role: 'Hogar' },
        { name: 'Cliente de demostración 3', text: 'Aprovecharon muy bien el espacio de la tienda.', role: 'Negocio' }
      ]
    };
    var portfolio = [
      { id: 'pf1', title: 'Oficina corporativa', category: 'Oficinas', room: 'Recepción, gerencia y sala de reuniones', desc: 'Mostrador de recepción, escritorio ejecutivo, biblioteca, archivador, mesa de reuniones y mueble auxiliar en melamina nogal y grafito.', before: 'assets/images/antes-oficina.webp', after: 'assets/images/despues-oficina.webp', design: 'assets/images/gerencia.webp', gallery: ['assets/images/recepcion.webp', 'assets/images/gerencia.webp', 'assets/images/sala-reuniones.webp'], materials: ['Melamina nogal 18 mm', 'Melamina grafito 18 mm', 'Melamina blanca 18 mm', 'Perfil LED cálido'], furniture: ['Mostrador de recepción', 'Escritorio ejecutivo', 'Biblioteca', 'Archivador', 'Mesa de reuniones', 'Mueble auxiliar'], model: 'oficina', featured: true, published: true, authorized: true },
      { id: 'pf2', title: 'Cocina lineal', category: 'Hogar', room: 'Cocina', desc: 'Cocina de 3,6 m con muebles altos y bajos, frentes nogal y mesón grafito.', before: 'assets/images/antes-cocina.webp', after: 'assets/images/despues-cocina.webp', design: 'assets/images/cocina.webp', gallery: ['assets/images/cocina.webp'], materials: ['Melamina blanca 18 mm', 'Melamina nogal 18 mm', 'Bisagras cierre suave'], furniture: ['Muebles bajos', 'Muebles altos', 'Mesón'], model: 'cocina', featured: true, published: true, authorized: true },
      { id: 'pf3', title: 'Ropero empotrado', category: 'Hogar', room: 'Dormitorio', desc: 'Ropero de 3 m con puertas en roble, cajoneras y tiradores negros.', before: 'assets/images/antes-dormitorio.webp', after: 'assets/images/despues-dormitorio.webp', design: 'assets/images/dormitorio.webp', gallery: ['assets/images/dormitorio.webp'], materials: ['Melamina blanca 18 mm', 'Melamina roble 15 mm'], furniture: ['Ropero de 4 puertas'], model: 'ropero', featured: true, published: true, authorized: true },
      { id: 'pf4', title: 'Tienda de ropa', category: 'Negocios', room: 'Local comercial', desc: 'Mostrador y exhibidores de pared para una boutique.', before: null, after: 'assets/images/tienda.webp', design: 'assets/images/tienda.webp', gallery: ['assets/images/tienda.webp'], materials: ['Melamina arena', 'Melamina nogal', 'Melamina grafito'], furniture: ['Mostrador comercial', 'Exhibidores de pared'], model: 'recepcion', featured: false, published: true, authorized: true },
      { id: 'pf5', title: 'Mueble de TV', category: 'Hogar', room: 'Sala', desc: 'Panel nogal con repisa flotante y luz LED.', before: null, after: 'assets/images/sala-tv.webp', design: 'assets/images/sala-tv.webp', gallery: ['assets/images/sala-tv.webp'], materials: ['Melamina nogal 18 mm', 'Melamina blanca 18 mm'], furniture: ['Mueble de TV'], model: 'rack', featured: false, published: false, authorized: false }
    ];
    var catalog = [
      { id: 'ct1', name: 'Escritorio ejecutivo', category: 'Oficinas', sub: 'Escritorios', desc: 'Escritorio con cajonera y faldón, medidas a pedido.', image: 'assets/images/gerencia.webp', model: 'escritorio', published: true },
      { id: 'ct2', name: 'Mostrador de recepción', category: 'Oficinas', sub: 'Recepción', desc: 'Mostrador con repisa de atención y luz LED.', image: 'assets/images/recepcion.webp', model: 'recepcion', published: true },
      { id: 'ct3', name: 'Mesa de reuniones', category: 'Oficinas', sub: 'Mesas', desc: 'Mesa para 6 a 10 personas con caja de conexiones.', image: 'assets/images/sala-reuniones.webp', model: 'mesa', published: true },
      { id: 'ct4', name: 'Cocina lineal', category: 'Hogar', sub: 'Cocinas', desc: 'Muebles altos y bajos con mesón posformado.', image: 'assets/images/cocina.webp', model: 'cocina', published: true },
      { id: 'ct5', name: 'Ropero empotrado', category: 'Hogar', sub: 'Dormitorios', desc: 'Puertas batientes, cajoneras y barral.', image: 'assets/images/dormitorio.webp', model: 'ropero', published: true },
      { id: 'ct6', name: 'Mueble de TV', category: 'Hogar', sub: 'Salas', desc: 'Panel con repisas y espacio para equipos.', image: 'assets/images/sala-tv.webp', model: 'rack', published: true },
      { id: 'ct7', name: 'Exhibidor comercial', category: 'Negocios', sub: 'Tiendas', desc: 'Exhibidores de pared y mostrador.', image: 'assets/images/tienda.webp', model: 'estanteria', published: true }
    ];
    var measures = [
      { id: 'me1', projectId: 'p1', room: 'Recepción', w: 4200, h: 2700, d: 3500, walls: '4 paredes de ladrillo revocado', columns: '1 columna de 30 × 30 cm en esquina noreste', doors: 'Puerta de ingreso 90 cm', windows: 'Ventana de 180 × 130 cm', outlets: '3 tomas a 30 cm del piso', water: 'No', obstacles: 'Tablero eléctrico junto a la puerta', levels: 'Sin desniveles', notes: 'El cliente prefiere el mostrador frente a la puerta.', final: true, by: 'u4', date: day(-40), photos: [], sketch: { W: 4200, D: 3500, items: [{ id: 'k1', type: 'mueble', label: 'Mostrador', x: 900, y: 2400, w: 2400, h: 700 }, { id: 'k2', type: 'columna', label: 'Columna', x: 3900, y: 0, w: 300, h: 300 }, { id: 'k3', type: 'puerta', label: 'Puerta', x: 1650, y: 3420, w: 900, h: 80 }, { id: 'k4', type: 'ventana', label: 'Ventana', x: 0, y: 900, w: 80, h: 1800 }] } },
      { id: 'me2', projectId: 'p1', room: 'Gerencia', w: 4000, h: 2700, d: 3800, walls: 'Drywall en pared oeste', columns: 'No', doors: 'Puerta 80 cm', windows: 'Ventana de 150 × 120 cm', outlets: '4 tomas, 2 de datos', water: 'No', obstacles: 'Ducto de aire acondicionado a 2,4 m', levels: 'Sin desniveles', notes: 'Biblioteca contra la pared de drywall: usar tarugos especiales.', final: true, by: 'u4', date: day(-40), photos: [], sketch: { W: 4000, D: 3800, items: [{ id: 'k5', type: 'mueble', label: 'Escritorio', x: 1100, y: 1500, w: 1800, h: 800 }, { id: 'k6', type: 'mueble', label: 'Biblioteca', x: 1000, y: 0, w: 1200, h: 350 }, { id: 'k7', type: 'mueble', label: 'Archivador', x: 2500, y: 0, w: 500, h: 600 }, { id: 'k8', type: 'puerta', label: 'Puerta', x: 3000, y: 3720, w: 800, h: 80 }] } },
      { id: 'me3', projectId: 'p1', room: 'Sala de reuniones', w: 5000, h: 2700, d: 4000, walls: 'Ladrillo revocado', columns: 'No', doors: 'Puerta doble 140 cm', windows: '2 ventanas de 120 × 130 cm', outlets: 'Toma de piso al centro', water: 'No', obstacles: 'Ninguno', levels: 'Desnivel de 1 cm hacia la ventana', notes: '', final: false, by: 'u4', date: day(-39), photos: [], sketch: { W: 5000, D: 4000, items: [{ id: 'k9', type: 'mueble', label: 'Mesa', x: 1300, y: 1450, w: 2400, h: 1100 }, { id: 'k10', type: 'mueble', label: 'Auxiliar', x: 1700, y: 0, w: 1600, h: 450 }] } }
    ];

    return {
      version: DATA_VERSION, createdAt: new Date().toISOString(),
      users: users, locations: locations, clients: clients, projects: projects, salesHistory: history, versions: versions, observations: observations, annotations: annotations,
      materials: materials, suppliers: suppliers, priceHistory: priceHistory, purchases: purchases, movements: movements, pieces: pieces, offcuts: offcuts,
      fstages: FSTAGES, orders: orders, messages: messages, quotes: quotes, contracts: contracts, payments: payments, installations: installations,
      warranties: warranties, surveys: surveys, costs: costs, events: events, requests: requests, files: files, notifications: notifications, notifEvents: notifEvents,
      cms: cms, portfolio: portfolio, catalog: catalog, measures: measures, activity: [
        { date: at(-1, 17), user: 'u5', text: 'Publicó la versión 3 del diseño de Oficina corporativa.' },
        { date: at(-1, 15), user: 'u6', text: 'Registró una incidencia en OF-0120.' },
        { date: at(-3, 11), user: 'u9', text: 'Registró la salida de bisagras para OF-0118.' },
        { date: at(0, 9), user: null, text: 'Nueva solicitud web de Mariela Ortiz (demo).' }
      ]
    };
  }

  g.MP = g.MP || {};
  g.MP.demoData = { seed: seed, VERSION: DATA_VERSION, day: day, at: at };
})(window);

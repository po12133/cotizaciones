/* Catálogo único de la propuesta: grupos, 32 módulos principales, 9 premium, dependencias,
   integraciones opcionales, paquetes, hosting, formas de pago y referencias de cronograma.
   Lo usan index.html, cotizacion.html, prototipo.html y las pruebas en Node.
   Los precios de este archivo son los valores por defecto; cada empresa puede sobrescribirlos
   en empresas/<id>.json → "precios": { "13": 2200 } o desde el modo de edición local. */
(function (g) {
  'use strict';

  var groups = [
    { id: 'A', name: 'Página web y presencia digital', icon: 'globe', tier: 'web' },
    { id: 'B', name: 'Gestión comercial y administrativa', icon: 'briefcase', tier: 'comercial' },
    { id: 'C', name: 'Diseño 3D y experiencia del cliente', icon: 'move-3d', tier: '3d' },
    { id: 'D', name: 'Fábrica y materiales', icon: 'factory', tier: 'integral' },
    { id: 'E', name: 'Instalación, posventa y gerencia', icon: 'chart-pie', tier: 'integral' }
  ];

  // dias: días hábiles estimados de implementación del módulo aislado [mín, máx] (referencial).
  var modules = [
    // ── Grupo A ─────────────────────────────────────────────
    { id: 1, group: 'A', name: 'Página web corporativa estática', icon: 'globe', price: 2000, dias: [4, 6], deps: [], route: 'web',
      short: 'Sitio público profesional con catálogo visual, portafolio y contacto directo por WhatsApp.',
      features: ['Página de inicio', 'Información de la empresa', 'Servicios', 'Catálogo visual de muebles', 'Portafolio de proyectos', 'Comparador antes y después', 'Información de contacto', 'Ubicaciones (oficina y fábrica)', 'Redes sociales', 'Botón de WhatsApp', 'Diseño responsive', 'SEO básico'],
      benefits: ['Presencia digital propia, independiente de las redes sociales', 'Clientes potenciales llegan con una idea más clara del trabajo de la empresa'],
      note: 'El contenido inicial se incorpora durante el desarrollo. Sin el panel administrativo (módulo 02), los cambios posteriores requieren intervención técnica.' },
    { id: 2, group: 'A', name: 'Panel de administración de la página web', icon: 'layout-template', price: 1500, dias: [5, 7], deps: [1], route: 'app/cms',
      short: 'Editar páginas, secciones, banners, menús y contenido sin depender de un programador.',
      features: ['Inicio de sesión administrativo básico', 'Editor visual de páginas', 'Creación y modificación de secciones', 'Administración de encabezado', 'Administración de pie de página', 'Administración de banners', 'Menús', 'Biblioteca multimedia', 'Configuración SEO', 'Información de contacto'],
      benefits: ['Autonomía para actualizar la web el mismo día', 'Menor costo de mantenimiento de contenido'] },
    { id: 3, group: 'A', name: 'Catálogo y portafolio dinámico', icon: 'images', price: 1000, dias: [3, 5], deps: [2], route: 'app/portafolio',
      short: 'Muebles y proyectos administrables con categorías, galerías, videos y filtros por ambiente.',
      features: ['Registro de muebles', 'Categorías', 'Subcategorías', 'Fichas individuales de muebles', 'Proyectos realizados', 'Galerías', 'Videos', 'Comparadores antes y después', 'Filtros por ambientes', 'Proyectos destacados', 'Publicación de proyectos terminados autorizados por el cliente'],
      benefits: ['El portafolio crece con cada proyecto entregado', 'Facilita mostrar trabajos similares al que busca el cliente'] },
    { id: 4, group: 'A', name: 'Solicitudes de cotización online', icon: 'inbox', price: 500, dias: [2, 3], deps: [1], route: 'app/solicitudes',
      short: 'Formulario de solicitud con medidas, presupuesto y fotos que llega ordenado al equipo comercial.',
      features: ['Formularios de solicitud', 'Tipo de mueble', 'Dimensiones aproximadas', 'Presupuesto', 'Fotografías de referencia', 'Datos del interesado', 'Notificaciones por correo', 'Panel básico de solicitudes'],
      benefits: ['Solicitudes con información completa desde el primer contacto', 'Ninguna consulta se pierde entre chats'] },

    // ── Grupo B ─────────────────────────────────────────────
    { id: 5, group: 'B', name: 'Usuarios, roles y permisos', icon: 'users', price: 1000, dias: [4, 6], deps: [], route: 'app/usuarios',
      short: 'Trabajadores, roles personalizados y permisos por módulo, separando oficina y fábrica.',
      features: ['Gestión de trabajadores', 'Roles personalizados', 'Permisos por módulos', 'Sucursales', 'Ubicaciones', 'Separación entre oficina y fábrica', 'Seguridad', 'Historial de actividades'],
      benefits: ['Cada persona ve solo lo que necesita', 'Trazabilidad de quién hizo cada cambio'] },
    { id: 6, group: 'B', name: 'CRM y gestión de clientes', icon: 'contact', price: 1000, dias: [5, 7], deps: [5], route: 'app/crm',
      short: 'Interesados y clientes en un embudo comercial Kanban con seguimiento y responsables.',
      features: ['Interesados', 'Clientes', 'Embudo comercial Kanban', 'Procedencia', 'Historial de contactos', 'Responsables', 'Seguimiento', 'Integración con solicitudes de la página web'],
      benefits: ['Visibilidad del estado de cada oportunidad', 'Seguimiento oportuno a cotizaciones enviadas'] },
    { id: 7, group: 'B', name: 'Agenda y visitas técnicas', icon: 'calendar-days', price: 500, dias: [3, 4], deps: [6], route: 'app/agenda',
      short: 'Calendario de reuniones y visitas técnicas con técnicos asignados y recordatorios.',
      features: ['Calendario', 'Reuniones', 'Visitas técnicas', 'Técnicos asignados', 'Ubicaciones', 'Recordatorios'],
      benefits: ['Coordinación entre comercial y técnicos', 'Menos visitas olvidadas o duplicadas'] },
    { id: 8, group: 'B', name: 'Gestión de proyectos', icon: 'folder-kanban', price: 1500, dias: [7, 10], deps: [6], route: 'app/proyectos',
      short: 'Cada proyecto con etapas configurables, tareas, responsables, fechas, avance y archivos.',
      features: ['Proyectos', 'Responsables', 'Etapas configurables', 'Tareas', 'Subtareas', 'Fechas límite', 'Porcentajes de avance', 'Archivos', 'Registro de actividades'],
      benefits: ['Una sola fuente de verdad por proyecto', 'Detección temprana de retrasos'] },
    { id: 9, group: 'B', name: 'Ambientes y levantamiento de medidas', icon: 'ruler', price: 1000, dias: [5, 7], deps: [8], route: 'app/medidas',
      short: 'Ambientes y muebles por proyecto con medidas, fotos, croquis y obstáculos del espacio.',
      features: ['Múltiples ambientes por proyecto', 'Múltiples muebles por ambiente', 'Medidas del espacio', 'Medidas de mobiliario', 'Fotografías', 'Croquis', 'Puertas, ventanas y columnas', 'Obstáculos', 'Conexiones eléctricas', 'Tolerancias', 'Historial de cambios'],
      benefits: ['Medidas disponibles para diseño y fábrica sin transcribir', 'Menos errores por datos incompletos'] },
    { id: 10, group: 'B', name: 'Cotizaciones comerciales', icon: 'receipt', price: 1000, dias: [5, 7], deps: [6], route: 'app/cotizaciones',
      short: 'Cotizaciones de muebles por ambiente con materiales, accesorios, versiones y PDF.',
      features: ['Cotizaciones personalizadas', 'Precios por mueble y ambiente', 'Materiales', 'Accesorios', 'Descuentos', 'Versiones', 'PDF', 'Enlaces compartidos', 'Aceptación y rechazo'],
      benefits: ['Cotizaciones consistentes y rápidas', 'Historial de versiones negociadas'] },
    { id: 11, group: 'B', name: 'Contratos y control de pagos', icon: 'file-signature', price: 1000, dias: [5, 7], deps: [10], route: 'app/pagos',
      short: 'Contratos, anticipos, pagos parciales, comprobantes y saldos pendientes por proyecto.',
      features: ['Plantillas de contratos', 'Anticipos', 'Pagos parciales', 'Comprobantes', 'Saldos pendientes', 'Vencimientos', 'Historial financiero'],
      benefits: ['Saldos claros por cliente', 'Alertas de vencimientos'] },

    // ── Grupo C ─────────────────────────────────────────────
    { id: 12, group: 'C', name: 'Gestión de archivos SketchUp', icon: 'folder-open', price: 1000, dias: [4, 6], deps: [8], route: 'app/archivos',
      short: 'Originales SKP, modelos exportados, renders y texturas organizados por proyecto, ambiente y mueble.',
      features: ['Almacenamiento de archivos originales SKP', 'Modelos exportados', 'Renders', 'Texturas', 'Organización por proyecto, ambiente y mueble', 'Descarga de originales', 'Historial de archivos'],
      benefits: ['Archivos de diseño ordenados y respaldados', 'Diseño y fábrica trabajan sobre la misma versión'],
      note: 'No implica que el navegador interprete directamente archivos SKP.' },
    { id: 13, group: 'C', name: 'Visualizador interactivo 3D', icon: 'move-3d', price: 2000, dias: [8, 12], deps: [12], route: 'app/visor',
      short: 'Modelos GLB/glTF exportados desde SketchUp, navegables en computadora, tablet y celular.',
      features: ['Visualización de modelos GLB y glTF exportados desde SketchUp mediante herramientas compatibles', 'Rotación de modelos', 'Zoom', 'Desplazamiento', 'Perspectivas frontal, lateral y superior', 'Materiales y texturas', 'Selección de componentes identificables', 'Mostrar y ocultar componentes', 'Capturas de pantalla', 'Pantalla completa', 'Compatibilidad móvil'],
      benefits: ['El cliente entiende el diseño antes de fabricar', 'Menos cambios tardíos y retrabajos'] },
    { id: 14, group: 'C', name: 'Observaciones directamente sobre modelos 3D', icon: 'message-square-dot', price: 1500, dias: [6, 9], deps: [13], route: 'app/visor?modo=obs',
      short: 'Comentarios anclados a un punto exacto del modelo, con la vista de cámara guardada.',
      features: ['Selección de superficies y componentes', 'Marcadores tridimensionales', 'Comentarios vinculados a coordenadas', 'Guardado de la posición de la cámara', 'Respuestas', 'Estados de resolución', 'Historial de observaciones', 'Fotografías de referencia'],
      benefits: ['Observaciones sin ambigüedad sobre qué pieza se habla', 'Seguimiento de cada corrección hasta resolverla'] },
    { id: 15, group: 'C', name: 'Anotaciones gráficas sobre capturas', icon: 'pen-tool', price: 1000, dias: [4, 6], deps: [13], route: 'app/anotaciones',
      short: 'Capturas del modelo 3D sobre las que se dibuja con flechas, formas, textos y resaltadores.',
      features: ['Capturas del modelo 3D', 'Dibujo a mano alzada', 'Líneas', 'Flechas', 'Círculos', 'Rectángulos', 'Resaltadores', 'Textos', 'Deshacer y rehacer', 'Comentarios vinculados a anotaciones'],
      benefits: ['El cliente expresa cambios visualmente', 'Menos malentendidos en reuniones de revisión'] },
    { id: 16, group: 'C', name: 'Control de versiones y aprobación de diseños', icon: 'git-compare-arrows', price: 1000, dias: [4, 6], deps: [12], route: 'app/versiones',
      short: 'Versiones comparables, solicitudes de cambio y aprobación digital que habilita la fabricación.',
      features: ['Versiones de diseño', 'Comparación visual', 'Historial de modificaciones', 'Solicitudes de cambios', 'Aprobación digital', 'Registro de conformidad', 'Bloqueo de versiones aprobadas', 'Autorización para iniciar fabricación'],
      benefits: ['Se fabrica exactamente lo aprobado', 'Respaldo documentado de la conformidad del cliente'] },
    { id: 17, group: 'C', name: 'Portal privado del cliente', icon: 'user-round-check', price: 1500, dias: [6, 9], deps: [8], route: 'portal',
      short: 'Acceso privado para seguir el avance, revisar documentos y usar las funciones contratadas.',
      features: ['Acceso privado', 'Consulta de proyectos', 'Avance', 'Documentos', 'Fotografías', 'Acceso a funcionalidades adicionales contratadas: visualizador 3D, observaciones, cotizaciones, contratos y pagos'],
      benefits: ['Menos consultas repetitivas por WhatsApp', 'Experiencia de cliente diferenciada'] },

    // ── Grupo D ─────────────────────────────────────────────
    { id: 18, group: 'D', name: 'Catálogo de materiales y accesorios', icon: 'layers', price: 500, dias: [2, 4], deps: [5], route: 'app/materiales',
      short: 'Melaminas, espesores, colores, herrajes y tapacantos con costos y fichas técnicas.',
      features: ['Melamina', 'Espesores', 'Dimensiones', 'Colores', 'Texturas', 'Bisagras', 'Correderas', 'Tiradores', 'Tapacantos', 'Costos unitarios', 'Fichas técnicas'],
      benefits: ['Un catálogo común para diseño, ventas y fábrica', 'Costos actualizados en cotizaciones'] },
    { id: 19, group: 'D', name: 'Inventario y almacenes', icon: 'warehouse', price: 1500, dias: [7, 10], deps: [18], route: 'app/inventario',
      short: 'Existencias por ubicación con entradas, salidas, reservas, transferencias y stock mínimo.',
      features: ['Existencias', 'Entradas', 'Salidas', 'Reservas', 'Transferencias', 'Ubicaciones de almacén', 'Stock mínimo', 'Historial', 'Consumo por proyecto'],
      benefits: ['Saber qué hay y dónde antes de comprometer fechas', 'Menos compras de urgencia'] },
    { id: 20, group: 'D', name: 'Proveedores y compras', icon: 'truck', price: 1000, dias: [4, 6], deps: [19], route: 'app/compras',
      short: 'Proveedores, solicitudes y órdenes de compra con historial de precios y recepción.',
      features: ['Proveedores', 'Solicitudes de compra', 'Órdenes de compra', 'Historial de precios', 'Recepción de materiales', 'Compras pendientes'],
      benefits: ['Compras justificadas por proyecto', 'Comparación de precios históricos'] },
    { id: 21, group: 'D', name: 'Despiece de muebles', icon: 'scissors', price: 1500, dias: [6, 9], deps: [9, 18], route: 'app/despiece',
      short: 'Listados de piezas por mueble con medidas, veta, cantos y material; importación CSV y Excel.',
      features: ['Importación CSV y Excel', 'Compatibilidad con formatos exportados por OpenCutList previa validación', 'Medidas de piezas', 'Cantidades', 'Espesores', 'Materiales', 'Orientación de veta', 'Identificación de cantos', 'Listados de fabricación'],
      benefits: ['Listas de corte sin transcripción manual', 'Base para estimar consumo de láminas'] },
    { id: 22, group: 'D', name: 'Aprovechamiento de láminas y retazos', icon: 'layout-grid', price: 2000, dias: [8, 12], deps: [19, 21], route: 'app/cortes',
      short: 'Planificación básica de cortes rectangulares, estimación de desperdicio y registro de retazos.',
      features: ['Registro de dimensiones de láminas', 'Planificación básica de cortes rectangulares', 'Espesor de corte', 'Márgenes de seguridad', 'Restricciones de rotación', 'Dirección de veta', 'Estimación de aprovechamiento', 'Estimación de desperdicios', 'Registro de retazos', 'Búsqueda de retazos compatibles', 'Control de consumo', 'Exportación de planos de corte'],
      benefits: ['Mayor aprovechamiento de cada lámina', 'Retazos reutilizables localizables'],
      note: 'No incluye un motor industrial avanzado ni integración directa con maquinaria.' },
    { id: 23, group: 'D', name: 'Órdenes de fabricación', icon: 'clipboard-list', price: 1500, dias: [6, 8], deps: [8], route: 'app/ordenes',
      short: 'Órdenes de trabajo con operarios, materiales, prioridades, fechas e instrucciones.',
      features: ['Órdenes de trabajo', 'Asignación de operarios', 'Diseños aprobados cuando corresponda', 'Materiales', 'Prioridades', 'Fechas', 'Instrucciones'],
      benefits: ['La fábrica recibe información completa y aprobada', 'Prioridades claras para el taller'] },
    { id: 24, group: 'D', name: 'Seguimiento de producción', icon: 'kanban', price: 1000, dias: [4, 6], deps: [23], route: 'app/fabrica',
      short: 'Kanban de fábrica: corte, canteado, perforado, armado, acabados y control de calidad.',
      features: ['Tablero Kanban de fábrica', 'Corte', 'Canteado', 'Perforado', 'Armado', 'Acabados', 'Control de calidad', 'Incidencias', 'Avance por mueble'],
      benefits: ['Oficina conoce el avance real sin llamar a fábrica', 'Incidencias registradas y atendidas'] },
    { id: 25, group: 'D', name: 'Etiquetas y códigos QR', icon: 'qr-code', price: 500, dias: [3, 4], deps: [21, 23], route: 'app/etiquetas',
      short: 'Etiquetas imprimibles para piezas, muebles y retazos, legibles desde un celular.',
      features: ['Identificación de piezas, muebles y retazos', 'Impresión de etiquetas', 'Escaneo desde celulares', 'Consulta de información técnica'],
      benefits: ['Piezas identificadas durante armado e instalación', 'Retazos localizables'] },
    { id: 26, group: 'D', name: 'Comunicación interna', icon: 'messages-square', price: 500, dias: [3, 5], deps: [8], route: 'app/mensajes',
      short: 'Conversaciones por proyecto entre oficina, diseño y fábrica con menciones y archivos.',
      features: ['Conversaciones vinculadas a proyectos', 'Comunicación entre oficina y fábrica', 'Comentarios', 'Archivos', 'Menciones', 'Historial'],
      benefits: ['Decisiones documentadas en el proyecto', 'Menos información dispersa en chats personales'] },

    // ── Grupo E ─────────────────────────────────────────────
    { id: 27, group: 'E', name: 'Transporte e instalaciones', icon: 'car', price: 750, dias: [3, 5], deps: [8], route: 'app/instalaciones',
      short: 'Programación de entregas e instalaciones con equipos, ubicaciones, horarios e incidencias.',
      features: ['Programación de entregas', 'Asignación de instaladores', 'Ubicaciones', 'Listas de muebles', 'Horarios', 'Fotografías', 'Incidencias'],
      benefits: ['Instalaciones coordinadas con fábrica', 'Evidencia fotográfica del trabajo'] },
    { id: 28, group: 'E', name: 'Entrega y conformidad', icon: 'circle-check-big', price: 500, dias: [2, 4], deps: [27], route: 'app/entregas',
      short: 'Checklist, firma de recepción y acta PDF para cerrar cada proyecto formalmente.',
      features: ['Listas de verificación', 'Pendientes', 'Firma de recepción', 'Actas PDF', 'Fotografías finales', 'Cierre de proyectos'],
      benefits: ['Cierre formal con respaldo firmado', 'Pendientes visibles hasta su solución'] },
    { id: 29, group: 'E', name: 'Garantías y posventa', icon: 'shield-check', price: 500, dias: [2, 4], deps: [28], route: 'app/garantias',
      short: 'Garantías vigentes, reclamos, reparaciones, mantenimiento y encuestas de satisfacción.',
      features: ['Garantías', 'Reclamos', 'Reparaciones', 'Visitas', 'Mantenimiento', 'Encuestas de satisfacción'],
      benefits: ['Atención posventa ordenada', 'Medición de la satisfacción del cliente'] },
    { id: 30, group: 'E', name: 'Notificaciones avanzadas', icon: 'bell-ring', price: 750, dias: [3, 5], deps: [5], route: 'app/notificaciones',
      short: 'Avisos internos, correos automáticos, push web y alertas de retrasos configurables.',
      features: ['Notificaciones internas', 'Correos automáticos', 'Push web', 'Recordatorios', 'Alertas de retrasos', 'Configuración de eventos'],
      benefits: ['Nadie depende de recordar revisar el sistema', 'Alertas antes de que un retraso sea crítico'] },
    { id: 31, group: 'E', name: 'Control de costos y rentabilidad', icon: 'calculator', price: 1000, dias: [5, 7], deps: [10, 19, 23], route: 'app/costos',
      short: 'Costos presupuestados frente a reales, utilidad y margen por proyecto.',
      features: ['Costos presupuestados', 'Costos reales', 'Materiales', 'Mano de obra', 'Transporte', 'Instalación', 'Gastos adicionales', 'Utilidad', 'Margen por proyecto'],
      benefits: ['Saber qué proyectos dejan mejor margen', 'Ajustar precios con datos propios'] },
    { id: 32, group: 'E', name: 'Dashboard y reportes gerenciales', icon: 'chart-column', price: 1000, dias: [4, 6], deps: [8], route: 'app/reportes',
      short: 'Ventas, productividad, consumo de materiales, retrasos y rentabilidad con exportación.',
      features: ['Ventas', 'Rendimiento comercial', 'Productividad', 'Consumo de materiales', 'Aprovechamiento de láminas', 'Retrasos', 'Rentabilidad', 'Exportación de reportes'],
      benefits: ['Decisiones gerenciales con datos', 'Indicadores calculados desde la operación real'],
      note: 'Los reportes muestran únicamente información de los módulos contratados.' }
  ];

  var premium = [
    { id: 33, name: 'Integración oficial con WhatsApp', icon: 'message-circle', price: 2000, dias: [8, 12], deps: [5], route: 'app/premium/33', evaluation: false,
      short: 'Notificaciones mediante WhatsApp Business Platform, plantillas aprobadas y comunicación vinculada a proyectos.',
      note: 'No incluye el costo de mensajes ni servicios externos de Meta o proveedores.' },
    { id: 34, name: 'Extensión propia para SketchUp', icon: 'puzzle', price: 5000, dias: [20, 30], deps: [12], route: 'app/premium/34', evaluation: true,
      short: 'Publicación de modelos desde SketchUp, sincronización de información, componentes y metadatos.',
      note: 'Sujeto a evaluación de compatibilidad con la versión de SketchUp utilizada.' },
    { id: 35, name: 'Conversión automática de SKP', icon: 'refresh-cw', price: 5000, dias: [15, 25], deps: [12], route: 'app/premium/35', evaluation: true,
      short: 'Procesamiento automático de archivos SKP mediante herramientas compatibles y debidamente licenciadas.',
      note: 'Sujeto a prueba técnica con archivos reales y a las licencias de las herramientas de conversión.' },
    { id: 36, name: 'Realidad aumentada', icon: 'scan-line', price: 3500, dias: [10, 15], deps: [13], route: 'app/premium/36', evaluation: false,
      short: 'Visualización de muebles dentro de ambientes reales mediante dispositivos compatibles.',
      note: 'Depende del soporte de realidad aumentada de cada dispositivo y navegador.' },
    { id: 37, name: 'Configurador público de muebles 3D', icon: 'sliders-horizontal', price: 5000, dias: [20, 30], deps: [1], route: 'app/premium/37', evaluation: false,
      short: 'Personalización de dimensiones, colores, materiales, cajones, divisiones y accesorios mediante plantillas paramétricas.',
      note: 'Trabaja con plantillas paramétricas definidas previamente, no con cualquier modelo.' },
    { id: 38, name: 'Generación de propuestas con inteligencia artificial', icon: 'sparkles', price: 3000, dias: [10, 15], deps: [6], route: 'app/premium/38', evaluation: false,
      short: 'Referencias visuales preliminares a partir de fotografías y descripciones.',
      note: 'No sustituye el diseño técnico definitivo. El servicio externo de generación de imágenes se contrata según el proveedor elegido.' },
    { id: 39, name: 'Optimización avanzada de cortes', icon: 'grid-3x3', price: 6000, dias: [20, 30], deps: [22], route: 'app/premium/39', evaluation: true,
      short: 'Algoritmos avanzados de distribución de piezas, reducción de desperdicios, uso de retazos y restricciones de fabricación.',
      note: 'Sujeto a validación técnica con despieces reales.' },
    { id: 40, name: 'Aplicaciones móviles Android e iOS', icon: 'smartphone', price: 7000, dias: [30, 45], deps: [5], route: 'app/premium/40', evaluation: true,
      short: 'Aplicaciones móviles nativas con alcance definido mediante una evaluación posterior.',
      note: 'Alcance y funcionalidades a definir. No incluye cuentas de desarrollador de las tiendas.' },
    { id: 41, name: 'Integración con maquinaria CNC', icon: 'cpu', price: null, dias: [0, 0], deps: [21], route: 'app/premium/41', evaluation: true,
      short: 'Envío de información de corte y mecanizado a maquinaria compatible.',
      note: 'Precio por evaluar: requiere revisar maquinaria, protocolos, formatos de archivo y documentación técnica.' }
  ];

  // Integraciones opcionales: no son dependencias; se habilitan si ambos módulos están contratados.
  var integrations = [
    { when: [17, 13], text: 'El portal del cliente muestra el visualizador 3D de sus diseños.' },
    { when: [17, 14], text: 'El cliente puede crear observaciones sobre el modelo 3D desde su portal.' },
    { when: [17, 15], text: 'El cliente puede dibujar sobre capturas del modelo desde su portal.' },
    { when: [17, 16], text: 'El cliente aprueba versiones de diseño desde su portal.' },
    { when: [17, 10], text: 'El portal muestra las cotizaciones de muebles del cliente.' },
    { when: [17, 11], text: 'El portal muestra contratos, pagos y saldos.' },
    { when: [4, 6], text: 'Las solicitudes de la web ingresan automáticamente como interesados al CRM.' },
    { when: [23, 16], text: 'Las órdenes de fabricación exigen un diseño aprobado.' },
    { when: [23, 22], text: 'Las órdenes de fabricación incluyen el plan de cortes.' },
    { when: [24, 17], text: 'El avance de fábrica se refleja en el portal del cliente.' },
    { when: [18, 19], text: 'El catálogo de materiales muestra existencias por almacén.' },
    { when: [25, 22], text: 'Los retazos registrados reciben etiqueta QR.' },
    { when: [33, 30], text: 'Las notificaciones avanzadas pueden enviarse por WhatsApp oficial.' }
  ];
  // Aclaraciones de independencia que se muestran en el cotizador.
  var independence = [
    'El portal del cliente puede existir sin el visualizador 3D.',
    'El catálogo de materiales puede existir sin inventario.',
    'Las órdenes de fabricación pueden existir sin el módulo de aprovechamiento de láminas.',
    'Los módulos administrativos no exigen contratar la página web pública.',
    'Los reportes muestran únicamente información de los módulos contratados.'
  ];

  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
  var packages = [
    { id: 'web-inicial', name: 'Web Inicial', modules: [1], desc: 'Presencia profesional en línea.' },
    { id: 'web-admin', name: 'Web Administrable', modules: range(1, 2), desc: 'Web editable por el propio equipo.' },
    { id: 'web-portafolio', name: 'Web y Portafolio', modules: range(1, 3), desc: 'Catálogo y proyectos dinámicos.' },
    { id: 'presencia', name: 'Presencia Digital', modules: range(1, 4), desc: 'Web completa con solicitudes de cotización.' },
    { id: 'comercial', name: 'Gestión Comercial', modules: range(1, 11), desc: 'Web + CRM, proyectos, medidas, cotizaciones y pagos.' },
    { id: 'studio', name: 'Studio 3D', modules: range(1, 17), desc: 'Gestión comercial + diseño 3D y portal del cliente.' },
    { id: 'produccion', name: 'Producción Integral', modules: range(1, 26), desc: 'Studio 3D + fábrica, materiales y cortes.' },
    { id: 'completa', name: 'Plataforma Completa', modules: range(1, 32), desc: 'Los 32 módulos con descuento por contratación completa.' }
  ];

  // Categorías de hosting (mensual). El orden importa: la sugerencia toma la mayor que aplique.
  var hostingTiers = [
    { id: 'estatica', name: 'Página web estática', hosting: 100, soporte: 300, test: function (s) { return s.length > 0; } },
    { id: 'administrable', name: 'Página web administrable', hosting: 200, soporte: 500, test: function (s) { return has(s, [2, 3, 4]); } },
    { id: 'comercial', name: 'Gestión comercial', hosting: 300, soporte: 800, test: function (s) { return has(s, range(5, 11)); } },
    { id: '3d', name: 'Plataforma con visualización 3D', hosting: 400, soporte: 1200, test: function (s) { return has(s, range(12, 17)); } },
    { id: 'integral', name: 'Plataforma integral', hosting: 500, soporte: 1500, test: function (s) { return has(s, range(18, 32)); } }
  ];
  function has(sel, ids) { for (var i = 0; i < ids.length; i++) if (sel.indexOf(ids[i]) >= 0) return true; return false; }

  var paymentSchemes = [
    { id: 'pequeno', name: 'Proyecto pequeño', upTo: 5000, parts: [
      { label: 'Anticipo', pct: 50 }, { label: 'Contra entrega', pct: 50 }] },
    { id: 'mediano', name: 'Proyecto mediano', upTo: 15000, parts: [
      { label: 'Anticipo', pct: 40 }, { label: 'Entrega funcional', pct: 30 }, { label: 'Entrega final', pct: 30 }] },
    { id: 'integral', name: 'Proyecto integral', upTo: null, parts: [
      { label: 'Anticipo', pct: 30 }, { label: 'Primera entrega funcional', pct: 30 }, { label: 'Segunda entrega funcional', pct: 25 }, { label: 'Entrega final', pct: 15 }] }
  ];

  // Curva de referencia del cronograma: precio de lista de módulos principales → semanas [mín, máx].
  // Interpolación lineal entre puntos; los módulos se desarrollan en paralelo, por eso no se suman los días.
  var scheduleCurve = [
    { amount: 0, min: 0, max: 0, label: '' },
    { amount: 2000, min: 1, max: 1, label: 'Web estática' },
    { amount: 5000, min: 2, max: 3, label: 'Presencia digital completa' },
    { amount: 12000, min: 4, max: 6, label: 'Gestión comercial' },
    { amount: 20000, min: 7, max: 10, label: 'Plataforma Studio 3D' },
    { amount: 34500, min: 12, max: 16, label: 'Plataforma integral' }
  ];
  // Fases del cronograma: inicio y duración como fracción del total.
  var schedulePhases = [
    { id: 'req', name: 'Levantamiento de requerimientos', start: 0, len: 0.1 },
    { id: 'val', name: 'Validación técnica', start: 0.06, len: 0.08, onlyIf: [12, 13, 21, 22, 33, 34, 35, 39, 41] },
    { id: 'ui', name: 'Diseño de interfaces', start: 0.08, len: 0.14 },
    { id: 'dev', name: 'Desarrollo', start: 0.16, len: 0.56, byGroup: true },
    { id: 'qa', name: 'Pruebas', start: 0.62, len: 0.18 },
    { id: 'fix', name: 'Correcciones', start: 0.76, len: 0.1 },
    { id: 'train', name: 'Capacitación', start: 0.86, len: 0.08 },
    { id: 'deploy', name: 'Despliegue', start: 0.92, len: 0.08 }
  ];

  // Etapas del flujo de trabajo (configurables por empresa en empresas/<id>.json → "etapas").
  var workflow = [
    'Primer contacto', 'Registro del interesado', 'Visita técnica', 'Levantamiento de medidas', 'Diseño preliminar en SketchUp',
    'Revisión del cliente', 'Observaciones y modificaciones', 'Cotización', 'Aprobación del diseño', 'Contrato y anticipo',
    'Preparación de materiales', 'Despiece y planificación de cortes', 'Orden de fabricación', 'Corte', 'Canteado', 'Perforado',
    'Armado', 'Control de calidad', 'Transporte', 'Instalación', 'Entrega y conformidad', 'Garantía y posventa'
  ];
  // Módulo que respalda cada etapa (para resaltar en el diagrama).
  var workflowModules = [6, 4, 7, 9, 12, 13, 14, 10, 16, 11, 19, 22, 23, 24, 24, 24, 24, 24, 27, 27, 28, 29];

  var all = modules.concat(premium);
  function byId(id) { id = Number(id); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var api = {
    groups: groups, modules: modules, premium: premium, all: all, integrations: integrations, independence: independence,
    packages: packages, hostingTiers: hostingTiers, paymentSchemes: paymentSchemes,
    scheduleCurve: scheduleCurve, schedulePhases: schedulePhases, workflow: workflow, workflowModules: workflowModules,
    byId: byId, pad: pad, range: range,
    MAIN_IDS: modules.map(function (m) { return m.id; }),
    PREMIUM_IDS: premium.map(function (m) { return m.id; })
  };
  g.MP = g.MP || {};
  g.MP.catalog = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

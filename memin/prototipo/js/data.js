/* MEMIN ONLINE — Datos de demostración.
   TODO lo que hay aquí es ficticio: productos, precios, sucursales, clientes y pedidos sirven solo para la demostración
   y no son información oficial de MEMIN. Si se cambia la estructura, subir DATA_VERSION en store.js. */
(function (g) {
  var IMG = '../recursos/productos/';

  var categories = [
    { id: 'bubble-tea', name: 'Bubble Tea', desc: 'Té con perlas de tapioca o perlas explosivas.', order: 1, active: true },
    { id: 'fruit-tea', name: 'Fruit Tea', desc: 'Té frutal, fresco y ligero.', order: 2, active: true },
    { id: 'milk-tea', name: 'Milk Tea', desc: 'Té con leche cremoso.', order: 3, active: true },
    { id: 'especiales', name: 'Bebidas especiales', desc: 'Creaciones de la casa.', order: 4, active: true },
    { id: 'calientes', name: 'Bebidas calientes', desc: 'Para los días fríos de Oruro.', order: 5, active: true },
    { id: 'rolls', name: 'Rolls', desc: 'Rollos dulces horneados.', order: 6, active: true },
    { id: 'mochis', name: 'Mochis', desc: 'Pastelitos de arroz rellenos.', order: 7, active: true },
    { id: 'postres', name: 'Postres', desc: 'El final perfecto.', order: 8, active: true },
    { id: 'combos', name: 'Combos', desc: 'Bebida + antojo a mejor precio.', order: 9, active: true },
    { id: 'promociones', name: 'Promociones', desc: 'Productos con promoción vigente.', order: 10, active: true, virtual: true }
  ];
  categories.forEach(function (c) { c.img = IMG + 'categorias/' + c.id + '.svg'; });

  // Grupos de opciones reutilizables. type: single (una opción) | multi (varias). required: obligatoria.
  var optionGroups = {
    size: { id: 'size', name: 'Tamaño', type: 'single', required: true, choices: [{ id: 'm', label: 'Mediano 500 ml', price: 0 }, { id: 'g', label: 'Grande 700 ml', price: 4 }] },
    sizeHot: { id: 'sizeHot', name: 'Tamaño', type: 'single', required: true, choices: [{ id: 'm', label: 'Taza 350 ml', price: 0 }, { id: 'g', label: 'Taza 450 ml', price: 3 }] },
    flavorBT: { id: 'flavorBT', name: 'Sabor', type: 'single', required: true, choices: [{ id: 'maracuya', label: 'Maracuyá', price: 0 }, { id: 'fresa', label: 'Fresa', price: 0 }, { id: 'mango', label: 'Mango', price: 0 }, { id: 'lychee', label: 'Lychee', price: 0 }, { id: 'durazno', label: 'Durazno', price: 0 }] },
    sugar: { id: 'sugar', name: 'Nivel de azúcar', type: 'single', required: true, choices: [{ id: '0', label: '0%', price: 0 }, { id: '25', label: '25%', price: 0 }, { id: '50', label: '50%', price: 0 }, { id: '75', label: '75%', price: 0 }, { id: '100', label: '100%', price: 0 }], def: '50' },
    ice: { id: 'ice', name: 'Hielo', type: 'single', required: true, choices: [{ id: 'sin', label: 'Sin hielo', price: 0 }, { id: 'poco', label: 'Poco hielo', price: 0 }, { id: 'normal', label: 'Normal', price: 0 }, { id: 'extra', label: 'Extra hielo', price: 0 }], def: 'normal' },
    milk: { id: 'milk', name: 'Tipo de leche', type: 'single', required: true, choices: [{ id: 'entera', label: 'Entera', price: 0 }, { id: 'deslactosada', label: 'Deslactosada', price: 0 }, { id: 'almendra', label: 'Almendra', price: 3 }, { id: 'avena', label: 'Avena', price: 3 }], def: 'entera' },
    pearls: { id: 'pearls', name: 'Tipo de perlas', type: 'single', required: true, choices: [{ id: 'tapioca', label: 'Tapioca clásica', price: 0 }, { id: 'pop-fresa', label: 'Explosivas de fresa', price: 0 }, { id: 'pop-maracuya', label: 'Explosivas de maracuyá', price: 0 }, { id: 'pop-mango', label: 'Explosivas de mango', price: 0 }, { id: 'pop-lychee', label: 'Explosivas de lychee', price: 0 }, { id: 'sin', label: 'Sin perlas', price: 0 }] },
    toppings: { id: 'toppings', name: 'Toppings y complementos', type: 'multi', required: false, max: 3, choices: [{ id: 'x-tapioca', label: 'Tapioca extra', price: 3 }, { id: 'x-pop', label: 'Perlas explosivas extra', price: 4 }, { id: 'jelly', label: 'Jelly de frutas', price: 3 }, { id: 'crema', label: 'Crema batida', price: 4 }, { id: 'cheese', label: 'Cheese foam', price: 5 }, { id: 'pudin', label: 'Pudín de huevo', price: 4 }] },
    rollSauce: { id: 'rollSauce', name: 'Extras', type: 'multi', required: false, max: 2, choices: [{ id: 'choco', label: 'Salsa de chocolate', price: 2 }, { id: 'dulce', label: 'Dulce de leche', price: 2 }, { id: 'helado', label: 'Bola de helado', price: 5 }] },
    warm: { id: 'warm', name: 'Temperatura', type: 'single', required: true, choices: [{ id: 'tibio', label: 'Tibio', price: 0 }, { id: 'ambiente', label: 'Ambiente', price: 0 }], def: 'tibio' },
    mochiBox: { id: 'mochiBox', name: 'Sabores de tu caja', type: 'multi', required: true, min: 1, max: 3, choices: [{ id: 'fresa', label: 'Fresa', price: 0 }, { id: 'matcha', label: 'Matcha', price: 0 }, { id: 'mango', label: 'Mango', price: 0 }, { id: 'oreo', label: 'Oreo', price: 0 }] },
    comboDrink1: { id: 'comboDrink1', name: 'Bubble Tea 1', type: 'single', required: true, choices: [{ id: 'maracuya', label: 'Maracuyá', price: 0 }, { id: 'fresa', label: 'Fresa', price: 0 }, { id: 'taro', label: 'Taro', price: 2 }, { id: 'galaxia', label: 'Galaxia', price: 5 }] },
    comboDrink2: { id: 'comboDrink2', name: 'Bubble Tea 2', type: 'single', required: true, choices: [{ id: 'maracuya', label: 'Maracuyá', price: 0 }, { id: 'fresa', label: 'Fresa', price: 0 }, { id: 'taro', label: 'Taro', price: 2 }, { id: 'galaxia', label: 'Galaxia', price: 5 }] },
    comboRoll: { id: 'comboRoll', name: 'Roll', type: 'single', required: true, choices: [{ id: 'oreo', label: 'Oreo', price: 0 }, { id: 'canela', label: 'Canela', price: 0 }, { id: 'nutella', label: 'Nutella', price: 1 }] },
    comboMochi: { id: 'comboMochi', name: 'Mochi', type: 'single', required: true, choices: [{ id: 'fresa', label: 'Fresa', price: 0 }, { id: 'matcha', label: 'Matcha', price: 0 }] },
    comboAmigos: { id: 'comboAmigos', name: 'Sabores (elige hasta 4)', type: 'multi', required: true, min: 1, max: 4, choices: [{ id: 'maracuya', label: 'Maracuyá', price: 0 }, { id: 'fresa', label: 'Fresa', price: 0 }, { id: 'taro', label: 'Taro', price: 0 }, { id: 'clasico', label: 'Milk Tea clásico', price: 0 }, { id: 'durazno', label: 'Durazno', price: 0 }] }
  };

  var ALL = ['b1', 'b2', 'b3'];
  function P(id, cat, name, desc, price, groups, extra) {
    return Object.assign({
      id: id, category: cat, name: name, desc: desc, price: price, img: IMG + id + '.svg',
      groups: groups, tags: [], active: true, soldOut: false, featured: false, isNew: false,
      branches: ALL.slice(), related: [], discount: null
    }, extra || {});
  }
  var drinkCold = ['size', 'sugar', 'ice', 'pearls', 'toppings'];
  var products = [
    P('bt-maracuya', 'bubble-tea', 'Bubble Tea de Maracuyá', 'Té verde con maracuyá natural y perlas explosivas de maracuyá. Ácido, dulce y muy refrescante.', 18, drinkCold, { featured: true, tags: ['Popular'], related: ['bt-fresa', 'rl-oreo', 'mc-fresa'] }),
    P('bt-fresa', 'bubble-tea', 'Bubble Tea de Fresa', 'Té jazmín con pulpa de fresa y perlas explosivas de fresa.', 18, drinkCold, { tags: ['Popular'], related: ['bt-maracuya', 'mc-fresa'] }),
    P('bt-taro', 'bubble-tea', 'Taro Bubble Tea', 'Cremoso té de taro con leche y tapioca clásica.', 20, ['size', 'sugar', 'ice', 'milk', 'pearls', 'toppings'], { related: ['mt-clasico', 'rl-canela'] }),
    P('bt-brown-sugar', 'bubble-tea', 'Brown Sugar Boba', 'Leche fresca con tapioca caramelizada en azúcar morena.', 22, ['size', 'ice', 'milk', 'toppings'], { isNew: true, featured: true, tags: ['Nuevo'], related: ['bt-taro', 'rl-nutella'] }),
    P('ft-mango-pitahaya', 'fruit-tea', 'Fruit Tea Mango & Pitahaya', 'Capas de mango y pitahaya sobre té verde, con perlas explosivas de mango.', 19, drinkCold, { featured: true, tags: ['Vegano'], related: ['ft-durazno', 'mc-mango'] }),
    P('ft-durazno', 'fruit-tea', 'Fruit Tea de Durazno', 'Té negro con durazno y jelly de frutas.', 18, drinkCold, { related: ['ft-lychee'] }),
    P('ft-lychee', 'fruit-tea', 'Limonada de Lychee', 'Limonada con lychee y jelly de frutas. Sin té.', 17, ['size', 'sugar', 'ice', 'toppings'], { isNew: true, tags: ['Nuevo', 'Sin cafeína'], related: ['ft-durazno'] }),
    P('mt-clasico', 'milk-tea', 'Milk Tea Clásico', 'Té negro con leche y tapioca clásica. El original.', 17, ['size', 'sugar', 'ice', 'milk', 'pearls', 'toppings'], { tags: ['Clásico'], related: ['rl-canela', 'bt-brown-sugar'] }),
    P('mt-matcha', 'milk-tea', 'Matcha Milk Tea', 'Matcha batido con leche y tapioca.', 21, ['size', 'sugar', 'ice', 'milk', 'pearls', 'toppings'], { related: ['mc-matcha'] }),
    P('mt-thai', 'milk-tea', 'Thai Milk Tea', 'Té tailandés especiado con leche.', 20, ['size', 'sugar', 'ice', 'milk', 'pearls', 'toppings'], { branches: ['b1', 'b2'] }),
    P('es-galaxia', 'especiales', 'Galaxia Butterfly', 'Té de flor de guisante azul que cambia de color con limón. Más que bubble tea.', 24, drinkCold, { featured: true, isNew: true, tags: ['Nuevo', 'Cambia de color'], discount: { type: 'percent', value: 15 }, related: ['bt-maracuya', 'mc-box'] }),
    P('es-cheese-uva', 'especiales', 'Uva Cheese Foam', 'Té de uva con jelly y una capa de cheese foam salado.', 24, ['size', 'sugar', 'ice', 'toppings'], { branches: ['b1'], tags: ['Solo Parque de la Unión'] }),
    P('es-yogurt-frutilla', 'especiales', 'Yogurt Frutilla Explosiva', 'Batido de yogurt con frutilla y perlas explosivas de fresa.', 23, ['size', 'sugar', 'ice', 'pearls', 'toppings'], { related: ['bt-fresa'] }),
    P('hc-milk-tea', 'calientes', 'Milk Tea Caliente', 'Té negro con leche, servido caliente.', 16, ['sizeHot', 'sugar', 'milk'], { branches: ['b1', 'b2'] }),
    P('hc-taro', 'calientes', 'Chocolate Taro', 'Chocolate caliente con taro.', 17, ['sizeHot', 'sugar', 'milk'], { branches: ['b1', 'b2'] }),
    P('hc-matcha-latte', 'calientes', 'Matcha Latte', 'Matcha ceremonial con leche vaporizada.', 18, ['sizeHot', 'sugar', 'milk'], { branches: ['b1', 'b2'] }),
    P('rl-oreo', 'rolls', 'Roll de Oreo', 'Roll horneado relleno de crema y galleta Oreo.', 15, ['warm', 'rollSauce'], { featured: true, tags: ['Popular'], related: ['bt-maracuya', 'rl-nutella'] }),
    P('rl-canela', 'rolls', 'Roll de Canela', 'Clásico roll de canela con glaseado.', 13, ['warm', 'rollSauce'], { related: ['mt-clasico'] }),
    P('rl-nutella', 'rolls', 'Roll de Nutella', 'Roll relleno de Nutella.', 16, ['warm', 'rollSauce'], { related: ['bt-brown-sugar'] }),
    P('mc-fresa', 'mochis', 'Mochi de Fresa', 'Mochi relleno de crema y fresa.', 10, [], { related: ['bt-fresa'] }),
    P('mc-matcha', 'mochis', 'Mochi de Matcha', 'Mochi de matcha con crema.', 10, [], { related: ['mt-matcha'] }),
    P('mc-mango', 'mochis', 'Mochi de Mango', 'Mochi relleno de mango.', 10, [], { soldOut: true }),
    P('mc-box', 'mochis', 'Mochi Box x4', 'Caja de 4 mochis. Elige hasta 3 sabores.', 36, ['mochiBox'], { tags: ['Para compartir'] }),
    P('ps-cheesecake-maracuya', 'postres', 'Cheesecake de Maracuyá', 'Porción de cheesecake con coulis de maracuyá.', 18, [], { branches: ['b1', 'b2'] }),
    P('ps-brownie', 'postres', 'Brownie con helado', 'Brownie tibio con una bola de helado de vainilla.', 16, [], {}),
    P('cb-duo', 'combos', 'Combo Dúo', '2 Bubble Tea medianos + 1 Roll. Ideal para compartir.', 45, ['comboDrink1', 'comboDrink2', 'comboRoll'], { featured: true, tags: ['Combo', 'Ahorra 6 Bs'], related: ['cb-amigos'] }),
    P('cb-antojo', 'combos', 'Combo Antojo', '1 Bubble Tea mediano + 1 Mochi.', 25, ['comboDrink1', 'comboMochi'], { tags: ['Combo'] }),
    P('cb-amigos', 'combos', 'Combo Amigos', '4 bebidas medianas + 2 Rolls de canela.', 95, ['comboAmigos'], { tags: ['Combo', 'Para grupos'], branches: ['b1', 'b2'] })
  ];

  var branches = [
    {
      id: 'b1', name: 'Parque de la Unión', address: 'Frente al Parque de la Unión Nacional, Oruro (dirección de demostración)',
      phone: '+591 70000011', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Parque+de+la+Union+Nacional+Oruro',
      hours: { 0: ['14:00', '22:00'], 1: ['10:00', '21:30'], 2: ['10:00', '21:30'], 3: ['10:00', '21:30'], 4: ['10:00', '21:30'], 5: ['10:00', '22:30'], 6: ['10:00', '22:30'] },
      modes: { pickup: true, delivery: true }, deliveryFee: 8, minOrder: 20, prepMin: 15, deliveryMin: 35,
      paused: false, closed: false, managerName: 'Lucía Quispe', managerWa: '+591 70000012', notifyManager: true, active: true
    },
    {
      id: 'b2', name: 'Centro · Plaza 10 de Febrero', address: 'Cerca de la Plaza 10 de Febrero, Oruro (dirección de demostración)',
      phone: '+591 70000021', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Plaza+10+de+Febrero+Oruro',
      hours: { 0: ['15:00', '21:00'], 1: ['09:00', '22:00'], 2: ['09:00', '22:00'], 3: ['09:00', '22:00'], 4: ['09:00', '22:00'], 5: ['09:00', '22:00'], 6: ['10:00', '22:00'] },
      modes: { pickup: true, delivery: true }, deliveryFee: 7, minOrder: 15, prepMin: 12, deliveryMin: 30,
      paused: false, closed: false, managerName: 'Andrea Choque', managerWa: '+591 70000022', notifyManager: true, active: true
    },
    {
      id: 'b3', name: 'Av. 6 de Agosto', address: 'Av. 6 de Agosto, Oruro (dirección de demostración)',
      phone: '+591 70000031', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Avenida+6+de+Agosto+Oruro',
      hours: { 0: null, 1: ['14:00', '22:00'], 2: ['14:00', '22:00'], 3: ['14:00', '22:00'], 4: ['14:00', '22:00'], 5: ['14:00', '23:00'], 6: ['14:00', '23:00'] },
      modes: { pickup: true, delivery: false }, deliveryFee: 0, minOrder: 15, prepMin: 15, deliveryMin: 0,
      paused: true, closed: false, managerName: 'Marco Mamani', managerWa: '+591 70000032', notifyManager: true, active: true
    }
  ];

  var users = [
    { id: 'u1', name: 'Carla Mendoza', email: 'admin@memin.demo', role: 'admin', branchId: null, active: true },
    { id: 'u2', name: 'Lucía Quispe', email: 'lucia@memin.demo', role: 'manager', branchId: 'b1', active: true },
    { id: 'u3', name: 'Diego Flores', email: 'diego@memin.demo', role: 'staff', branchId: 'b1', active: true },
    { id: 'u4', name: 'Andrea Choque', email: 'andrea@memin.demo', role: 'manager', branchId: 'b2', active: true }
  ];

  function iso(d) { return new Date(d).toISOString(); }
  function day(now, offset) { var d = new Date(now); d.setDate(d.getDate() + offset); return d; }

  function promotions(now) {
    return [
      { id: 'pr1', name: '2x1 en Fruit Tea', desc: 'Lleva 2 Fruit Tea y paga 1. Se descuenta el de menor precio.', type: '2x1', target: { category: 'fruit-tea' }, minOrder: 0, from: iso(day(now, -6)), to: iso(day(now, 24)), branches: ['b1', 'b2'], active: true, color: 'peach' },
      { id: 'pr2', name: 'Galaxia -15%', desc: 'Nuestra bebida que cambia de color con 15% de descuento.', type: 'percent', value: 15, target: { product: 'es-galaxia' }, minOrder: 0, from: iso(day(now, -3)), to: iso(day(now, 14)), branches: ['b1', 'b2', 'b3'], active: true, color: 'blue' },
      { id: 'pr3', name: '5 Bs menos en Mochi Box', desc: 'Descuento fijo de 5 Bs en la caja de 4 mochis.', type: 'fixed', value: 5, target: { product: 'mc-box' }, minOrder: 0, from: iso(day(now, -10)), to: iso(day(now, 10)), branches: ['b1', 'b2', 'b3'], active: true, color: 'pink' },
      { id: 'pr4', name: 'Promo de verano 2025', desc: 'Promoción vencida (ejemplo de historial).', type: 'percent', value: 20, target: { category: 'bubble-tea' }, minOrder: 0, from: iso(day(now, -300)), to: iso(day(now, -250)), branches: ['b1', 'b2', 'b3'], active: false, color: 'peach' }
    ];
  }
  function coupons(now) {
    return [
      { code: 'BIENVENIDO10', desc: '10% de descuento en tu primer pedido online', type: 'percent', value: 10, minOrder: 30, from: iso(day(now, -30)), to: iso(day(now, 60)), branches: ['b1', 'b2', 'b3'], maxUses: 300, uses: 41, active: true },
      { code: 'MEMIN5', desc: '5 Bs de descuento en pedidos desde 25 Bs', type: 'fixed', value: 5, minOrder: 25, from: iso(day(now, -15)), to: iso(day(now, 30)), branches: ['b1', 'b2', 'b3'], maxUses: 200, uses: 17, active: true },
      { code: 'ENVIOGRATIS', desc: 'Delivery gratis en pedidos desde 40 Bs', type: 'shipping', value: 0, minOrder: 40, from: iso(day(now, -5)), to: iso(day(now, 20)), branches: ['b1', 'b2'], maxUses: 100, uses: 9, active: true },
      { code: 'VERANO25', desc: 'Cupón vencido (ejemplo)', type: 'percent', value: 20, minOrder: 0, from: iso(day(now, -300)), to: iso(day(now, -250)), branches: ['b1', 'b2', 'b3'], maxUses: 50, uses: 50, active: false }
    ];
  }

  var settings = {
    businessName: 'MEMIN',
    tagline: 'Más que bubble tea',
    city: 'Oruro, Bolivia',
    whatsapp: '+591 63911132',
    email: 'pedidos@memin.demo',
    instagram: 'https://www.instagram.com/memin.bo/',
    tiktok: 'https://www.tiktok.com/@meminpoppings',
    demoForceOpen: true,
    paused: false,
    prepDefault: 15,
    banners: [
      { id: 'bn1', eyebrow: 'Nuevo', title: 'Galaxia Butterfly', text: 'La bebida que cambia de color. Ahora con 15% de descuento.', cta: 'Pedir ahora', link: 'producto.html?id=es-galaxia', img: '../recursos/productos/es-galaxia.svg', theme: 'blue', active: true },
      { id: 'bn2', eyebrow: 'Promo', title: '2x1 en Fruit Tea', text: 'Lleva dos y paga uno en Parque de la Unión y Centro.', cta: 'Ver Fruit Tea', link: 'menu.html?cat=fruit-tea', img: '../recursos/productos/ft-mango-pitahaya.svg', theme: 'peach', active: true },
      { id: 'bn3', eyebrow: 'Perlas explosivas', title: 'Arma tu bubble tea', text: 'Elige tamaño, azúcar, hielo, perlas y toppings.', cta: 'Personalizar', link: 'producto.html?id=bt-maracuya', img: '../recursos/productos/bt-maracuya.svg', theme: 'pink', active: true }
    ],
    crossSell: [
      { id: 'cs1', when: { category: 'bubble-tea' }, suggest: 'rl-oreo', text: 'Acompaña tu Bubble Tea con un Roll de Oreo', active: true },
      { id: 'cs2', when: { category: 'fruit-tea' }, suggest: 'mc-fresa', text: 'Agrega un Mochi a tu pedido', active: true },
      { id: 'cs3', when: { category: 'milk-tea' }, suggest: 'rl-canela', text: 'Un Roll de Canela va perfecto con tu Milk Tea', active: true },
      { id: 'cs4', when: { category: 'especiales' }, suggest: 'cb-duo', text: 'Convierte tu bebida en un combo', active: true },
      { id: 'cs5', when: { category: 'rolls' }, suggest: 'bt-maracuya', text: 'Añade un Bubble Tea con perlas explosivas', active: true }
    ],
    pagosya: { env: 'sandbox', plan: 'comision', apiKey: 'sk_test_demo_••••••••', webhookUrl: 'https://api.memin.demo/webhooks/pagosya', webhookSecret: 'whsec_demo_••••', expirationMin: 5, commissionPct: 1 },
    waConfig: { provider: 'WhatsApp Business Cloud API (Meta)', sender: '+591 63911132', adminName: 'Administración MEMIN', adminWa: '+591 70000001', notifyAdmin: true, enabled: true },
    mail: { provider: 'SMTP / correo transaccional', from: 'MEMIN <pedidos@memin.demo>', adminEmails: 'admin@memin.demo', enabled: true, spf: 'pendiente', dkim: 'pendiente', dmarc: 'pendiente' },
    modules: { waClients: false },
    clientEvents: {
      email: { registered: true, paid: true, received: true, preparing: true, ready: true, on_the_way: true, delivered: true, cancelled: true },
      wa: { registered: false, paid: true, received: false, preparing: false, ready: true, on_the_way: true, delivered: false, cancelled: false }
    },
    adminEvents: { newOrder: true, paymentIssue: true, cancelled: true, notifError: true },
    simulateFailures: false,
    templates: {
      waStaff: '*NUEVO PEDIDO CONFIRMADO*\n\nPedido: #{{numero_pedido}}\nCliente: {{nombre_cliente}}\nTeléfono: {{telefono_cliente}}\nSucursal: {{sucursal}}\nModalidad: {{modalidad_entrega}}{{direccion_entrega}}\n\nProductos:\n{{productos}}\n\nTotal: {{total}}\n{{estado_pago}}\n\nVer pedido:\n{{enlace_administracion}}',
      waClient: 'Hola {{nombre_cliente}}, tu pedido #{{numero_pedido}} de MEMIN cambió de estado: *{{estado_pedido}}*.\nTiempo estimado: {{tiempo_estimado}}.\nSigue tu pedido aquí: {{enlace_seguimiento}}'
    },
    faq: [
      ['¿Necesito crear una cuenta para pedir?', 'No. Solo indicas tu nombre y tu WhatsApp. El correo es opcional.'],
      ['¿Cómo pago?', 'Con un QR generado por el monto exacto de tu pedido. Lo escaneas desde la app de tu banco y la confirmación es automática.'],
      ['¿Hacen delivery?', 'Sí, en las sucursales que tienen delivery habilitado. La tarifa se muestra antes de pagar.'],
      ['¿Puedo personalizar mi bebida?', 'Sí: tamaño, nivel de azúcar, hielo, tipo de leche, perlas y toppings.'],
      ['¿Cómo sé en qué estado está mi pedido?', 'Recibes un enlace de seguimiento y, si dejas tu correo, te avisamos de cada cambio.']
    ]
  };

  var FIRST = ['María', 'José', 'Valeria', 'Luis', 'Camila', 'Diego', 'Fernanda', 'Jorge', 'Daniela', 'Andrés', 'Gabriela', 'Rodrigo', 'Paola', 'Sergio', 'Natalia', 'Bruno', 'Alejandra', 'Mauricio', 'Carolina', 'Iván', 'Ximena', 'Ricardo', 'Mariana', 'Franco'];
  var LAST = ['Gutiérrez', 'Mamani', 'Rojas', 'Vargas', 'Quispe', 'Flores', 'Choque', 'Torrez', 'Méndez', 'Arce', 'Salazar', 'Pérez', 'Condori', 'Romero', 'Aguilar', 'Ríos'];

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // Genera clientes, pedidos e historial de los últimos 30 días (todo ficticio)
  function history(now, priceLine) {
    var r = rng(20261204);
    var pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var customers = FIRST.map(function (f, i) {
      var name = f + ' ' + LAST[i % LAST.length];
      var phone = '+591 7' + String(1000000 + Math.floor(r() * 8999999)).slice(0, 7);
      var mail = r() < 0.6 ? (f.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '.' + LAST[i % LAST.length].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@correo.demo') : '';
      return { id: 'c' + (i + 1), name: name, phone: phone, email: mail, createdAt: null };
    });
    var popular = ['bt-maracuya', 'bt-maracuya', 'bt-fresa', 'bt-fresa', 'mt-clasico', 'bt-taro', 'ft-mango-pitahaya', 'es-galaxia', 'bt-brown-sugar', 'rl-oreo', 'rl-oreo', 'mc-fresa', 'mt-matcha', 'ft-durazno', 'cb-duo', 'rl-canela', 'es-yogurt-frutilla', 'hc-milk-tea', 'ps-brownie', 'mc-box', 'ft-lychee', 'cb-antojo'];
    var orders = [];
    var n = 0;
    var sources = ['instagram', 'instagram', 'tiktok', 'directo', 'whatsapp', 'instagram', 'tiktok', 'google'];
    for (var d = -30; d <= 0; d++) {
      var base = day(now, d);
      var dow = base.getDay();
      var count = d === 0 ? 7 : 3 + Math.floor(r() * 5) + (dow === 5 || dow === 6 ? 3 : 0);
      for (var k = 0; k < count; k++) {
        var created = new Date(base);
        if (d === 0) {
          var mins = 8 + k * 7 + Math.floor(r() * 5);
          created = new Date(now.getTime() - (70 - mins) * 60000);
          if (created > now) created = new Date(now.getTime() - 3 * 60000);
        } else {
          created.setHours(10 + Math.floor(r() * 11), Math.floor(r() * 60), 0, 0);
        }
        var branchId = r() < 0.55 ? 'b1' : (r() < 0.85 ? 'b2' : 'b3');
        var cust = pick(customers);
        var items = [];
        var lines = 1 + Math.floor(r() * 3);
        for (var l = 0; l < lines; l++) {
          var pid = pick(popular);
          if (items.some(function (it) { return it.productId === pid; })) continue;
          items.push(priceLine(pid, 1 + (r() < 0.2 ? 1 : 0), r));
        }
        var mode = r() < 0.45 && branchId !== 'b3' ? 'delivery' : 'pickup';
        n++;
        orders.push({ n: n, created: created, branchId: branchId, customerId: cust.id, items: items, mode: mode, source: pick(sources), today: d === 0, todayIndex: k, cancelled: d !== 0 && r() < 0.04 });
      }
    }
    return { customers: customers, orders: orders };
  }

  g.MEMIN_DATA = {
    categories: categories,
    optionGroups: optionGroups,
    products: products,
    branches: branches,
    users: users,
    settings: settings,
    promotions: promotions,
    coupons: coupons,
    history: history,
    rng: rng
  };
})(typeof window !== 'undefined' ? window : globalThis);

# Muebles Studio — cotización y prototipo (Amicornios Soft)

Propuesta comercial interactiva genérica (COT-MUE-001) y prototipo funcional de una plataforma modular para fabricantes de muebles de melamina a medida. Usa una empresa de ejemplo («Muebles Ejemplo») para poder presentarla a distintas empresas. Es HTML, CSS y JS sin compilación.

## Ejecutar

```bash
node tests/serve.js          # http://localhost:5190
```

Sirve con cualquier servidor estático. También se puede abrir con doble clic (`file://`): en ese caso usa los datos de la empresa de ejemplo incluidos en `config.js` y el visor 3D empaquetado `js/viewer3d.bundle.js`.

| Página | URL |
|---|---|
| Portada | http://localhost:5190/index.html |
| Cotización interactiva | http://localhost:5190/cotizacion.html?empresa=ejemplo |
| Prototipo funcional | http://localhost:5190/prototipo.html?empresa=ejemplo |
| Web pública simulada | http://localhost:5190/prototipo.html?empresa=ejemplo#/web |
| Portal del cliente | http://localhost:5190/prototipo.html?empresa=ejemplo#/portal/resumen |

`empresas/index.json` lista solo la empresa de ejemplo (`empresas/ejemplo.json`), así que el selector de empresa no se muestra. `empresas/demo.json` queda como plantilla para pruebas.

## Agregar una empresa

1. Copia `empresas/demo.json` como `empresas/<id>.json` y edita datos, colores, logo, condiciones y precios. Solo hace falta lo que cambia; el resto toma los valores de `config.js`.
2. Agrégala a `empresas/index.json`. Con dos o más empresas aparece el selector en la portada y la cotización.
3. Ábrela con `?empresa=<id>`.

## Tipo de cambio

El tipo de cambio referencial (1 USD = X Bs) está en `empresas/ejemplo.json` → `"moneda": { "tipoCambio": 12 }`. Valor por defecto en `config.js` (`DEFAULTS.moneda.tipoCambio`).

## Cambiar precios

- Precio base de cada módulo: `js/modules.js`. La suma de los 32 principales debe dar 34.500 Bs; `tests/engine.test.js` lo comprueba.
- Precio por empresa: campo `"precios": { "<id del módulo>": <Bs> }` en `empresas/<id>.json`.
- Descuentos, hosting y formas de pago: `config.js` (valores por defecto) o el JSON de la empresa.

## Modelos 3D

- Los modelos incluidos (oficina, escritorio, estantería, archivador, recepción, mesa, ropero, cocina, rack…) se generan por código en `js/furniture.js` (`MODELS`). Las texturas de melamina se definen en el mismo archivo.
- Un modelo `.glb` o `.gltf` exportado de SketchUp u otra herramienta se importa desde el visualizador (botón «Importar GLB/glTF»). Se guarda en IndexedDB del navegador y cada malla con nombre queda como componente seleccionable.
- Para agregar un modelo fijo, añade una entrada a `MODELS` en `js/furniture.js`.
- Tras cambiar `js/viewer3d.js` o `js/furniture.js`, regenera el visor para `file://`: `node herramientas/empaquetar-visor.js <ruta a esbuild>`.
- Si cambias `empresas/ejemplo.json`, copia el mismo contenido en `EMBEDDED` de `config.js` (`tests/engine.test.js` avisa si difieren). Sin esa copia, al abrir con doble clic (`file://`) se verían los datos anteriores.

## Pruebas

```bash
node tests/engine.test.js   # motor: precios, paquetes, dependencias, pagos, hosting, cortes
node tests/smoke.js         # 200 vistas en escritorio, tableta y celular: errores y desbordes
node tests/flows.js         # 32 flujos funcionales en Chrome headless (CDP)
```

`smoke.js` y `flows.js` necesitan Chrome o Edge instalados.

## Datos y límites del prototipo

- Los datos del prototipo son de demostración y están marcados como tales. No hay fotos ni datos reales de ninguna empresa.
- Todo se guarda en el navegador: localStorage (`mp:<empresa>:*`) e IndexedDB (archivos). «Restablecer datos de demostración» en el prototipo vuelve al estado inicial.
- Los roles son simulados; no hay autenticación real.
- Pagos, WhatsApp, correo y notificaciones externas son simulados. No se envía nada ni se usan credenciales.
- Los módulos premium 33–41 indican en su página si son funcionales o conceptuales. El configurador paramétrico (37) y la comparación de algoritmos de corte (39) funcionan de verdad.

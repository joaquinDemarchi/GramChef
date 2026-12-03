# GramChef

Escalado de recetas por peso (gramos) + costos. HTML, CSS y JavaScript sin dependencias ni paso de build: se abre `index.html` directamente en el navegador.

## Estructura

```
index.html            Estructura de la página y carga de CSS/JS
manifest.webmanifest  Datos de la PWA (nombre, colores, íconos)
sw.js                 Service worker: la app funciona sin conexión
icons/                Íconos de la app (icon.svg es el original; los PNG salen de ahí)
css/
  variables.css       Paleta y tokens (tema claro y oscuro)
  base.css            Reset, tipografía, header, layout, footer
  components.css      Modal, toast, pantalla de carga, configuración, badge de sync
  home.css            Portada: hero, buscador, chips, tarjetas, botón flotante
  recipe.css          Detalle de receta: panel de escalado y tabla de ingredientes
  editor.css          Editor de recetas, ingredientes y etiquetas
  responsive.css      Ajustes para móvil
js/
  config.js           Constantes y URL del Apps Script
  ui.js               Modal, toast, esc(), fmt(), tema
  catalog.js          Catálogo de ingredientes/marcas y lista desplegable del editor
  storage.js          Datos (localStorage + sincronización con Google Sheets)
  router.js           Estado de navegación, go(), render(), drag & drop
  views/config.js     Pantallas de carga y de conexión
  views/home.js       Listado de recetas
  views/recipe.js     Detalle y escalado
  views/editor.js     Crear / editar / duplicar / eliminar
  views/ingredients.js  Sección Ingredientes y marcas (precios, renombrar, quitar)
  main.js             Arranque de la app
```

Los scripts son clásicos (no módulos ES) y comparten variables globales, porque el HTML usa `onclick="..."`. El orden de los `<script defer>` en `index.html` importa: `main.js` va último.

## Sincronización con Google Sheets

- La hoja se conecta con un Apps Script publicado como App web (Extensiones → Apps Script dentro de la hoja). La URL se pega en ⚙️ y se guarda en cada dispositivo.
- **Conectar mezcla, no reemplaza:** se juntan las recetas del dispositivo con las de la hoja; si una receta está en los dos, queda la versión guardada más recientemente. Antes se guarda una copia automática en `gramchef_backup`.
- **Cambios pendientes:** todo cambio que la hoja no confirmó queda en `gramchef_pending` y se reenvía al abrir la app; al descargar la hoja no se pisa lo pendiente.
- **Respaldo:** ⚙️ → Descargar respaldo (archivo `.json`) / Restaurar respaldo (suma, no borra).

## Sin conexión

`sw.js` guarda los archivos de la app en el dispositivo. Con conexión siempre busca la versión nueva primero (así llegan las actualizaciones); sin conexión usa la copia guardada. **Si agregás un archivo nuevo a la app, sumalo a `APP_FILES` en `sw.js`.**

## Ingredientes y marcas

El editor sugiere ingredientes y marcas a partir de lo que ya cargaste en tus recetas (y de la pestaña `ingredients` de la hoja, si el script la envía). Al elegir uno se completa el precio por kilo con el último usado para ese ingrediente y marca. La marca es opcional y se guarda dentro de `ingredientsJSON` (campo `brand`).

# GramChef

Escalado de recetas por peso (gramos) + costos. HTML, CSS y JavaScript sin dependencias ni paso de build: se abre `index.html` directamente en el navegador.

## Estructura

```
index.html            Estructura de la página y carga de CSS/JS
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
  storage.js          Datos (localStorage + sincronización con Google Sheets)
  router.js           Estado de navegación, go(), render(), drag & drop
  views/config.js     Pantallas de carga y de conexión
  views/home.js       Listado de recetas
  views/recipe.js     Detalle y escalado
  views/editor.js     Crear / editar / duplicar / eliminar
  main.js             Arranque de la app
```

Los scripts son clásicos (no módulos ES) y comparten variables globales, porque el HTML usa `onclick="..."`. El orden de los `<script defer>` en `index.html` importa: `main.js` va último.

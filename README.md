# Parolia

Versión para navegador de Parolia, hecha con Unreal Engine. Se juega desde [Parologames](https://parologames.onrender.com).

Necesita Chrome o Edge en un ordenador, o en un móvil reciente (con controles táctiles). Aquí solo están los archivos que carga la página, no el proyecto.

## Al volver a exportar el juego

Conserva `parolia-web.js` y `parolia-movil.js`, y la línea `<script src="parolia-movil.js"></script>` de `index.html` (antes de `wasm-strings.js`), además de los ajustes `ue-mobile` = `allow` y `ue-profile-android` / `ue-profile-ios` = `fps=30`. Sin eso el juego deja de funcionar en móviles.

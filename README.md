# Web de Casa Glamour

- `web/` es el sitio terminado: súbelo tal cual a cualquier alojamiento estático.
- Precios, servicios y textos: `src/data.mjs`. Después, `npm run build`.
- Pruebas: `npm test`.
- Configura `404.html` como página de error y usa `mantenimiento.html` durante cambios.

Antes de publicar:
1. Completar los campos `[DATO]` de `aviso-legal.html` y `privacidad.html` y revisarlos con una asesoría (los textos están en `build.mjs`).
2. Confirmar que hay permiso de las clientas que salen en `src/fotos/`.
3. Activar el dominio `casaglamour01.com` o cambiar `site.url` en `src/data.mjs`.

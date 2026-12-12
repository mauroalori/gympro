# GymPro

La app se usa como página de claude.ai con base de datos (artifact `fb67a42e-c861-48d0-9bd0-b80dc16acc21`).
Los datos viven ahí, no en el repo. Se leen y editan con las herramientas `db_*` del servidor de artifacts.

- Antes de proponer cambios de rutina o metas, leer `perfil/contexto` (molestias, movilidad, deporte, metas, cambios). Actualizarlo cuando aparezca algo nuevo.
- Colecciones: `exercises/{id}`, `routines/{id}`, `entries/{id}` (registros), `habits/{id}`, `daily/{fecha}` (dolor lumbar y hábitos), `meta/app` (rutina activa).
- `_o` en exercises/routines/habits es el orden de la lista.
- Toda escritura a un documento existente lleva `ifVersion` (leer antes).

Para cambiar la página: `npm run build` y publicar `dist/` (index.html + assets) con `publish_files` sobre ese slug.

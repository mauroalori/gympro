# GymPro

La app se usa como página de claude.ai con base de datos (artifact `fb67a42e-c861-48d0-9bd0-b80dc16acc21`, https://claude.ai/artifact/Y3aqna8dUzQ723WKN6dv88).
**Los datos viven ahí, no en el repo.** `src/seed.ts` es solo el historial de noviembre y está desactualizado: no lo uses para sugerir pesos. Lo que el usuario carga en el celular SÍ está en la base: leelo con las herramientas `db_*` del servidor de artifacts (`db_get`, `db_list`, `db_query`, `db_write`).

## Antes de armar una rutina o dar un consejo

1. `perfil/contexto`: molestias, movilidad, deporte, metas, ejercicios en prueba, cambios.
2. `diario`: cómo se sintió los últimos 14 días (un documento por fecha, `diario/AAAA-MM-DD`).
3. `entries`: registros recientes (`db_query` con `date >= ...`) y la rutina activa (`meta/app` → `routines/{id}`).
4. Strava (conector `mcp__Strava__*`), si está disponible: bici, caminatas y sesiones del reloj Amazfit, que pueden no estar cargadas en GymPro.

## Después de cada charla de gym: guardá el contexto

El usuario no quiere repetir cómo se siente en cada chat. Antes de terminar:

- Lo que cuente sobre cómo se sintió, dolor (lumbar 0–10), cansancio, técnica o asimetrías va a `diario/{fecha}` (merge; campos `tipo`, `resumen`, `sensaciones` [lista], `dolor_lumbar`, `fuentes`).
- Una consulta no es un entrenamiento: si solo preguntó, anotá `tipo: ["consulta"]`, no registres series.
- Molestias nuevas, metas, ejercicios que prueba o cambios de rutina van a `perfil/contexto` (leé su `version` y escribí con `ifVersion`).
- Los cambios de rutina se hacen en `routines/{id}` y `exercises/{id}`; la página se actualiza sola.

## Estructura de la base

- `exercises/{id}`, `routines/{id}`, `entries/{id}` (registros), `habits/{id}`, `daily/{fecha}` (dolor lumbar y hábitos que marca en la página), `meta/app` (rutina activa), `perfil/contexto`, `diario/{fecha}`.
- `_o` en exercises/routines/habits es el orden de la lista.
- Toda escritura a un documento existente lleva `ifVersion` (leer antes).

## Código

- Página: `npm run build` y publicar `dist/` (index.html + assets) con `publish_files` sobre ese slug.
- Reloj (Amazfit Bip 6): carpeta `watch/`, ver `watch/README.md`.

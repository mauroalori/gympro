# GymPro para Amazfit (Zepp OS)

App mínima para el reloj (probada para compilar con la Amazfit Bip 6: Zepp OS, API 4.2, pantalla 390×450):

- **Inicio:** los 5 días de la rutina; el que toca hoy está marcado con ▶.
- **Día:** los ejercicios con el peso y las repes sugeridas.
- **Ejercicio:** contador de series y, al tocar *Serie hecha*, descanso de 90 s: una vibración corta al minuto y una fuerte al terminar (*+30 s* y *Saltar*). Mantiene la pantalla prendida mientras estás en el ejercicio.

Los datos (rutina y sugerencias) van dentro de la app, en `page/data.js`. No se sincroniza solo: cuando cambie la rutina o quieras las sugerencias al día, se regenera y se reinstala.

## Actualizar los datos

1. Bajar `exercises`, `routines` y `entries` de la base de claude.ai a un `db.json` (`{ "exercises": [...], "routines": [...], "entries": [...] }`). Claude lo hace con `db_list`.
2. Desde la raíz del repo: `npx vite-node watch/scripts/gen-data.ts ruta/a/db.json`

## Instalar en el reloj (hace falta una compu con Node)

1. `npm i -g @zeppos/zeus-cli`
2. `zeus login` (con tu cuenta de Zepp)
3. En esta carpeta: `zeus preview`, elegir **Amazfit Bip 6**. Muestra un código QR.
4. En el celular, app Zepp: **Perfil → Ajustes → Acerca de**, tocar el logo de Zepp varias veces hasta que aparezca **Modo desarrollador**. Ahí, **Escanear** y apuntar al QR. La app se instala en el reloj.

`zeus build` genera el paquete `.zab` en `dist/` sin instalarlo.

# GymPro

App para registrar la rutina de gym día a día con **doble progresión**:

- **Aislamiento**: 6–15 repes. Cuando llegás a 15, la app te sugiere subir el peso y volver a 6.
- **Compuesto**: 8–12 repes. Cuando llegás a 12, te sugiere subir el peso y volver a 8.

Para subir de peso tienen que llegar al tope **al menos 2 series** con el peso más alto (o la única serie, si hiciste una sola con ese peso). Si la nota de la última vez dice mantener ("mantener", "seguir con este peso", "no subir"…), la sugerencia respeta la nota.

Los rangos y el salto de peso se pueden ajustar por ejercicio.

## Qué hace

- **Rutinas**: viene con "Rutina noviembre" (la de la planilla) y "Rutina anterior". Podés crear una **rutina desde cero**, vacía, y cargarle días y ejercicios a medida que los vas probando. Si elegís un ejercicio que ya existe, trae su historial.
- **Entrenar**: sugiere el día que toca según la rotación (Espalda → Pecho → Core → Piernas → Brazos). En cada ejercicio muestra la sugerencia de peso × repes y **solo las 2 últimas veces** que lo hiciste.
- **Para hoy**: al abrir un ejercicio ves la sugerencia, el **foco** técnico fijo del ejercicio y un resumen de las notas de las 2 últimas sesiones (lo que anotaste "para la próxima" y las notas que dicen qué hacer después).
- **Registro**: series con steppers de peso y repes, botón **MVC** (al fallo), nota por serie, notas finales y **📌 Para la próxima vez**. Se guarda solo, a medida que cargás.
- **Modo texto**: podés escribir como siempre (`50x10 MVC segunda 50x9 (nota) ultima 50x6 MVC`) y la app lo interpreta.
- **Timer de descanso** fijo de 90 s, con vibración al terminar.
- **Dolor lumbar (0–10)** por día con su gráfico, y una checklist de **movilidad y hábitos**.
- **Progreso**: gráfico de 1RM estimado y de peso tope, y el historial completo, que se puede editar.
- **Backup**: exportar e importar en JSON, y exportar todo como texto en tu formato.

Todo tu historial previo viene precargado y se puede consultar.

## Dónde se usa

La app se usa como página privada de claude.ai, con los datos en su base de datos (ver `CLAUDE.md`). Así Claude puede leer los registros y editar la rutina desde el chat.

**La versión de GitHub Pages está abandonada desde diciembre de 2026** y se quitó el workflow de deploy. Si la tenías instalada en el celular, desinstalala: sus datos quedaban solo en el teléfono y ya fueron migrados.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # tests del parser y la progresión
npm run build    # build de producción en dist/
```

Para publicar cambios en claude.ai: `npm run build` y subir `dist/` al artifact (ver `CLAUDE.md`). Fuera de claude.ai la app sigue funcionando con los datos en el navegador, útil para desarrollo local.

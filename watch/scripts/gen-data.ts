/**
 * Genera watch/page/data.js con la rutina activa y la sugerencia de cada ejercicio.
 * Uso: npx vite-node watch/scripts/gen-data.ts <db.json>
 * db.json: { exercises: [...], routines: [...], entries: [...] } bajado de la base de claude.ai.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { entriesFor, suggest } from '../../src/progression';
import type { AppState } from '../../src/types';

const src = process.argv[2];
if (!src) throw new Error('Falta la ruta a db.json');
const raw = JSON.parse(readFileSync(src, 'utf8'));
const strip = ({ _o, notice, version, updatedAt, ...rest }: any) => rest;
const byOrder = (a: any, b: any) => (a._o ?? 1e9) - (b._o ?? 1e9);
const state: AppState = {
  version: 2,
  exercises: [...raw.exercises].sort(byOrder).map(strip),
  routines: [...raw.routines].sort(byOrder).map(strip),
  activeRoutineId: raw.activeRoutineId ?? 'rutina-noviembre',
  entries: raw.entries.map(strip),
  habits: [],
  daily: {},
};
const routine = state.routines.find((r) => r.id === state.activeRoutineId) ?? state.routines[0];

// próximo día según la rotación (último día entrenado + 1)
const dated = state.entries.filter((e) => e.date && e.dayId && routine.days.some((d) => d.id === e.dayId)).sort((a, b) => a.seq - b.seq);
const last = dated[dated.length - 1];
const lastIdx = last ? routine.days.findIndex((d) => d.id === last.dayId) : -1;
const next = (lastIdx + 1) % routine.days.length;

const short = (s?: string, n = 140) => (s && s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s ?? '');
const days = routine.days.map((d) => ({
  name: d.name,
  ex: d.exerciseIds
    .map((id) => state.exercises.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => !!e)
    .map((ex) => {
      const s = suggest(ex, entriesFor(state.entries, ex.id));
      const target = s.weight !== undefined ? `${s.weight} kg × ${s.reps}` : s.reps !== undefined ? `× ${s.reps}` : '';
      return { name: ex.name.replace(/\s*\(.*?\)\s*/g, ' ').trim(), target, cue: short(ex.cue) };
    }),
}));

const today = new Date();
const generated = `${today.getDate()}/${today.getMonth() + 1}`;
const out = `// Generado por scripts/gen-data.ts — no editar a mano\nexport const DATA = ${JSON.stringify({ routine: routine.name, generated, next, days }, null, 1)}\n`;
writeFileSync(resolve(__dirname, '../page/data.js'), out);
console.log(`OK: ${days.length} días, próximo: ${days[next].name}`);

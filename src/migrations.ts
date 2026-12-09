import type { AppState } from './types';
import { FACE_PULLS_CUE, FACE_PULLS_RANGE, SOGA_CUE, SOGA_CUE_OLD } from './seed';

/**
 * Cambios de rutina para estados ya guardados en el teléfono (el seed solo se usa la primera vez).
 * Cada migración corre una sola vez por estado.
 */
const MIGRATIONS: { id: string; run: (s: AppState) => AppState }[] = [
  {
    // Hombros: face pulls en vez de vuelo frontal, press militar primero, tríceps con soga
    id: 'hombros-2026-12',
    run: (s) => {
      let exercises = s.exercises;
      if (!exercises.some((e) => e.id === 'face-pulls')) {
        exercises = [
          ...exercises,
          {
            id: 'face-pulls',
            name: 'Face pulls',
            type: 'aislamiento',
            repMin: FACE_PULLS_RANGE[0],
            repMax: FACE_PULLS_RANGE[1],
            increment: 2.5,
            cue: FACE_PULLS_CUE,
          },
        ];
      }
      // solo pisa el foco de la soga si no lo editaste
      exercises = exercises.map((e) =>
        e.id === 'triceps-en-polea-con-soga' && (e.cue ?? SOGA_CUE_OLD) === SOGA_CUE_OLD ? { ...e, cue: SOGA_CUE } : e
      );
      const hasSoga = exercises.some((e) => e.id === 'triceps-en-polea-con-soga');
      const routines = s.routines.map((r) =>
        r.id !== 'rutina-noviembre'
          ? r
          : {
              ...r,
              days: r.days.map((d) => {
                if (d.id !== 'nov-brazos') return d;
                let ids = d.exerciseIds.map((id) =>
                  id === 'vuelo-frontal' ? 'face-pulls' : id === 'triceps-en-polea-con-barra' && hasSoga ? 'triceps-en-polea-con-soga' : id
                );
                ids = ids.filter((id, i) => ids.indexOf(id) === i);
                const press = ids.indexOf('press-militar-con-mancuernas');
                const lat = ids.indexOf('vuelo-lateral');
                if (press > -1 && lat > -1 && press > lat) {
                  ids.splice(press, 1);
                  ids.splice(lat, 0, 'press-militar-con-mancuernas');
                }
                return { ...d, exerciseIds: ids };
              }),
            }
      );
      return { ...s, exercises, routines };
    },
  },
];

export const MIGRATION_IDS = MIGRATIONS.map((m) => m.id);

export function migrate(s: AppState): AppState {
  const done = new Set(s.migrations ?? []);
  let out = s;
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    out = { ...m.run(out), migrations: [...(out.migrations ?? []), m.id] };
  }
  return out;
}

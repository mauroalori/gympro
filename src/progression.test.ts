import { describe, expect, it } from 'vitest';
import { nextSet, suggest } from './progression';
import type { Entry, Exercise } from './types';

const ex: Exercise = { id: 'vl', name: 'Vuelo lateral', type: 'aislamiento', repMin: 8, repMax: 12, increment: 1 };
const entry = (sets: Entry['sets'], extra: Partial<Entry> = {}): Entry => ({ id: 'e1', exerciseId: 'vl', seq: 1, sets, ...extra });

describe('nextSet', () => {
  const s = suggest(ex, [entry([{ weight: 8, reps: 10 }, { weight: 8, reps: 9 }])]);

  it('primera serie: la sugerencia del día', () => {
    expect(s).toMatchObject({ weight: 8, reps: 11 });
    expect(nextSet(ex, s, [])).toMatchObject({ weight: 8, reps: 11 });
  });

  it('dentro del rango: copia la serie anterior de hoy', () => {
    expect(nextSet(ex, s, [{ weight: 8, reps: 11 }, { weight: 8, reps: 9 }])).toMatchObject({ weight: 8, reps: 9 });
  });

  it('llegó al tope sin fallo: sube un salto y vuelve al mínimo', () => {
    expect(nextSet(ex, s, [{ weight: 8, reps: 12 }])).toMatchObject({ weight: 9, reps: 8 });
  });

  it('llegó al tope al fallo: se queda', () => {
    expect(nextSet(ex, s, [{ weight: 8, reps: 12, mvc: true }])).toMatchObject({ weight: 8, reps: 12 });
  });

  it('debajo del mínimo: baja un salto y busca el mínimo', () => {
    expect(nextSet(ex, s, [{ weight: 8, reps: 6 }])).toMatchObject({ weight: 7, reps: 8 });
  });

  it('peso corporal: mismas repes', () => {
    expect(nextSet(ex, s, [{ reps: 7 }])).toMatchObject({ weight: undefined, reps: 7 });
  });

  it('sin registros: sin peso, repes mínimas', () => {
    expect(nextSet(ex, suggest(ex, []), [])).toMatchObject({ weight: undefined, reps: 8 });
  });
});

describe('suggest (serie de referencia y notas)', () => {
  it('toma el peso de la última serie, no la más pesada', () => {
    const s = suggest(ex, [entry([{ weight: 10, reps: 6 }, { weight: 8, reps: 10 }, { weight: 8, reps: 11 }])]);
    expect(s).toMatchObject({ weight: 8, reps: 12 });
  });

  it('una nota con peso manda', () => {
    const s = suggest(ex, [entry([{ weight: 8, reps: 10 }], { nextNote: 'usar 7 kg, molestó el hombro' })]);
    expect(s).toMatchObject({ kind: 'bajar', weight: 7, reps: 8 });
  });
});

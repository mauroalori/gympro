import type { Entry, Exercise, SetEntry } from './types';
import { fmtNum } from './parser';

export interface Suggestion {
  kind: 'subir' | 'mantener' | 'bajar' | 'nuevo' | 'libre';
  title: string;
  detail: string;
  weight?: number;
  reps?: number;
}

export const isValidSet = (s: SetEntry) => s.reps !== undefined && s.reps > 0;

/** serie más pesada; a igual peso, la de más repes */
export function topSet(sets: SetEntry[]): SetEntry | undefined {
  let best: SetEntry | undefined;
  for (const s of sets) {
    if (!isValidSet(s)) continue;
    const w = s.weight ?? 0;
    const bw = best?.weight ?? 0;
    if (!best || w > bw || (w === bw && s.reps! > best.reps!)) best = s;
  }
  return best;
}

/** 1RM estimado (Epley) de la mejor serie */
export function e1rm(sets: SetEntry[]): number | undefined {
  let best: number | undefined;
  for (const s of sets) {
    if (!isValidSet(s) || s.weight === undefined || s.weight <= 0) continue;
    const v = s.weight * (1 + s.reps! / 30);
    if (best === undefined || v > best) best = v;
  }
  return best;
}

export function volume(sets: SetEntry[]): number {
  return sets.reduce((acc, s) => acc + (isValidSet(s) ? (s.weight ?? 0) * s.reps! : 0), 0);
}

export const byChrono = (a: Entry, b: Entry) => a.seq - b.seq;

export function entriesFor(entries: Entry[], exerciseId: string): Entry[] {
  return entries.filter((e) => e.exerciseId === exerciseId).sort(byChrono);
}

/** último registro con series válidas (opcionalmente de una variante, excluyendo uno) */
export function lastValid(list: Entry[], opts: { variant?: string | null; excludeId?: string } = {}) {
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i];
    if (e.id === opts.excludeId) continue;
    if (opts.variant !== undefined && (e.variant ?? null) !== opts.variant) continue;
    if (topSet(e.sets)) return e;
  }
  return undefined;
}

/** notas de un registro que indican quedarse con el peso actual */
const HOLD_RX = /manten|no subir|seguir con este peso|con este peso|quedar(me)? en|hasta que|bajar (el )?peso/i;

function lastNotes(e: Entry): string[] {
  return [e.nextNote, e.note, ...e.sets.map((x) => x.note)].filter((n): n is string => !!n?.trim());
}

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/**
 * Serie de referencia de la última sesión: el peso de la última serie válida (sin contar drops)
 * y, a ese peso, la de más repes. Sin peso (corporal), la mejor serie.
 */
export function refSet(e: Entry): SetEntry | undefined {
  const v = e.sets.filter((x) => isValidSet(x) && x.label !== 'drop');
  const last = v[v.length - 1];
  if (!last || last.weight === undefined || last.weight === 0) return topSet(e.sets);
  let best = last;
  for (const x of v) if ((x.weight ?? 0) === last.weight && x.reps! > best.reps!) best = x;
  return best;
}

const NOTE_WEIGHT_RX =
  /(?:usar|us[aá]|arrancar(?:\s+(?:con|de|en))?|arranco(?:\s+(?:con|de|en))?|empezar(?:\s+(?:con|de|en))?|volver\s+a|bajar\s+a|bajo\s+a|quedar(?:me)?\s+en|probar(?:\s+con)?)\s+(\d+(?:[.,]\d+)?)\s*(?:kg)?(?:\s*x\s*(\d+))?(?!\s*(?:repes|reps|rep|seg|s\b|°))/i;

/** peso que piden las notas de un registro ("usar 12 kg", "arrancar con 45x8") */
export function noteWeight(e: Entry): { weight: number; reps?: number; text: string } | undefined {
  for (const t of [e.nextNote, e.note, ...[...e.sets].reverse().map((x) => x.note)]) {
    if (!t) continue;
    const m = t.match(NOTE_WEIGHT_RX);
    if (m) return { weight: parseFloat(m[1].replace(',', '.')), reps: m[2] ? Number(m[2]) : undefined, text: t.trim() };
  }
  return undefined;
}

/**
 * Doble progresión:
 *  - mejor serie del peso tope llega al máximo del rango -> subís peso y volvés al mínimo
 *  - dentro del rango -> mismo peso, +1 repe
 *  - por debajo del mínimo -> mantener (o bajar si quedó muy lejos)
 */
export function suggest(ex: Exercise, list: Entry[], excludeId?: string): Suggestion {
  if (ex.type === 'core') {
    const last = [...list].reverse().find((e) => e.id !== excludeId);
    return {
      kind: 'libre',
      title: last ? 'Repetí o superá la última' : 'Primera vez',
      detail: last ? 'Sumá segundos o repes cuando salga cómodo.' : 'Arrancá con algo cómodo y técnica limpia.',
    };
  }
  const lastAny = [...list].reverse().find((e) => e.id !== excludeId && topSet(e.sets));
  const last = lastAny ? lastValid(list, { variant: lastAny.variant ?? null, excludeId }) : undefined;
  if (!last) {
    return {
      kind: 'nuevo',
      title: 'Sin registros todavía',
      detail: `Buscá un peso con el que llegues a ${ex.repMin}–${ex.repMax} repes con buena técnica.`,
    };
  }
  const top = refSet(last)!;
  const reps = top.reps!;
  const { repMin, repMax } = ex;

  // una nota con un peso concreto ("usar 12 kg") manda sobre la progresión
  const nw = top.weight ? noteWeight(last) : undefined;
  if (nw && nw.weight > 0 && nw.weight !== top.weight) {
    return {
      kind: nw.weight < top.weight! ? 'bajar' : 'subir',
      title: `${fmtNum(nw.weight)} kg × ${nw.reps ?? repMin}`,
      detail: `Tu nota dice: “${nw.text}”.`,
      weight: nw.weight,
      reps: nw.reps ?? repMin,
    };
  }

  if (top.weight === undefined || top.weight === 0) {
    if (reps >= repMax)
      return { kind: 'subir', title: 'Agregá dificultad', detail: `Llegaste a ${reps}: sumá lastre o una variante más difícil.`, reps: repMin };
    return { kind: 'mantener', title: `Buscá x${reps + 1}`, detail: `Última mejor serie: x${reps}.`, reps: reps + 1 };
  }

  const w = top.weight;
  if (reps >= repMax) {
    // doble progresión: no alcanza con una sola serie en el tope
    const atTop = last.sets.filter((x) => isValidSet(x) && (x.weight ?? 0) === w);
    const hits = atTop.filter((x) => x.reps! >= repMax).length;
    const needed = Math.min(2, atTop.length);
    const holdNote = lastNotes(last).find((n) => HOLD_RX.test(n));
    if (hits >= needed && !holdNote) {
      const next = roundTo(w + ex.increment, 0.25);
      return {
        kind: 'subir',
        title: `Subí a ${fmtNum(next)} kg × ${repMin}`,
        detail:
          atTop.length > 1
            ? `${hits} de ${atTop.length} series con ${fmtNum(w)} kg llegaron a ${repMax}.`
            : `Hiciste ${fmtNum(w)}×${reps}: llegaste al tope del rango (${repMax}).`,
        weight: next,
        reps: repMin,
      };
    }
    return {
      kind: 'mantener',
      title: `${fmtNum(w)} kg × ${repMax}`,
      detail: holdNote
        ? `Tu nota dice: “${holdNote}”.`
        : `Solo ${hits} de ${atTop.length} series ${hits === 1 ? 'llegó' : 'llegaron'} a ${repMax}. Llevá al menos 2 al tope antes de subir.`,
      weight: w,
      reps: repMax,
    };
  }
  if (reps < repMin) {
    if (reps <= repMin - 3) {
      const lower = Math.max(0, roundTo(w - ex.increment, 0.25));
      return {
        kind: 'bajar',
        title: `Bajá a ${fmtNum(lower)} kg`,
        detail: `${fmtNum(w)}×${reps} quedó lejos del mínimo (${repMin}). Consolidá técnica.`,
        weight: lower,
        reps: repMin,
      };
    }
    return {
      kind: 'mantener',
      title: `${fmtNum(w)} kg × ${repMin}`,
      detail: `Hiciste ${fmtNum(w)}×${reps}: mantené el peso hasta llegar al mínimo (${repMin}).`,
      weight: w,
      reps: repMin,
    };
  }
  return {
    kind: 'mantener',
    title: `${fmtNum(w)} kg × ${reps + 1}`,
    detail: `Hiciste ${fmtNum(w)}×${reps}. ${repMax - reps === 1 ? 'Falta 1 repe' : `Faltan ${repMax - reps} repes`} para subir peso.`,
    weight: w,
    reps: reps + 1,
  };
}

export interface Hint {
  text: string;
  /** escrita explícitamente como "para la próxima" */
  explicit: boolean;
  from: Entry;
}

const NEXT_RX = /pr[oó]x|buscar|mantener|seguir|arrancar|puedo (subir|pasar|volver|arrancar|empezar)|tengo que|bajar|subir|empezar|no subir|quedar|probar|ojo/i;

/**
 * Recordatorios para la próxima vez sacados de las 2 últimas sesiones:
 * la nota "para la próxima" explícita + las notas que hablan de qué hacer después.
 */
export function hintsFor(list: Entry[], excludeId?: string, max = 2): Hint[] {
  const recent = list.filter((e) => e.id !== excludeId).slice(-max).reverse();
  const out: Hint[] = [];
  const seen = new Set<string>();
  const push = (text: string | undefined, explicit: boolean, from: Entry) => {
    const t = text?.trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    out.push({ text: t, explicit, from });
  };
  for (const e of recent) {
    push(e.nextNote, true, e);
    const notes = [...e.sets.map((s) => s.note), e.note];
    for (const n of notes) if (n && NEXT_RX.test(n)) push(n, false, e);
  }
  return out;
}

export interface NextSet {
  weight?: number;
  reps?: number;
  /** por qué se propone eso */
  why: string;
}

/**
 * Peso y repes para la serie que se agrega:
 *  - primera serie: la sugerencia del día (doble progresión sobre la última sesión)
 *  - las demás: según la serie anterior inmediata de hoy
 *      · llegó al tope del rango (sin fallo) -> +salto de peso, vuelve al mínimo
 *      · quedó debajo del mínimo -> -salto de peso, busca el mínimo
 *      · dentro del rango -> mismo peso y mismas repes
 */
export function nextSet(ex: Exercise, s: Suggestion, done: SetEntry[]): NextSet {
  const { repMin, repMax } = ex;
  const prev = done[done.length - 1];
  if (!prev) return { weight: s.weight, reps: s.reps ?? repMin, why: 'Primera serie: la sugerencia de hoy.' };
  const w = prev.weight;
  const reps = prev.reps;
  if (reps === undefined || reps <= 0) return { weight: w, reps: s.reps ?? repMin, why: 'Mismo peso que la anterior.' };
  if (w === undefined || w === 0) return { weight: w, reps, why: `Igual que la anterior: x${reps}.` };
  if (reps >= repMax && !prev.mvc && ex.increment > 0) {
    const up = roundTo(w + ex.increment, 0.25);
    return { weight: up, reps: repMin, why: `La anterior llegó al tope (${reps}) sin fallo: subí a ${fmtNum(up)} kg.` };
  }
  if (reps < repMin && ex.increment > 0 && w - ex.increment > 0) {
    const down = roundTo(w - ex.increment, 0.25);
    return { weight: down, reps: repMin, why: `La anterior quedó en ${reps}, debajo de ${repMin}: bajá a ${fmtNum(down)} kg.` };
  }
  return { weight: w, reps, why: `Igual que la anterior: ${fmtNum(w)}×${reps}.` };
}

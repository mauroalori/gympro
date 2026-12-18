import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, Entry, Routine } from './types';
import { buildSeed } from './seed';
import { migrate } from './migrations';

const KEY = 'gympro:v2';

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s && s.version === 2 && Array.isArray(s.entries)) return migrate(s);
    }
  } catch {
    /* sin storage disponible */
  }
  return buildSeed();
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/* ───────── base de datos de claude.ai ─────────
 * Cada ejercicio, rutina, registro, hábito y día es un documento:
 *   exercises/{id} routines/{id} entries/{id} habits/{id} daily/{fecha} meta/app
 * Así Claude puede leer y editar la rutina desde el chat, y la página se entera al instante.
 */
const COLLS = ['exercises', 'routines', 'entries', 'habits', 'daily', 'meta'] as const;
type Coll = (typeof COLLS)[number];
type Docs = Map<string, Record<string, unknown>>;

const clean = (v: unknown) => JSON.parse(JSON.stringify(v)) as Record<string, unknown>;

/** estado -> documentos por colección (el orden de las listas va en _o) */
export function toDocs(s: AppState): Record<Coll, Docs> {
  const out = Object.fromEntries(COLLS.map((c) => [c, new Map()])) as Record<Coll, Docs>;
  const list = (c: Coll, items: { id: string }[]) =>
    items.forEach((it, i) => {
      const { id, ...rest } = it as any;
      out[c].set(id, clean({ ...rest, _o: i }));
    });
  list('exercises', s.exercises);
  list('routines', s.routines);
  list('habits', s.habits);
  s.entries.forEach((e) => {
    const { id, ...rest } = e;
    out.entries.set(id, clean(rest));
  });
  Object.entries(s.daily).forEach(([d, v]) => out.daily.set(d, clean(v)));
  out.meta.set('app', clean({ activeRoutineId: s.activeRoutineId }));
  return out;
}

export function fromDocs(d: Record<Coll, Docs>): AppState {
  const list = <T,>(c: Coll) =>
    [...d[c].entries()]
      .map(([id, v]) => ({ id, ...v }) as any)
      .sort((a, b) => (a._o ?? 1e9) - (b._o ?? 1e9) || String(a.id).localeCompare(String(b.id)))
      .map(({ _o, ...rest }) => rest as T);
  const routines = list<Routine>('routines');
  const meta = d.meta.get('app') as { activeRoutineId?: string } | undefined;
  return {
    version: 2,
    exercises: list('exercises'),
    routines,
    activeRoutineId: meta?.activeRoutineId && routines.some((r) => r.id === meta.activeRoutineId) ? meta.activeRoutineId : routines[0]?.id ?? '',
    entries: [...d.entries.entries()].map(([id, v]) => ({ id, ...v }) as Entry),
    habits: list('habits'),
    daily: Object.fromEntries(d.daily.entries()) as AppState['daily'],
  };
}

const EMPTY: AppState = { version: 2, exercises: [], routines: [], activeRoutineId: '', entries: [], habits: [], daily: {} };

const inClaude = () => typeof (window as any).claude?.use === 'function';

export function useAppState() {
  const dbMode = useRef(inClaude()).current;
  const [state, setStateRaw] = useState<AppState>(() => (dbMode ? EMPTY : loadState()));
  const [ready, setReady] = useState(!dbMode);
  const [note, setNote] = useState<string | undefined>();
  const stateRef = useRef(state);
  stateRef.current = state;
  // última versión conocida de cada documento en la base (JSON), para escribir solo lo que cambió
  const synced = useRef(new Map<string, string>());
  const db = useRef<any>(null);
  const chains = useRef(new Map<string, Promise<void>>());
  // cambios locales que todavía no se mandaron (se juntan ~0,7 s)
  const pending = useRef<AppState | null>(null);
  const flushTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!dbMode) saveState(state);
  }, [state, dbMode]);
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  // suscripción a la base
  useEffect(() => {
    if (!dbMode) return;
    let alive = true;
    const unsubs: (() => void)[] = [];
    const remote = Object.fromEntries(COLLS.map((c) => [c, new Map()])) as Record<Coll, Docs>;
    const got = new Set<Coll>();
    const fresh = new Set<Coll>();
    const timer = setTimeout(() => alive && setNote('No puedo conectar con la base todavía. Si estás sin señal, lo que ves puede estar desactualizado.'), 10000);
    (async () => {
      const d = await (window as any).claude.use('db');
      if (!alive) return;
      if (!d) {
        clearTimeout(timer);
        setNote('La base de datos no está disponible en esta vista. Abrí la página desde claude.ai con tu cuenta.');
        return;
      }
      db.current = d;
      for (const c of COLLS) {
        unsubs.push(
          d.collection(c).onSnapshot(
            (snap: any) => {
              const m: Docs = new Map();
              for (const doc of snap.docs) {
                const v = doc.data() ?? {};
                m.set(doc.id, v);
                synced.current.set(`${c}/${doc.id}`, JSON.stringify(v));
              }
              for (const k of [...synced.current.keys()]) if (k.startsWith(c + '/') && !m.has(k.slice(c.length + 1))) synced.current.delete(k);
              remote[c] = m;
              got.add(c);
              if (!snap.metadata.fromCache) fresh.add(c);
              if (got.size === COLLS.length && !pending.current) {
                setStateRaw(fromDocs(remote));
                setReady(true);
              }
              if (fresh.size === COLLS.length) {
                clearTimeout(timer);
                setNote(undefined);
              }
            },
            (e: any) => {
              clearTimeout(timer);
              setNote(`Se cortó la conexión con la base (${e?.code ?? 'error'}). Recargá la página.`);
            }
          )
        );
      }
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      unsubs.forEach((u) => u());
    };
  }, [dbMode]);

  /** escribe en la base solo los documentos que cambiaron (uno a la vez por documento) */
  const push = useCallback((next: AppState) => {
    const d = db.current;
    if (!d) return;
    const docs = toDocs(next);
    const ops: [string, Record<string, unknown> | null][] = [];
    for (const c of COLLS) {
      for (const [id, v] of docs[c]) {
        const key = `${c}/${id}`;
        const js = JSON.stringify(v);
        if (synced.current.get(key) !== js) ops.push([key, v]);
      }
      for (const key of synced.current.keys()) if (key.startsWith(c + '/') && !docs[c].has(key.slice(c.length + 1))) ops.push([key, null]);
    }
    for (const [key, v] of ops) {
      if (v) synced.current.set(key, JSON.stringify(v));
      else synced.current.delete(key);
      const prev = chains.current.get(key) ?? Promise.resolve();
      const run = async () => {
        const ref = d.doc(key);
        try {
          await (v ? ref.set(v) : ref.delete());
        } catch (e: any) {
          if (e?.code === 'unavailable') {
            await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000));
            await (v ? ref.set(v) : ref.delete());
          } else throw e;
        }
      };
      const p = prev.then(run).catch((e: any) => {
        setNote(e?.code === 'quota_exceeded' ? 'La base está llena: no se pudo guardar.' : `No se pudo guardar un cambio (${e?.code ?? 'error'}).`);
      });
      chains.current.set(key, p);
    }
  }, []);

  const flush = useCallback(() => {
    clearTimeout(flushTimer.current);
    const s = pending.current;
    pending.current = null;
    if (s) push(s);
  }, [push]);
  useEffect(() => {
    if (!dbMode) return;
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [dbMode, flush]);

  const setState = useCallback(
    (s: AppState) => {
      setStateRaw(s);
      if (!dbMode) return;
      pending.current = s;
      clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(flush, 700);
    },
    [dbMode, flush]
  );
  const update = useCallback(
    (fn: (s: AppState) => AppState) => {
      const next = fn(stateRef.current);
      stateRef.current = next;
      setState(next);
    },
    [setState]
  );

  const upsertEntry = useCallback(
    (entry: Entry) =>
      update((s) => {
        const exists = s.entries.some((e) => e.id === entry.id);
        return { ...s, entries: exists ? s.entries.map((e) => (e.id === entry.id ? entry : e)) : [...s.entries, entry] };
      }),
    [update]
  );
  const deleteEntry = useCallback(
    (id: string) => update((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })),
    [update]
  );
  const updateRoutine = useCallback(
    (id: string, fn: (r: Routine) => Routine) =>
      update((s) => ({ ...s, routines: s.routines.map((r) => (r.id === id ? fn(r) : r)) })),
    [update]
  );

  return { state, setState, update, upsertEntry, deleteEntry, updateRoutine, ready, note, dbMode };
}

export type Store = ReturnType<typeof useAppState>;

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function fmtDate(iso?: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const activeRoutine = (s: AppState): Routine | undefined =>
  s.routines.find((r) => r.id === s.activeRoutineId) ?? s.routines[0];

/** día sugerido según la rotación de la rutina activa y el último día entrenado */
export function suggestedDay(s: AppState): { dayId?: string; reason: string } {
  const r = activeRoutine(s);
  if (!r || !r.days.length) return { reason: 'Creá el primer día de la rutina' };
  const today = todayISO();
  const dated = s.entries.filter((e) => e.date && e.dayId && r.days.some((d) => d.id === e.dayId)).sort((a, b) => a.seq - b.seq);
  const last = dated[dated.length - 1];
  if (!last) return { dayId: r.days[0].id, reason: 'Arrancá la rotación' };
  if (last.date === today) return { dayId: last.dayId, reason: 'Ya entrenaste hoy' };
  const idx = r.days.findIndex((d) => d.id === last.dayId);
  const next = r.days[(idx + 1) % r.days.length];
  return { dayId: next.id, reason: `Último: ${r.days[idx].name} (${fmtDate(last.date)})` };
}

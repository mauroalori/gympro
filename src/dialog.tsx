import { useEffect, useRef, useState } from 'react';

/** Reemplazo de alert/confirm/prompt, que el visor de claude.ai bloquea */
type Req = { kind: 'alert' | 'confirm' | 'prompt'; msg: string; def?: string; resolve: (v: any) => void };
let push: ((r: Req) => void) | null = null;
const open = (r: Omit<Req, 'resolve'>) =>
  new Promise<any>((resolve) => (push ? push({ ...r, resolve }) : resolve(r.kind === 'confirm' ? false : null)));

export const ask = {
  alert: (msg: string): Promise<void> => open({ kind: 'alert', msg }),
  confirm: (msg: string): Promise<boolean> => open({ kind: 'confirm', msg }),
  prompt: (msg: string, def = ''): Promise<string | null> => open({ kind: 'prompt', msg, def }),
};

export function DialogHost() {
  const [req, setReq] = useState<Req | null>(null);
  const [val, setVal] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    push = (r) => {
      setVal(r.def ?? '');
      setReq(r);
    };
    return () => {
      push = null;
    };
  }, []);
  useEffect(() => {
    if (req?.kind === 'prompt') setTimeout(() => input.current?.focus(), 0);
  }, [req]);
  if (!req) return null;
  const done = (v: any) => {
    req.resolve(v);
    setReq(null);
  };
  const ok = () => done(req.kind === 'prompt' ? val.trim() || null : req.kind === 'confirm' ? true : undefined);
  const cancel = () => done(req.kind === 'confirm' ? false : null);
  return (
    <div className="modal-bg" onClick={cancel}>
      <form
        className="modal dialog"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          ok();
        }}
      >
        <p className="dialog-msg">{req.msg}</p>
        {req.kind === 'prompt' && <input id="dialog-input" ref={input} value={val} onChange={(e) => setVal(e.target.value)} />}
        <div className="row gap">
          {req.kind !== 'alert' && (
            <button type="button" className="btn grow" onClick={cancel}>
              Cancelar
            </button>
          )}
          <button type="submit" className="btn primary grow">
            {req.kind === 'confirm' ? 'Sí' : 'OK'}
          </button>
        </div>
      </form>
    </div>
  );
}

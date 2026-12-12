import { useEffect, useState } from 'react';

/**
 * Router en memoria: el visor de claude.ai no pasa rutas tipo #/log/x a la URL,
 * así que la navegación vive en la página. Fuera del visor también usa el hash.
 */
const stack: string[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const current = () => stack[stack.length - 1] ?? '/';

export function navigate(path: string) {
  if (path === '/' || path === '/history' || path === '/settings') stack.length = 0;
  stack.push(path);
  window.scrollTo(0, 0);
  emit();
}

export function goBack(fallback = '/') {
  stack.pop();
  if (!stack.length) stack.push(fallback);
  window.scrollTo(0, 0);
  emit();
}

export function useRoute(): string[] {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
  return current().replace(/^\//, '').split('/').map(decodeURIComponent);
}

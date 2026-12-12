import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../../utils/cn';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A word that shrinks to fit its box, now and whenever its text changes (the site's translator replaces text in
 *  place) or its box changes size. `base` is its size when it fits; `lineas`, how many lines it may take. */
export function Ajustado({ children, base, lineas = 1, className }: { children: ReactNode; base: string; lineas?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => {
      let k = 1;
      el.style.setProperty('--k', '1');
      for (let i = 0; i < 14; i++) {
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 16;
        if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= lh * lineas + 2) break;
        k *= 0.9; el.style.setProperty('--k', String(r2(k)));
      }
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    if (el.parentElement) ro.observe(el.parentElement);
    const mo = new MutationObserver(ajustar);
    mo.observe(el, { characterData: true, childList: true, subtree: true });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);
  return (
    <span ref={ref} className={cn('block w-full [overflow-wrap:normal] [text-wrap:balance]', className)}
      style={{ fontSize: `calc(${base} * var(--k, 1))`, lineHeight: 1.08 }}>{children}</span>
  );
}


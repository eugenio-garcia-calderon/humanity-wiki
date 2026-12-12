// The content of a pyramid page: what was saved in its page (`config.piramide`),
// completed with the defaults; whether this visitor may edit it; a draft while
// editing; and saving through PUT /api/piramides/:pagina (src/server/piramides.ts).
// The colour switch of the visitor is remembered in this browser only.
import { useCallback, useEffect, useMemo, useState } from 'react';

export function usePiramide<T extends { colores: { encendido: boolean } }>(
  pagina: { id: string; config?: any } | null | undefined,
  limpiar: (guardado: any) => T,
) {
  const paginaId = pagina?.id || '';
  const inicial = useMemo(() => limpiar(pagina?.config?.piramide), [pagina, limpiar]);
  const [guardado, setGuardado] = useState<T>(inicial);
  const [borrador, setBorrador] = useState<T | null>(null);
  const [puedeEditar, setPuedeEditar] = useState(false);
  const [estado, setEstado] = useState<'' | 'guardando' | 'guardado' | 'error'>('');
  const [error, setError] = useState('');

  useEffect(() => { setGuardado(inicial); }, [inicial]);

  useEffect(() => {
    if (!paginaId) return;
    let vivo = true;
    fetch(`/api/permisos/mio/${encodeURIComponent(paginaId)}`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (vivo) setPuedeEditar(!!j?.editar); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [paginaId]);

  // The colour switch: the page's own setting, unless this visitor changed it here.
  const claveColor = `piramide.color.${paginaId}`;
  const [colorVisitante, setColorVisitante] = useState<boolean | null>(() => {
    try { const v = localStorage.getItem(claveColor); return v === null ? null : v === '1'; } catch { return null; }
  });
  const contenido = borrador ?? guardado;
  const color = colorVisitante ?? contenido.colores.encendido;
  const cambiarColor = useCallback(() => {
    const nuevo = !color;
    setColorVisitante(nuevo);
    try { localStorage.setItem(claveColor, nuevo ? '1' : '0'); } catch { /* private mode */ }
  }, [color, claveColor]);

  const editar = useCallback(() => { setBorrador(structuredClone(guardado)); setEstado(''); setError(''); }, [guardado]);
  const descartar = useCallback(() => { setBorrador(null); setEstado(''); setError(''); }, []);

  const guardar = useCallback(async () => {
    if (!borrador || !paginaId) return;
    setEstado('guardando'); setError('');
    try {
      const r = await fetch(`/api/piramides/${encodeURIComponent(paginaId)}`, {
        method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido: borrador }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      setGuardado(limpiar(j.contenido ?? borrador));
      setBorrador(null);
      setEstado('guardado');
    } catch (e: any) {
      setEstado('error'); setError(e?.message || 'No se ha podido guardar.');
    }
  }, [borrador, paginaId, limpiar]);

  return { contenido, borrador, setBorrador, puedeEditar, editando: !!borrador, editar, descartar, guardar, estado, error, color, cambiarColor };
}

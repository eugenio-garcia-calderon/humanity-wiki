// The shared notes: what was saved in the page (`config.alberche`), whether this visitor may edit it, a
// draft while editing, and saving through PUT /api/alberche/:pagina. Same shape as usePiramide.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { limpiarNotas, type Notas } from './notas';

export function useNotas(pagina: { id: string; config?: any } | null | undefined) {
  const paginaId = pagina?.id || '';
  const inicial = useMemo(() => limpiarNotas(pagina?.config?.alberche), [pagina]);
  const [guardado, setGuardado] = useState<Notas>(inicial);
  const [borrador, setBorrador] = useState<Notas | null>(null);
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

  const editar = useCallback(() => { setBorrador(structuredClone(guardado)); setEstado(''); setError(''); }, [guardado]);
  const descartar = useCallback(() => { setBorrador(null); setEstado(''); setError(''); }, []);
  const cambiar = useCallback((f: (n: Notas) => Notas) => setBorrador(b => (b ? f(b) : b)), []);

  const guardar = useCallback(async () => {
    if (!borrador || !paginaId) return;
    setEstado('guardando'); setError('');
    try {
      const r = await fetch(`/api/alberche/${encodeURIComponent(paginaId)}`, {
        method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contenido: borrador }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      setGuardado(limpiarNotas(j.contenido ?? borrador));
      setBorrador(null);
      setEstado('guardado');
    } catch (e: any) {
      setEstado('error'); setError(e?.message || 'No se ha podido guardar.');
    }
  }, [borrador, paginaId]);

  return { notas: borrador ?? guardado, editando: !!borrador, puedeEditar, editar, descartar, cambiar, guardar, estado, error };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { calcular, type Plan, type Resultado } from './modelo';
import { guardarPlan, leerPlan, type PlanLeido } from './api';

// ============================================================================
// THE OPEN PLAN: STATE, AUTOSAVE AND TWO PEOPLE AT ONCE
// ============================================================================
// Every change is a function that edits a copy of the plan (`cambiar(p => { p.activos.push(…) })`). It shows at once,
// joins a queue, and the queue is saved a moment later with the version the screen started from. If somebody else
// saved in between, the server answers with what is stored (409): the queue is applied again on top of it and saved
// again. Two people editing different things never lose each other's work; the same field, the last one wins.
// Nothing is lost on a dropped connection either: the queue waits and retries, and leaving the page asks first.

export type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'solo-lectura';
type Cambio = (p: Plan) => void;

export function usePlan(id: string) {
  const [cargado, setCargado] = useState<Omit<PlanLeido, 'plan' | 'version'> | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoGuardado>('guardado');
  const [aviso, setAviso] = useState<string | null>(null);
  const [dossier, setDossier] = useState<string | null>(null);
  const actual = useRef<Plan | null>(null);
  const version = useRef(0);
  const cola = useRef<Cambio[]>([]);
  const enCurso = useRef(false);
  const temporizador = useRef<number | undefined>(undefined);
  const puedeEditar = useRef(false);

  const cargar = useCallback(async () => {
    const r = await leerPlan(id);
    if (!r.ok) { setError(r.error); return; }
    const { plan: p, version: v, ...resto } = r.datos;
    actual.current = p; version.current = v; puedeEditar.current = resto.puedeEditar;
    setPlan(p); setCargado(resto); setDossier(p.dossier.paginaId); setError(null);
    setEstado(resto.puedeEditar ? 'guardado' : 'solo-lectura');
  }, [id]);
  useEffect(() => { void cargar(); }, [cargar]);

  const guardar = useCallback(async () => {
    if (enCurso.current || !cola.current.length || !actual.current) return;
    enCurso.current = true; setEstado('guardando');
    const lote = cola.current.splice(0);
    const r = await guardarPlan(id, actual.current, version.current);
    enCurso.current = false;
    if (r.ok) {
      version.current = r.version;
      setDossier(r.dossier);
      if (r.dossier !== actual.current.dossier.paginaId && actual.current) {
        const p = structuredClone(actual.current); p.dossier.paginaId = r.dossier; actual.current = p; setPlan(p);
      }
      setEstado(cola.current.length ? 'pendiente' : 'guardado');
      if (cola.current.length) temporizador.current = window.setTimeout(() => void guardar(), 400);
      return;
    }
    if (r.conflicto) {
      // What is stored wins as the base; our changes go on top of it, in order, and are saved again.
      const pendientes = [...lote, ...cola.current];
      const base = structuredClone(r.plan);
      for (const c of pendientes) c(base);
      actual.current = base; version.current = r.version; cola.current = pendientes;
      setPlan(base); setAviso('Otra persona ha guardado cambios: se han juntado con los tuyos.');
      temporizador.current = window.setTimeout(() => void guardar(), 200);
      return;
    }
    cola.current = [...lote, ...cola.current];
    setEstado('error'); setAviso(r.error);
    if (r.estado === 403) { puedeEditar.current = false; setEstado('solo-lectura'); return; }
    temporizador.current = window.setTimeout(() => void guardar(), 5000);
  }, [id]);

  const cambiar = useCallback((c: Cambio) => {
    if (!actual.current || !puedeEditar.current) return;
    const p = structuredClone(actual.current);
    c(p);
    actual.current = p; setPlan(p);
    cola.current.push(c);
    setEstado('pendiente');
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => void guardar(), 700);
  }, [guardar]);

  // Leaving with changes not yet saved: the browser asks first.
  useEffect(() => {
    const antes = (e: BeforeUnloadEvent) => { if (cola.current.length || enCurso.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', antes);
    return () => { window.removeEventListener('beforeunload', antes); window.clearTimeout(temporizador.current); };
  }, []);
  useEffect(() => { if (!aviso) return; const t = window.setTimeout(() => setAviso(null), 6000); return () => window.clearTimeout(t); }, [aviso]);

  return { plan, cargado, error, estado, aviso, dossier, cambiar, recargar: cargar, guardarYa: guardar };
}

/** The computed figures of a plan, recomputed only when the plan changes. */
export function useResultado(plan: Plan | null): Resultado | null {
  const memo = useRef<{ p: Plan | null; r: Resultado | null }>({ p: null, r: null });
  if (memo.current.p !== plan) memo.current = { p: plan, r: plan ? calcular(plan) : null };
  return memo.current.r;
}

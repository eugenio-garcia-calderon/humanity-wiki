import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, LogOut, KeyRound, Swords, FolderOpen, CalendarDays, ListTodo } from 'lucide-react';
import { Button } from '../components/ui/core';
import { cn } from '../utils/cn';
import { llamar, subirArchivo, type Acceso, type Estado, type Tarea, type Documento, type EstadoPapel, PUNTOS_PAPEL, ENTREGA, diasHasta, fechaCorta, HOY } from '../components/utilidadPublica/api';
import { FASES, nivelDe, fraseAlAzar } from '../components/utilidadPublica/juego';
import { Camino } from '../components/utilidadPublica/Camino';
import { Misiones } from '../components/utilidadPublica/Misiones';
import { Papeles } from '../components/utilidadPublica/Papeles';
import { Calendario } from '../components/utilidadPublica/Calendario';
import { BotonFeedback } from '../components/utilidadPublica/Feedback';

// ============================================================================
// humanity.wiki/utilidad-publica — LA GINCANA DE MARÍA ROCA (2026-12-15)
// ============================================================================
// Eugenio: «una web… que solo se pueda acceder con un código… la documentación que tenemos ya, la que nos hace
// falta, las tareas pendientes… subir documentos, hacer checks… el calendario… como un videojuego… la gincana de
// María Roca para conseguir la utilidad pública… un caminito». Its own page, outside the platform's frame.
// Server and the reasons behind the access code: `src/server/utilidadPublica.ts`.
// Fetches its own data (src/pages/CLAUDE.md exception): an endpoint only this page uses, behind its own code.

type Pestana = 'misiones' | 'papeles' | 'calendario' | 'queda';

export default function UtilidadPublica() {
  const [acceso, setAcceso] = useState<Acceso | null>(null);
  const [error, setError] = useState('');
  const comprobar = useCallback(() => llamar<Acceso>('/acceso').then(setAcceso).catch(e => setError(e.message)), []);

  useEffect(() => {
    document.title = 'La gincana de María Roca · Utilidad pública';
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    comprobar();
    return () => { meta.remove(); };
  }, [comprobar]);

  if (error && !acceso) return <Pantalla><p className="text-sm text-red-700">{error}</p></Pantalla>;
  if (!acceso) return <Pantalla><Loader2 className="h-6 w-6 animate-spin text-amber-500" /></Pantalla>;
  if (!acceso.dentro) return <Entrada hayCodigo={acceso.hayCodigo} onDentro={comprobar} />;
  return <Gincana acceso={acceso} onSalir={comprobar} />;
}

function Pantalla({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-screen place-items-center bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100 p-6">{children}</div>;
}

function Entrada({ hayCodigo, onDentro }: { hayCodigo: boolean; onDentro: () => void }) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);
  return (
    <Pantalla>
      <form className="w-full max-w-sm rounded-[2rem] border-4 border-amber-300 bg-white p-6 text-center shadow-xl"
        onSubmit={async e => {
          e.preventDefault(); setEntrando(true); setError('');
          try { await llamar('/entrar', { method: 'POST', json: { codigo } }); onDentro(); }
          catch (er: any) { setError(er.message); } finally { setEntrando(false); }
        }}>
        <p className="text-5xl">🏰</p>
        <h1 className="mt-2 text-2xl font-black leading-tight text-slate-900">La gincana de María Roca</h1>
        <p className="mt-1 text-sm text-slate-600">Misión: la utilidad pública de Light for Humanity</p>
        {hayCodigo ? (
          <>
            <input value={codigo} onChange={e => setCodigo(e.target.value)} inputMode="numeric" autoComplete="off" autoFocus aria-label="Código"
              placeholder="Código secreto" className="mt-5 w-full rounded-2xl border-2 border-slate-300 px-4 py-3 text-center text-2xl font-black tracking-[0.4em] focus:border-emerald-500 focus:outline-none" />
            {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
            <Button type="submit" disabled={entrando || !codigo} className="mt-4 w-full rounded-2xl py-3 text-sm">
              {entrando ? 'Abriendo…' : '▶ Empezar'}
            </Button>
          </>
        ) : (
          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Todavía no hay código. Eugenio tiene que crearlo entrando aquí con su cuenta de administración.</p>
        )}
      </form>
    </Pantalla>
  );
}

function Gincana({ acceso, onSalir }: { acceso: Acceso; onSalir: () => void }) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [pestana, setPestana] = useState<Pestana>('misiones');
  const [elegida, setElegida] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; xp: number } | null>(null);
  const [fiesta, setFiesta] = useState<number | null>(null);

  const recargar = useCallback(async (): Promise<Estado | null> => {
    try { const e = await llamar<Estado>('/estado'); setEstado(e); setError(''); return e; }
    catch (e: any) { if (e.status === 401) onSalir(); else setError(e.message); return null; }
  }, [onSalir]);
  useEffect(() => { recargar(); }, [recargar]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 2600); return () => clearTimeout(t); }, [aviso]);

  const tareas = estado?.tareas || [];
  const docs = (estado?.documentos || []).filter(d => !d.borrado);
  const avance = useMemo(() => FASES.map(f => {
    const l = tareas.filter(t => t.fase === f.n);
    return { n: f.n, hechas: l.filter(t => t.hecho).length, total: l.length };
  }), [tareas]);
  const actual = (avance.find(a => a.hechas < a.total)?.n) ?? FASES.length + 1;
  const fase = elegida ?? Math.min(actual, FASES.length);

  const xp = tareas.filter(t => t.hecho).reduce((s, t) => s + t.puntos, 0) + docs.reduce((s, d) => s + PUNTOS_PAPEL[d.estado], 0);
  const xpMax = tareas.reduce((s, t) => s + t.puntos, 0) + docs.length * PUNTOS_PAPEL.firmado;
  const fraccion = xpMax ? xp / xpMax : 0;
  const nivel = nivelDe(fraccion);
  const hoy = HOY();
  const pendientes = tareas.filter(t => !t.hecho);
  const tarde = pendientes.filter(t => t.fecha && t.fecha < hoy);
  const faltan = docs.filter(d => d.estado === 'falta');
  const dias = diasHasta(ENTREGA);

  const accion = async (fn: () => Promise<unknown>, premio?: { texto?: string; xp: number }) => {
    try { await fn(); await recargar(); if (premio && premio.xp > 0) setAviso({ texto: premio.texto || fraseAlAzar(), xp: premio.xp }); }
    catch (e: any) { setError(e.message); }
  };

  const marcar = (t: Tarea, hecho: boolean) => {
    const faseQueda = tareas.filter(x => x.fase === t.fase && x.id !== t.id && !x.hecho).length;
    accion(() => llamar(`/tareas/${t.id}`, { method: 'PATCH', json: { hecho } }), hecho ? { xp: t.puntos } : undefined)
      .then(() => { if (hecho && faseQueda === 0) setFiesta(t.fase); });
  };
  const cambiarEstadoPapel = (d: Documento, e: EstadoPapel) => {
    const gana = PUNTOS_PAPEL[e] - PUNTOS_PAPEL[d.estado];
    accion(() => llamar(`/documentos/${d.id}`, { method: 'PATCH', json: { estado: e } }), { xp: gana, texto: e === 'firmado' ? '¡Sello conseguido!' : undefined });
  };

  /** Uploading a paper from a mission or from the album. When it is the last paper a mission was waiting for, the
   *  mission ticks itself: bringing the papers IS the mission («desde una misión ya subir el papel necesario»). */
  const subirPapel = async (d: Documento, f: File) => {
    await subirArchivo(d.id, f);
    const nuevo = await recargar();
    const t = nuevo?.tareas.find(x => x.id === d.tarea_id);
    const suyos = nuevo?.documentos.filter(x => x.tarea_id === d.tarea_id && !x.borrado) || [];
    if (t && !t.hecho && suyos.length && suyos.every(x => x.estado !== 'falta')) {
      marcar(t, true);
    } else if (d.estado === 'falta') {
      setAviso({ texto: '¡Papel encontrado!', xp: PUNTOS_PAPEL.subido });
    }
  };

  if (!estado) return <Pantalla>{error ? <p className="text-sm text-red-700">{error}</p> : <Loader2 className="h-6 w-6 animate-spin text-amber-500" />}</Pantalla>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-50 pb-28">
      {/* THE SCOREBOARD */}
      <header className="sticky top-0 z-30 border-b-4 border-amber-300 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 sm:px-6">
          <div className="mr-auto min-w-0">
            <h1 className="truncate text-lg font-black text-slate-900 sm:text-xl">🏰 La gincana de María Roca</h1>
            <p className="text-xs text-slate-500">para conseguir la utilidad pública de Light for Humanity</p>
          </div>
          <div className="min-w-[13rem] flex-1 sm:max-w-sm">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-black text-fuchsia-700">{nivel.emoji} Nivel {nivel.numero} · {nivel.nombre}</span>
              <span className="font-bold text-slate-500">{xp} / {xpMax} XP</span>
            </div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-fuchsia-500 transition-all duration-700" style={{ width: `${Math.round(fraccion * 100)}%` }} />
            </div>
            {nivel.siguiente && <p className="mt-0.5 text-[10px] text-slate-500">Siguiente: {nivel.siguiente.emoji} {nivel.siguiente.nombre} al {Math.round(nivel.siguiente.desde * 100)} %</p>}
          </div>
          <Button variant="ghost" className="h-9 px-2 normal-case tracking-normal" onClick={() => accion(() => llamar('/salir', { method: 'POST' })).then(onSalir)}>
            <LogOut className="mr-1 h-4 w-4" /> Salir
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 sm:px-6">
        {/* THE COUNTERS */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Contador grande={dias >= 0 ? String(dias) : '¡Ya!'} texto={dias >= 0 ? 'días para la entrega (26 feb)' : 'la fecha de entrega ha pasado'} color="fuchsia" />
          <Contador grande={String(pendientes.length)} texto="misiones pendientes" color="sky" />
          <Contador grande={String(faltan.length)} texto="papeles que faltan" color="amber" />
          <Contador grande={String(tarde.length)} texto={tarde.length ? 'misiones con retraso' : 'retrasos · ¡al día!'} color={tarde.length ? 'red' : 'emerald'} />
        </div>

        {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

        {/* THE PATH */}
        <div className="mt-4 rounded-[2rem] border-4 border-white bg-gradient-to-br from-emerald-100 to-sky-100 p-2 shadow-sm sm:p-4">
          <Camino avance={avance} actual={actual} elegida={fase} onElegir={n => { setElegida(n); setPestana('misiones'); }} />
        </div>

        {/* THE TABS */}
        <nav className="mt-5 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow-sm">
          {([
            ['misiones', 'Misiones', Swords], ['papeles', 'Papeles', FolderOpen], ['calendario', 'Calendario', CalendarDays], ['queda', 'Lo que queda', ListTodo],
          ] as const).map(([p, texto, Icono]) => (
            <Button key={p} variant="ghost" onClick={() => setPestana(p)}
              className={cn('flex-1 whitespace-nowrap rounded-xl py-2.5 normal-case tracking-normal', pestana === p ? 'bg-slate-900 text-white hover:bg-slate-800' : '')}>
              <Icono className="mr-1.5 h-4 w-4" /> {texto}
            </Button>
          ))}
        </nav>

        <div className="mt-5 rounded-[2rem] bg-white/80 p-4 shadow-sm sm:p-6">
          {pestana === 'misiones' && (
            <Misiones fase={fase} tareas={tareas} documentos={estado.documentos} borradores={estado.borradores}
              onSubir={subirPapel} onEstado={cambiarEstadoPapel} onMarcar={marcar}
              onGuardar={async (t, c) => { await llamar(`/tareas/${t.id}`, { method: 'PATCH', json: c }); await recargar(); }}
              onCrear={async c => { await llamar('/tareas', { method: 'POST', json: c }); await recargar(); }}
              onQuitar={t => accion(() => llamar(`/tareas/${t.id}`, { method: 'DELETE' }))} />
          )}
          {pestana === 'papeles' && (
            <Papeles documentos={estado.documentos} borradores={estado.borradores} tareas={tareas}
              onMision={(d, tareaId) => accion(() => llamar(`/documentos/${d.id}`, { method: 'PATCH', json: { tarea_id: tareaId } }))}
              onSubir={subirPapel}
              onEstado={cambiarEstadoPapel}
              onBorrar={d => accion(() => llamar(`/documentos/${d.id}`, { method: 'DELETE' }))}
              onRestaurar={d => accion(() => llamar(`/documentos/${d.id}`, { method: 'PATCH', json: { restaurar: true } }))}
              onDefinitivo={d => accion(() => llamar(`/documentos/${d.id}?definitivo=1`, { method: 'DELETE' }))}
              onCrear={async (categoria, titulo) => { await llamar('/documentos', { method: 'POST', json: { categoria, titulo } }); await recargar(); }}
              onQuitarArchivo={d => accion(() => llamar(`/documentos/${d.id}/archivo`, { method: 'DELETE' }))} />
          )}
          {pestana === 'calendario' && <Calendario tareas={tareas} onMarcar={marcar} />}
          {pestana === 'queda' && <LoQueQueda tareas={pendientes} faltan={faltan} onMarcar={marcar} irAPapeles={() => setPestana('papeles')} />}
        </div>

        {acceso.admin && <CambiarCodigo />}
      </main>

      <BotonFeedback />

      {aviso && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="animate-bounce rounded-2xl border-4 border-amber-300 bg-white px-5 py-3 text-center shadow-2xl">
            <p className="text-2xl font-black text-amber-600">+{aviso.xp} XP</p>
            <p className="text-sm font-bold text-slate-700">{aviso.texto}</p>
          </div>
        </div>
      )}

      {fiesta && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-6" onClick={() => setFiesta(null)}>
          <div className="max-w-sm rounded-[2rem] border-4 border-amber-300 bg-white p-6 text-center shadow-2xl">
            <p className="text-6xl">{fiesta === FASES.length ? '👑' : '🏆'}</p>
            <p className="mt-2 text-xs font-black uppercase tracking-widest text-emerald-700">¡Fase {fiesta} superada!</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{FASES[fiesta - 1].nombre}</p>
            <p className="mt-2 text-sm text-slate-600">Premio desbloqueado: <b>{FASES[fiesta - 1].premio}</b></p>
            {fiesta < FASES.length && <p className="mt-1 text-sm text-slate-600">Siguiente parada: {FASES[fiesta].emoji} {FASES[fiesta].nombre}</p>}
            <Button className="mt-5 w-full rounded-2xl py-3 normal-case tracking-normal" onClick={() => { setFiesta(null); setElegida(null); }}>¡Seguimos!</Button>
          </div>
        </div>
      )}
    </div>
  );
}

const COLORES = {
  fuchsia: 'border-fuchsia-200 text-fuchsia-700', sky: 'border-sky-200 text-sky-700', amber: 'border-amber-200 text-amber-700',
  red: 'border-red-300 text-red-700', emerald: 'border-emerald-200 text-emerald-700',
} as const;
function Contador({ grande, texto, color }: { grande: string; texto: string; color: keyof typeof COLORES }) {
  return (
    <div className={cn('rounded-2xl border-2 bg-white p-3 text-center', COLORES[color])}>
      <p className="text-3xl font-black leading-none">{grande}</p>
      <p className="mt-1 text-[11px] font-bold leading-tight text-slate-600">{texto}</p>
    </div>
  );
}

function LoQueQueda({ tareas, faltan, onMarcar, irAPapeles }: { tareas: Tarea[]; faltan: Documento[]; onMarcar: (t: Tarea, h: boolean) => void; irAPapeles: () => void }) {
  const hoy = HOY();
  const ordenadas = [...tareas].sort((a, b) => (a.fecha || '9999') < (b.fecha || '9999') ? -1 : 1);
  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div>
        <h2 className="text-xl font-black text-slate-900">⚔️ Misiones pendientes ({tareas.length})</h2>
        <ul className="mt-3 space-y-1.5">
          {ordenadas.map(t => (
            <li key={t.id} className={cn('flex items-start gap-2 rounded-xl p-2 text-sm', t.fecha && t.fecha < hoy ? 'bg-red-50' : 'bg-slate-50')}>
              <input type="checkbox" checked={false} onChange={() => onMarcar(t, true)} className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600" aria-label={t.titulo} />
              <span className="min-w-0 flex-1"><b className="text-slate-800">{t.titulo}</b>
                <span className="block text-xs text-slate-500">{FASES[t.fase - 1].emoji} Fase {t.fase} · {fechaCorta(t.fecha)}{t.responsable ? ` · ${t.responsable}` : ''}</span></span>
            </li>
          ))}
          {!tareas.length && <li className="rounded-xl bg-emerald-50 p-4 text-center font-bold text-emerald-700">¡Ninguna! 👑</li>}
        </ul>
      </div>
      <div>
        <h2 className="text-xl font-black text-slate-900">📂 Papeles que faltan ({faltan.length})</h2>
        <ul className="mt-3 space-y-1.5">
          {faltan.map(d => (
            <li key={d.id} className="rounded-xl bg-slate-50 p-2 text-sm"><b className="text-slate-800">{d.titulo}</b><span className="block text-xs text-slate-500">{d.categoria}{d.borrador ? ' · tiene borrador para firmar' : ''}</span></li>
          ))}
          {!faltan.length && <li className="rounded-xl bg-emerald-50 p-4 text-center font-bold text-emerald-700">¡Álbum completo! 📚</li>}
        </ul>
        {!!faltan.length && <Button variant="outline" className="mt-3 normal-case tracking-normal" onClick={irAPapeles}>Ir a subirlos</Button>}
      </div>
    </section>
  );
}

function CambiarCodigo() {
  const [abierto, setAbierto] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
      <Button variant="ghost" className="normal-case tracking-normal" onClick={() => setAbierto(v => !v)}><KeyRound className="mr-1 h-4 w-4" /> Código de acceso (solo administración)</Button>
      {abierto && (
        <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={async e => {
          e.preventDefault(); setMsg('');
          try { await llamar('/codigo', { method: 'PUT', json: { codigo } }); setMsg('Código guardado. Todas las sesiones abiertas se han cerrado.'); setCodigo(''); }
          catch (er: any) { setMsg(er.message); }
        }}>
          <input value={codigo} onChange={e => setCodigo(e.target.value)} autoComplete="off" placeholder="Nuevo código" className="rounded-xl border border-slate-300 px-3 py-2" />
          <Button type="submit" disabled={codigo.length < 2} className="normal-case tracking-normal">Guardar</Button>
          <p className="w-full text-xs text-slate-500">Cuanto más largo, más difícil de adivinar. Uno de dos cifras se adivina en horas aunque haya esperas entre intentos.{msg && <b className="ml-1 text-slate-800">{msg}</b>}</p>
        </form>
      )}
    </div>
  );
}

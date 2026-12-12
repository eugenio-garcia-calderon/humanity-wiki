import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Sparkles, Loader2, Trash2, ThumbsUp, ThumbsDown, Lightbulb, Bot, UserRound } from 'lucide-react';
import { cn } from '../../utils/cn';
import { miniatura } from '../../utils/miniatura';
import {
  llamar, ICONO, COLOR, ORDEN_REDES, ETIQUETA_ESTADO, fechaLarga, fechaCorta, interacciones,
  type Estado, type Publicacion, type Aprendizaje, type Red,
} from './api';

const img = (u: string | null, w = 400) => (u && u.startsWith('/uploads/') ? miniatura(u, w) : u);
const cuando = (p: Publicacion) => p.programada_at || p.versiones.find(v => v.publicada_at)?.publicada_at || p.created_at;

function Tarjeta({ p, abrir }: { p: Publicacion; abrir: () => void }) {
  const activas = p.versiones.filter(v => v.activa);
  const texto = activas.find(v => v.texto)?.texto || p.idea || 'Sin texto todavía';
  const total = activas.reduce((n, v) => n + interacciones(v.metricas), 0);
  return (
    <button type="button" onClick={abrir} className="group flex w-full gap-3 rounded-2xl bg-white p-3 text-left ring-1 ring-slate-200 transition hover:shadow-md hover:ring-slate-300">
      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {p.imagen ? <img src={img(p.imagen) || ''} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-xs font-bold text-slate-400">Sin imagen</span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', ETIQUETA_ESTADO[p.estado].clase)}>{ETIQUETA_ESTADO[p.estado].texto}</span>
          {activas.map(v => { const I = ICONO[v.red]; return <I key={v.red} className={cn('h-4 w-4', v.estado === 'error' || v.estado === 'sin_cuenta' ? 'text-red-500' : COLOR[v.red].texto)} aria-label={v.red} />; })}
          <span className="text-xs font-semibold text-slate-500">{fechaLarga(cuando(p))}</span>
        </span>
        <span className="mt-1 line-clamp-2 block text-sm font-semibold text-slate-800 group-hover:underline">{texto}</span>
        {total > 0 && <span className="mt-1 block text-xs font-bold text-emerald-700">{total} interacciones</span>}
      </span>
    </button>
  );
}

export function Bandeja({ publicaciones, abrir, nueva }: { publicaciones: Publicacion[]; abrir: (p: Publicacion) => void; nueva: () => void }) {
  const grupos: Array<{ titulo: string; ayuda: string; lista: Publicacion[] }> = [
    { titulo: 'Por aprobar', ayuda: 'Borradores: no salen hasta que los apruebes.', lista: publicaciones.filter(p => p.estado === 'borrador') },
    { titulo: 'Programadas', ayuda: 'Aprobadas, esperando su hora.', lista: publicaciones.filter(p => p.estado === 'aprobada').sort((a, b) => cuando(a).localeCompare(cuando(b))) },
    { titulo: 'Con algún error', ayuda: 'Ábrelas para ver qué ha pasado y reintentar.', lista: publicaciones.filter(p => p.estado === 'error' || p.estado === 'parcial') },
    { titulo: 'Publicadas', ayuda: 'Con sus números, que se actualizan cada pocas horas.', lista: publicaciones.filter(p => p.estado === 'publicada').slice(0, 30) },
  ];
  if (!publicaciones.length) return (
    <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-slate-200">
      <p className="text-lg font-black text-slate-900">Todavía no hay publicaciones</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Escribe una idea, sube una imagen y deja que la IA prepare un texto para cada red. Nada sale hasta que pulses «Aprobar».</p>
      <button type="button" onClick={nueva} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-black text-white hover:bg-emerald-700"><Plus className="h-4 w-4" /> Nueva publicación</button>
    </div>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {grupos.filter(g => g.lista.length).map(g => (
        <section key={g.titulo}>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">{g.titulo} <span className="text-slate-400">({g.lista.length})</span></h2>
          <p className="mb-2 text-xs text-slate-500">{g.ayuda}</p>
          <div className="space-y-2">{g.lista.map(p => <Tarjeta key={p.id} p={p} abrir={() => abrir(p)} />)}</div>
        </section>
      ))}
    </div>
  );
}

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const clave = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export function Calendario({ publicaciones, abrir, nuevaEn }: { publicaciones: Publicacion[]; abrir: (p: Publicacion) => void; nuevaEn: (fecha: string) => void }) {
  const [mes, setMes] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const dias = useMemo(() => {
    const primero = (mes.getDay() + 6) % 7; // Monday first
    const n = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((primero + n) / 7) * 7 }, (_, i) => {
      const dia = i - primero + 1;
      return dia >= 1 && dia <= n ? new Date(mes.getFullYear(), mes.getMonth(), dia) : null;
    });
  }, [mes]);
  const porDia = useMemo(() => {
    const m = new Map<string, Publicacion[]>();
    for (const p of publicaciones) { const k = clave(new Date(cuando(p))); m.set(k, [...(m.get(k) || []), p]); }
    return m;
  }, [publicaciones]);
  const hoy = clave(new Date());
  return (
    <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-200 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-slate-200 hover:ring-slate-400"><ChevronLeft className="h-4 w-4" /></button>
        <h2 className="text-lg font-black text-slate-900">{(t => t.charAt(0).toUpperCase() + t.slice(1))(mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }))}</h2>
        <button type="button" aria-label="Mes siguiente" onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-slate-200 hover:ring-slate-400"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-black text-slate-400">{DIAS.map(d => <div key={d} className="py-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {dias.map((d, i) => {
          if (!d) return <div key={i} className="min-h-[92px] rounded-xl bg-slate-50/50" />;
          const lista = porDia.get(clave(d)) || [];
          const pasado = d.getTime() < new Date().setHours(0, 0, 0, 0);
          return (
            <div key={i} className={cn('group relative min-h-[92px] rounded-xl p-1.5 ring-1', clave(d) === hoy ? 'bg-amber-50 ring-amber-300' : 'bg-white ring-slate-100')}>
              <div className="flex items-center justify-between">
                <span className={cn('text-xs font-black', clave(d) === hoy ? 'text-amber-800' : 'text-slate-500')}>{d.getDate()}</span>
                {!pasado && (
                  <button type="button" aria-label={`Nueva publicación el ${d.toLocaleDateString('es-ES')}`}
                    onClick={() => { const f = new Date(d); f.setHours(10, 0, 0, 0); nuevaEn(f.toISOString()); }}
                    className="grid h-6 w-6 place-items-center rounded-full text-slate-400 opacity-0 hover:bg-slate-100 hover:text-slate-800 focus:opacity-100 group-hover:opacity-100"><Plus className="h-3.5 w-3.5" /></button>
                )}
              </div>
              <div className="mt-1 space-y-1">
                {lista.slice(0, 3).map(p => (
                  <button key={p.id} type="button" onClick={() => abrir(p)} className={cn('flex w-full items-center gap-1 truncate rounded-md px-1.5 py-1 text-left text-[11px] font-bold', ETIQUETA_ESTADO[p.estado].clase)}>
                    {p.versiones.filter(v => v.activa).slice(0, 2).map(v => { const I = ICONO[v.red]; return <I key={v.red} className="h-3 w-3 shrink-0" />; })}
                    <span className="truncate">{new Date(cuando(p)).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} {p.idea || p.versiones[0]?.texto || ''}</span>
                  </button>
                ))}
                {lista.length > 3 && <span className="block px-1 text-[11px] font-bold text-slate-500">+{lista.length - 3} más</span>}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500">Pulsa el «+» de un día para preparar una publicación para esa fecha (a las 10:00; la hora se cambia dentro).</p>
    </div>
  );
}

const TIPOS = [
  { tipo: 'funciona', titulo: 'Lo que funciona', Icono: ThumbsUp, clase: 'text-emerald-700 bg-emerald-50 ring-emerald-200' },
  { tipo: 'no_funciona', titulo: 'Lo que no funciona', Icono: ThumbsDown, clase: 'text-red-700 bg-red-50 ring-red-200' },
  { tipo: 'idea', titulo: 'Ideas para probar', Icono: Lightbulb, clase: 'text-amber-800 bg-amber-50 ring-amber-200' },
] as const;

export function Aprendizajes({ estado }: { estado: Estado }) {
  const [lista, setLista] = useState<Aprendizaje[] | null>(null);
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState<Aprendizaje['tipo']>('funciona');
  const [red, setRed] = useState<Red | ''>('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const cargar = () => llamar<{ aprendizajes: Aprendizaje[] }>('/aprendizajes').then(r => setLista(r.aprendizajes)).catch(e => setAviso(e.message));
  useEffect(() => { cargar(); }, []);
  const anadir = async () => {
    if (!texto.trim()) return;
    setOcupado(true); setAviso('');
    try { await llamar('/aprendizajes', { metodo: 'POST', cuerpo: { texto, tipo, red: red || null } }); setTexto(''); await cargar(); }
    catch (e: any) { setAviso(e.message); } finally { setOcupado(false); }
  };
  const pedirIA = async () => {
    setOcupado(true); setAviso('');
    try { const r = await llamar<{ nuevos: number }>('/ia/aprender', { metodo: 'POST' }); setAviso(r.nuevos ? `La IA ha apuntado ${r.nuevos} conclusiones a partir de los números.` : 'La IA no ha sacado conclusiones nuevas.'); await cargar(); }
    catch (e: any) { setAviso(e.message); } finally { setOcupado(false); }
  };
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <p className="text-sm text-slate-600">Lo que vayáis aprendiendo de cada publicación. <b>La IA lo lee antes de proponer cada texto</b>, así que cuanto más concreto («los vídeos de obra con personas tienen el doble de comentarios»), mejor.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <select value={tipo} onChange={e => setTipo(e.target.value as Aprendizaje['tipo'])} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-700">
            {TIPOS.map(t => <option key={t.tipo} value={t.tipo}>{t.titulo}</option>)}
          </select>
          <select value={red} onChange={e => setRed(e.target.value as Red | '')} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-700">
            <option value="">Todas las redes</option>
            {ORDEN_REDES.map(r => <option key={r} value={r}>{estado.redes[r].nombre}</option>)}
          </select>
          <input value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') anadir(); }} placeholder="Qué habéis visto…"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400" />
          <button type="button" onClick={anadir} disabled={ocupado || !texto.trim()} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white hover:bg-slate-700 disabled:opacity-40">Apuntar</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={pedirIA} disabled={ocupado || !estado.ia} className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-black text-white hover:bg-violet-800 disabled:opacity-40">
            {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Que la IA saque conclusiones de los números
          </button>
          {aviso && <span className="text-sm font-semibold text-slate-600">{aviso}</span>}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {TIPOS.map(({ tipo: t, titulo, Icono, clase }) => {
          const deEste = (lista || []).filter(a => a.tipo === t);
          return (
            <section key={t} className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
              <h2 className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-black ring-1', clase)}><Icono className="h-4 w-4" /> {titulo} <span className="opacity-60">{deEste.length}</span></h2>
              <ul className="mt-3 space-y-2">
                {deEste.map(a => (
                  <li key={a.id} className="group flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-800">
                    {a.autor === 'ia' ? <Bot className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-label="Lo apuntó la IA" /> : <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-label="Lo apuntó una persona" />}
                    <span className="flex-1">{a.texto}{a.red && <span className={cn('ml-1 text-xs font-bold', COLOR[a.red].texto)}>· {estado.redes[a.red]?.nombre}</span>}<span className="block text-xs text-slate-400">{fechaCorta(a.created_at)}</span></span>
                    <button type="button" aria-label="Quitar" onClick={async () => { await llamar(`/aprendizajes/${a.id}`, { metodo: 'DELETE' }).catch(() => {}); cargar(); }}
                      className="rounded-md p-1 text-slate-400 opacity-0 hover:bg-white hover:text-slate-700 focus:opacity-100 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
                {lista && !deEste.length && <li className="text-sm text-slate-400">Nada todavía.</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

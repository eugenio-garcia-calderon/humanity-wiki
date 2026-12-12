import { useEffect, useState } from 'react';
import { RefreshCw, Loader2, ExternalLink, Trash2, MessageCircle, AtSign } from 'lucide-react';
import { cn } from '../../utils/cn';
import { llamar, ICONO, COLOR, fechaCorta, interacciones, type CuentaConNumeros, type Persona, type Red } from './api';

const num = (n: number | null | undefined) => (n ?? 0).toLocaleString('es-ES');

/** Followers over time: one line, the title names it, a tooltip on hover (no legend needed for one series). */
function Serie({ serie, red }: { serie: CuentaConNumeros['serie']; red: Red }) {
  const puntos = serie.filter(s => s.seguidores !== null) as Array<{ dia: string; seguidores: number }>;
  const [sobre, setSobre] = useState<number | null>(null);
  if (puntos.length < 2) return <p className="flex h-28 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-500">La línea aparece con dos días de datos (se toma una foto al día).</p>;
  const W = 520, H = 120, P = 6;
  const min = Math.min(...puntos.map(p => p.seguidores)), max = Math.max(...puntos.map(p => p.seguidores));
  const x = (i: number) => P + (i / (puntos.length - 1)) * (W - 2 * P);
  const y = (v: number) => H - P - (max === min ? 0.5 : (v - min) / (max - min)) * (H - 2 * P);
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.seguidores).toFixed(1)}`).join(' ');
  const s = sobre !== null ? puntos[sobre] : null;
  return (
    <div className="relative">
      {/* Stretched to the card's width (preserveAspectRatio="none"); lines keep 2 px with non-scaling strokes, and the
          hover dot is an HTML element so it stays round. */}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-28 w-full" role="img" aria-label={`Seguidores: de ${num(puntos[0].seguidores)} a ${num(puntos[puntos.length - 1].seguidores)}`} onMouseLeave={() => setSobre(null)}>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} className="stroke-slate-200" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <path d={d} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={cn('stroke-current', COLOR[red].texto)} />
        {s && <line x1={x(sobre!)} x2={x(sobre!)} y1={P} y2={H - P} className="stroke-slate-300" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
        {puntos.map((_, i) => <rect key={i} x={x(i) - (W / puntos.length) / 2} y={0} width={W / puntos.length} height={H} fill="transparent" onMouseEnter={() => setSobre(i)} />)}
      </svg>
      {s && <span aria-hidden className={cn('pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white', COLOR[red].fondo)} style={{ left: `${(x(sobre!) / W) * 100}%`, top: `${(y(s.seguidores) / H) * 100}%` }} />}
      {s && <span className="pointer-events-none absolute -top-2 right-0 rounded-lg bg-slate-900 px-2 py-1 text-xs font-bold text-white">{fechaCorta(s.dia)}: {num(s.seguidores)} seguidores</span>}
    </div>
  );
}

export function Estadisticas({ hayCuentas }: { hayCuentas: boolean }) {
  const [cuentas, setCuentas] = useState<CuentaConNumeros[] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const cargar = () => llamar<{ cuentas: CuentaConNumeros[] }>('/estadisticas').then(r => setCuentas(r.cuentas)).catch(e => setAviso(e.message));
  useEffect(() => { cargar(); }, []);
  const actualizar = async () => {
    setOcupado(true); setAviso('');
    try { const r = await llamar<{ errores: string[] }>('/estadisticas/actualizar', { metodo: 'POST' }); setAviso(r.errores.length ? r.errores.join(' · ') : 'Números actualizados.'); await cargar(); }
    catch (e: any) { setAviso(e.message); } finally { setOcupado(false); }
  };
  if (!hayCuentas) return <p className="rounded-3xl bg-white p-8 text-center text-sm text-slate-600 ring-1 ring-slate-200">Conecta Facebook e Instagram en «Cuentas» y aquí aparecerán los seguidores, su evolución y cómo funciona cada publicación.</p>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={actualizar} disabled={ocupado} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white hover:bg-slate-700 disabled:opacity-50">
          {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Actualizar números
        </button>
        <span className="text-xs text-slate-500">Se actualizan solos cada 6 horas.</span>
        {aviso && <span className="text-sm font-semibold text-slate-700">{aviso}</span>}
      </div>
      {(cuentas || []).map(c => {
        const Icono = ICONO[c.red];
        const ultimo = [...c.serie].reverse().find(s => s.seguidores !== null);
        const hace30 = c.serie.find(s => new Date(s.dia).getTime() >= Date.now() - 31 * 864e5 && s.seguidores !== null);
        const cambio = ultimo && hace30 ? (ultimo.seguidores || 0) - (hace30.seguidores || 0) : null;
        const media = c.recientes.length ? c.recientes.reduce((n, r) => n + interacciones(r), 0) / c.recientes.length : 0;
        const tasa = ultimo?.seguidores ? (media / ultimo.seguidores) * 100 : null;
        const mejores = [...c.recientes].sort((a, b) => interacciones(b) - interacciones(a));
        return (
          <section key={c.id} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn('grid h-10 w-10 place-items-center rounded-full text-white', COLOR[c.red].fondo)}><Icono className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-black text-slate-900">{c.nombre || c.usuario}</h2>
                <p className="text-xs text-slate-500">{c.leida_at ? `Leído ${new Date(c.leida_at).toLocaleString('es-ES')}` : 'Sin leer todavía'}</p>
              </div>
              <dl className="grid grid-cols-3 gap-4 text-right">
                <div><dt className="text-[11px] font-bold uppercase text-slate-500">Seguidores</dt><dd className="text-xl font-black tabular-nums text-slate-900">{ultimo ? num(ultimo.seguidores) : '—'}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase text-slate-500">30 días</dt><dd className={cn('text-xl font-black tabular-nums', cambio === null ? 'text-slate-400' : cambio >= 0 ? 'text-emerald-700' : 'text-red-700')}>{cambio === null ? '—' : `${cambio >= 0 ? '+' : ''}${num(cambio)}`}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase text-slate-500" title="Interacciones medias por publicación entre seguidores">Engagement</dt><dd className="text-xl font-black tabular-nums text-slate-900">{tasa === null ? '—' : `${tasa.toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`}</dd></div>
              </dl>
            </div>
            <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-slate-500">Seguidores</h3>
            <Serie serie={c.serie} red={c.red} />
            <h3 className="mt-4 text-xs font-black uppercase tracking-wider text-slate-500">Últimas publicaciones, de la que más interacción tuvo a la que menos</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-xs text-slate-500"><tr><th className="py-1.5 font-bold">Publicación</th><th className="font-bold">Fecha</th><th className="text-right font-bold">Me gusta</th><th className="text-right font-bold">Coment.</th><th className="text-right font-bold">Compart.</th>{c.red === 'instagram' && <th className="text-right font-bold">Alcance</th>}</tr></thead>
                <tbody>
                  {mejores.slice(0, 12).map(r => (
                    <tr key={r.id} className="border-t border-slate-100">
                      <td className="max-w-[320px] py-2 pr-3"><a href={r.enlace} target="_blank" rel="noopener noreferrer" className="line-clamp-1 font-semibold text-slate-800 hover:underline">{r.texto || '(sin texto)'} <ExternalLink className="inline h-3 w-3" /></a></td>
                      <td className="whitespace-nowrap text-slate-500">{fechaCorta(r.fecha)}</td>
                      <td className="text-right tabular-nums">{num(r.me_gusta)}</td><td className="text-right tabular-nums">{num(r.comentarios)}</td><td className="text-right tabular-nums">{num(r.compartidos)}</td>
                      {c.red === 'instagram' && <td className="text-right tabular-nums text-slate-500">{r.alcance == null ? '—' : num(r.alcance)}</td>}
                    </tr>
                  ))}
                  {!c.recientes.length && <tr><td colSpan={6} className="py-4 text-center text-slate-400">Pulsa «Actualizar números».</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

const perfil = (p: Persona) => p.red === 'instagram' && p.usuario ? `https://www.instagram.com/${encodeURIComponent(p.usuario)}/` : null;

export function Comunidad({ hayCuentas }: { hayCuentas: boolean }) {
  const [datos, setDatos] = useState<{ personas: Persona[]; leida_at: string | null } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const cargar = () => llamar<{ personas: Persona[]; leida_at: string | null }>('/personas').then(setDatos).catch(e => setAviso(e.message));
  useEffect(() => { cargar(); }, []);
  const actualizar = async () => {
    setOcupado(true); setAviso('');
    try { const r = await llamar<{ personas: number; errores: string[] }>('/personas/actualizar', { metodo: 'POST' }); setAviso(r.errores.length ? r.errores.join(' · ') : `${r.personas} personas en la lista.`); await cargar(); }
    catch (e: any) { setAviso(e.message); } finally { setOcupado(false); }
  };
  const guardarNotas = (id: string, notas: string) => llamar(`/personas/${id}`, { metodo: 'PATCH', cuerpo: { notas } }).catch(e => setAviso(e.message));
  const olvidar = async (p: Persona) => { await llamar(`/personas/${p.id}`, { metodo: 'DELETE' }).catch(e => setAviso(e.message)); cargar(); };
  if (!hayCuentas) return <p className="rounded-3xl bg-white p-8 text-center text-sm text-slate-600 ring-1 ring-slate-200">Conecta Facebook e Instagram en «Cuentas» y aquí aparecerá la gente que más interactúa con vosotros.</p>;
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-5 text-sm text-slate-600 ring-1 ring-slate-200">
        Las personas que <b>comentan</b> vuestras publicaciones o os <b>mencionan</b>, ordenadas por cuánto se implican (una mención cuenta doble). Se revisa sola una vez a la semana.
        Instagram y Facebook no dan la lista de seguidores ni quién da «me gusta»: eso solo se ve en sus apps.
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={actualizar} disabled={ocupado} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white hover:bg-slate-700 disabled:opacity-50">
            {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Revisar ahora
          </button>
          {datos?.leida_at && <span className="text-xs text-slate-500">Última revisión: {new Date(datos.leida_at).toLocaleString('es-ES')}</span>}
          {aviso && <span className="text-sm font-semibold text-slate-700">{aviso}</span>}
        </div>
      </div>
      <ol className="space-y-2">
        {(datos?.personas || []).map((p, i) => {
          const Icono = ICONO[p.red]; const enlace = perfil(p);
          return (
            <li key={p.id} className="rounded-2xl bg-white ring-1 ring-slate-200">
              <button type="button" onClick={() => setAbierta(abierta === p.id ? null : p.id)} aria-expanded={abierta === p.id} className="flex w-full items-center gap-3 p-3 text-left">
                <span className="w-7 text-right text-sm font-black tabular-nums text-slate-400">{i + 1}</span>
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black text-white', COLOR[p.red].fondo)}>{(p.usuario || p.nombre || '?').charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate font-black text-slate-900"><Icono className={cn('h-4 w-4 shrink-0', COLOR[p.red].texto)} /> {p.usuario ? `@${p.usuario}` : p.nombre}</span>
                  <span className="block text-xs text-slate-500">Última vez {fechaCorta(p.ultima_at)}{p.notas ? ` · ${p.notas.slice(0, 60)}` : ''}</span>
                </span>
                <span className="flex items-center gap-3 text-sm font-bold tabular-nums text-slate-700">
                  <span className="inline-flex items-center gap-1" title="Comentarios"><MessageCircle className="h-4 w-4 text-slate-400" /> {p.comentarios}</span>
                  <span className="inline-flex items-center gap-1" title="Menciones"><AtSign className="h-4 w-4 text-slate-400" /> {p.menciones}</span>
                </span>
              </button>
              {abierta === p.id && (
                <div className="space-y-3 border-t border-slate-100 p-4">
                  <ul className="space-y-1.5">
                    {p.ultimas.map((u, k) => (
                      <li key={k} className="text-sm text-slate-700"><span className="text-xs font-bold text-slate-400">{u.tipo === 'mencion' ? 'Mención' : 'Comentario'} · {fechaCorta(u.fecha)}</span><br />«{u.texto}» {u.enlace && <a href={u.enlace} target="_blank" rel="noopener noreferrer" className="text-xs font-bold underline">ver</a>}</li>
                    ))}
                  </ul>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500">Notas vuestras</span>
                    <textarea defaultValue={p.notas} onBlur={e => { if (e.target.value !== p.notas) guardarNotas(p.id, e.target.value); }} rows={2}
                      placeholder="Quién es, de qué la conocéis, qué le interesa…" className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-slate-400" />
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {enlace && <a href={enlace} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white hover:bg-slate-700">Abrir su perfil <ExternalLink className="h-4 w-4" /></a>}
                    <button type="button" onClick={() => olvidar(p)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"><Trash2 className="h-4 w-4" /> Olvidar a esta persona</button>
                    <span className="text-xs text-slate-400">Si pide que la borréis, esto la borra del todo. Si vuelve a comentar, reaparecerá.</span>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {datos && !datos.personas.length && <li className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 ring-1 ring-slate-200">Todavía nadie. Pulsa «Revisar ahora» después de conectar las cuentas.</li>}
      </ol>
    </div>
  );
}

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, Boxes, Clapperboard, FolderKanban, Newspaper, Store, Users } from 'lucide-react';
import { Desplegable } from './Saber';
import { FLUJOS, type Sistema } from './sistemas';
import { PROVEEDOR } from '../../../data/redIntercambio';
import { miniatura } from '../../../utils/miniatura';
import type { ProyectoPortada } from '../portadaEscaparate';

// ============================================================================
// DISEÑO 5: THE MENU OF AN AREA IN SYSTEM MODE (2026-12-15, 11:39, Eugenio)
// ============================================================================
// «En el menú derecho te dice aprendizajes… te pone ahí un link… y ahí te dice los niveles. Luego te dice pues igual
// sistemas… una lista de todos los sistemas que tienes que tener. Te dice proveedores… dentro de nuestra red… personas…
// proyectos, vídeos… contenido… una especie de menú cuando se pincha energía, que te dice todas las opciones que tienes
// para empezar a navegar… y que cada uno pinche lo que necesite.» Every entry is a call that opens in place
// (`Desplegable`), closed at first; the systems open by themselves when a component is chosen on the map.

type Video = { id: string; titulo: string; miniatura: string; proyectos: Array<{ titulo: string; url: string }> };
type Noticia = { titulo: string; url: string; medio: string; fechaTexto: string | null; imagen: string | null; video: boolean; proyectos: Array<{ titulo: string; url: string }> };

/** The videos and the press of the site, once per visit: the menu shows those of the area's projects. */
let pedido: Promise<{ videos: Video[]; noticias: Noticia[] }> | null = null;
function useNoticias(raizId: string | null) {
  const [datos, setDatos] = useState<{ videos: Video[]; noticias: Noticia[] } | null>(null);
  useEffect(() => {
    if (!raizId) { setDatos({ videos: [], noticias: [] }); return; }
    let vivo = true;
    pedido ||= fetch(`/api/sitio/noticias/${encodeURIComponent(raizId)}`).then(r => (r.ok ? r.json() : null))
      .then(j => ({ videos: Array.isArray(j?.videos) ? j.videos : [], noticias: Array.isArray(j?.noticias) ? j.noticias : [] }))
      .catch(() => { pedido = null; return { videos: [], noticias: [] }; });
    pedido.then(d => { if (vivo) setDatos(d); });
    return () => { vivo = false; };
  }, [raizId]);
  return datos;
}

const ICONO = 'h-5 w-5';

export function PanelSistema({ sistema, nombre, aprender, sistemas, abrirSistemas, personas, proyectos, enlaceProyecto, raizId }: {
  sistema: Sistema;
  /** Where: «una aldea» (the scale's own words). */
  nombre: string;
  aprender: ReactNode;
  /** The list of systems (the area's solutions, drawn by the panel). */
  sistemas: ReactNode;
  /** Open by a component chosen on the map. */
  abrirSistemas: boolean;
  personas: ReactNode;
  proyectos: ProyectoPortada[];
  enlaceProyecto: (p: ProyectoPortada) => string;
  raizId: string | null;
}) {
  const datos = useNoticias(raizId);
  const urls = new Set(proyectos.map(p => p.url));
  const deAqui = (lista: Array<{ url: string }>) => lista.some(x => urls.has(x.url));
  const videos = (datos?.videos || []).filter(v => deAqui(v.proyectos));
  const noticias = (datos?.noticias || []).filter(n => !n.video && deAqui(n.proyectos));
  const proveedores = sistema.proveedores.map(id => PROVEEDOR[id]).filter(Boolean);
  const vacio = (t: string) => <p className="px-4 py-4 text-[14px] leading-snug text-white/75 sm:px-5">{t}</p>;
  return (
    // A menu: the calls sit close together, one under another.
    <div className="[&>section]:mt-2.5">
      {/* What runs on the map, by colour */}
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Flujos en el mapa">
        {Object.entries(FLUJOS).filter(([k]) => sistema.flujos.some(f => f.tipo === k)).map(([k, f]) => (
          <li key={k} className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-600" title={f.texto}>
            <span aria-hidden className="h-1 w-5 rounded-full" style={{ background: f.color }} />{f.nombre}
          </li>
        ))}
      </ul>

      {aprender}

      <Desplegable key={abrirSistemas ? 'abierto' : 'cerrado'} inicial={abrirSistemas} icono={<Boxes className={ICONO} />} titulo="Sistemas"
        texto={`Lo que tiene que tener ${nombre}: ${sistema.componentes.map(c => c.nombre.toLowerCase()).slice(0, 3).join(', ')}…`}>
        <div className="bg-white p-3 sm:p-4">{sistemas}</div>
      </Desplegable>

      <Desplegable icono={<Store className={ICONO} />} titulo="Proveedores" texto="Quién lo ofrece dentro de nuestra red">
        <ul className="grid gap-px bg-white/10">
          {proveedores.map(p => (
            <li key={p.id}>
              <a href={p.pagina || '/economia/red-de-intercambio'} className="group flex min-h-[64px] items-center gap-3 bg-[var(--noche)] px-4 py-3 hover:bg-[rgb(60_46_118)] sm:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-black">{p.nombre}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-white/80">{[p.lugar, p.garante && `Garante: ${p.garante.nombre}`].filter(Boolean).join(' · ')}</span>
                </span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-white/60 group-hover:text-white" />
              </a>
            </li>
          ))}
          <li>
            <a href="/economia/red-de-intercambio" className="flex min-h-[56px] items-center gap-2 bg-[var(--noche)] px-4 text-[14px] font-black text-[rgb(252_228_56)] hover:bg-[rgb(60_46_118)] sm:px-5">
              ¿Ofreces algo de esto? Hazte proveedor de la Red de Intercambio
            </a>
          </li>
        </ul>
      </Desplegable>

      <Desplegable icono={<Users className={ICONO} />} titulo="Personas" texto="Quién trabaja en esto en la asociación">
        <div className="bg-white p-3 sm:p-4">{personas || <p className="text-[14px] text-slate-600">Todavía no hay nadie en esta área. ¿Te sumas?</p>}</div>
      </Desplegable>

      <Desplegable icono={<FolderKanban className={ICONO} />} titulo="Proyectos" texto={proyectos.length ? `${proyectos.length} ${proyectos.length === 1 ? 'proyecto' : 'proyectos'} de la asociación` : 'Los proyectos de la asociación'}>
        {proyectos.length ? (
          <ul className="grid gap-px bg-white/10">
            {proyectos.map(p => (
              <li key={p.pagina}>
                <a href={enlaceProyecto(p)} className="group flex min-h-[64px] items-center gap-3 bg-[var(--noche)] px-4 py-3 hover:bg-[rgb(60_46_118)] sm:px-5">
                  {p.portada
                    ? <img src={miniatura(p.portada, 160)} alt="" loading="lazy" className="h-11 w-16 shrink-0 rounded-lg object-cover" />
                    : <span className="h-11 w-16 shrink-0 rounded-lg bg-white/10" />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-black leading-snug">{p.titulo}</span>
                    {p.descripcion && <span className="mt-0.5 line-clamp-1 block text-[13px] text-white/75">{p.descripcion}</span>}
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-white/60 group-hover:text-white" />
                </a>
              </li>
            ))}
          </ul>
        ) : vacio('Todavía no hay proyectos en marcha en esta área.')}
      </Desplegable>

      <Desplegable icono={<Clapperboard className={ICONO} />} titulo="Vídeos" texto={datos ? (videos.length ? `${videos.length} ${videos.length === 1 ? 'vídeo' : 'vídeos'} de estos proyectos` : 'Los vídeos de estos proyectos') : 'Cargando…'}>
        {videos.length ? (
          <ul className="grid grid-cols-2 gap-2 p-3 sm:p-4">
            {videos.slice(0, 8).map(v => (
              <li key={v.id}>
                <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="group block">
                  <img src={v.miniatura} alt="" loading="lazy" className="aspect-video w-full rounded-xl object-cover ring-1 ring-white/10 transition-opacity group-hover:opacity-90" />
                  <span className="mt-1 line-clamp-2 block text-[13px] font-bold leading-snug text-white/90">{v.titulo}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : vacio(datos ? 'Todavía no hay vídeos de estos proyectos.' : 'Cargando…')}
      </Desplegable>

      <Desplegable icono={<Newspaper className={ICONO} />} titulo="Contenido" texto={datos ? (noticias.length ? `${noticias.length} ${noticias.length === 1 ? 'artículo' : 'artículos'} en prensa sobre estos proyectos` : 'Artículos y prensa sobre estos proyectos') : 'Cargando…'}>
        {noticias.length ? (
          <ul className="grid gap-px bg-white/10">
            {noticias.slice(0, 10).map(n => (
              <li key={n.url}>
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-[56px] items-center gap-3 bg-[var(--noche)] px-4 py-3 hover:bg-[rgb(60_46_118)] sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-black uppercase tracking-wider text-[rgb(236_210_130)]">{n.medio}{n.fechaTexto ? ` · ${n.fechaTexto}` : ''}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[14px] font-bold leading-snug">{n.titulo}</span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-white/60 group-hover:text-white" />
                </a>
              </li>
            ))}
          </ul>
        ) : vacio(datos ? 'Todavía no hay artículos sobre estos proyectos.' : 'Cargando…')}
      </Desplegable>
    </div>
  );
}

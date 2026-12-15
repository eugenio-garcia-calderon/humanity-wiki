import CuentaMenu from './CuentaMenu';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Menu as Tres, X, Home, Mail, Phone, MapPin, ShoppingBag, ShoppingCart, Info, Users, Calendar, Star,
  Heart, BookOpen, Briefcase, Camera, Globe, MessageCircle, Send, Newspaper, Leaf, Sparkles, Lightbulb,
  HelpCircle, Image, Video, Music, Gift, Tag, Award, Building2, Rocket, Handshake, Coffee, Store,
  FileText, Download, ExternalLink, Instagram, Facebook, Linkedin, Youtube, Twitter, Github, Search, Landmark,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useLocation } from 'react-router-dom';
import { miniatura } from '../../utils/miniatura';
import {
  type Sitio, type Enlace, type Destino, type DocLegal, type Tamano,
  NOMBRES_LEGALES, textoLegal, textoSobre,
} from './sitioWeb';
import AltaBoletin from './AltaBoletin';
import { responsableDe } from './formularios';
import { pedirRutas } from '../../utils/rutasLegibles';

// ============================================================================
// EL MENÚ Y EL PIE, COMO SE VEN (2026-10-02)
// ============================================================================
// Lo pintan la página publicada, el servidor (dentro del HTML, para que salga
// con el título y no un segundo después) y la vista previa del creador. Por
// eso aquí no hay ganchos ni nada del navegador:
//
//   · Las tres rayas son un `<details>`: se abren y se cierran sin JavaScript.
//   · Los textos legales son ventanas que abre `:target` (`#aviso-legal`):
//     tampoco necesitan JavaScript, y cada una tiene su dirección.
//   · «Teléfono o escritorio» se decide por el ANCHO DEL MARCO (`@container`),
//     no por el de la pantalla: así la vista previa del creador enseña la
//     versión de teléfono dentro de una caja de 375 px.
//   · Una excepción (2026-10-18): la barra mide si sus enlaces caben y, si no,
//     se pliega también en una pantalla ancha. Ver `useApretado`.

/** Los iconos que se pueden poner en un enlace. Pocos y a propósito: esto va
 *  en lo primero que baja una web publicada, y la lista entera de la
 *  plataforma pesa 78 KB. */
export const ICONOS_MENU: Record<string, typeof Home> = {
  Home, Mail, Phone, MapPin, ShoppingBag, ShoppingCart, Store, Info, Users, Calendar, Star, Heart,
  BookOpen, Briefcase, Camera, Globe, MessageCircle, Send, Newspaper, Leaf, Sparkles, Lightbulb,
  HelpCircle, Image, Video, Music, Gift, Tag, Award, Building2, Rocket, Handshake, Coffee, FileText,
  Download, ExternalLink, Instagram, Facebook, Linkedin, Youtube, Twitter, Github,
};

export function IconoMenu({ valor, tamano, horizontal, alt }: {
  valor?: string; tamano: number;
  /** Un logotipo ancho (`menu.logoHorizontal`): a la altura de siempre, entero y sin recortar. */
  horizontal?: boolean;
  /** Con el nombre dentro del logotipo y sin texto al lado, el logotipo es el nombre del enlace. */
  alt?: string;
}) {
  if (!valor) return null;
  if (valor.startsWith('lucide:')) {
    const I = ICONOS_MENU[valor.slice(7)];
    return I ? <I style={{ width: tamano, height: tamano }} strokeWidth={1.9} className="shrink-0" /> : null;
  }
  if (/^(https?:|\/)/.test(valor) && horizontal) {
    // Hasta seis veces más ancho que alto: «SolarCrowd» mide unas 6:1. La miniatura se pide
    // por ese ancho, no por el alto, o saldría borrosa.
    return <img src={miniatura(valor, tamano * 6)} alt={alt || ''} style={{ height: tamano, width: 'auto', maxWidth: tamano * 6 }} className="shrink-0 object-contain" />;
  }
  if (/^(https?:|\/)/.test(valor)) return <img src={miniatura(valor, tamano)} alt="" style={{ width: tamano, height: tamano }} className="shrink-0 rounded object-cover" />;
  return <span style={{ fontSize: Math.round(tamano * 0.9), lineHeight: 1 }} className="shrink-0">{valor}</span>;
}

/** Cómo se arman las direcciones en este sitio: en un dominio propio la raíz
 *  es `/`, dentro de humanity.wiki es `/@quien/p/…`. */
export type Rutas = {
  enlacePagina: (id: string) => string;
  /** La página propia de una base de datos: `/bd/:tabla/:nombre`. */
  enlaceBd?: (tabla: string, titulo?: string) => string;
  /** La página de resultados del buscador del sitio. */
  enlaceBuscar?: () => string;
  raizId?: string | null;
};

export function hrefDe(d: Destino, rutas: Rutas): string {
  switch (d?.tipo) {
    case 'inicio': return rutas.raizId ? rutas.enlacePagina(rutas.raizId) : '/';
    case 'pagina': return rutas.enlacePagina(d.id);
    case 'seccion': return `#b-${d.bloque}`;
    case 'basedatos':
      if (d.modo === 'scroll' && d.bloque) return `#b-${d.bloque}`;
      return rutas.enlaceBd ? rutas.enlaceBd(d.tabla, d.titulo) : '#';
    case 'legal': return `#${d.doc}`;
    case 'contacto': return '#contacto';
    case 'url': return d.url || '#';
    default: return '#';
  }
}

/** Una dirección de este mismo sitio se abre sin recargar (ver `VistaPagina`). */
const esInterno = (d: Destino, nueva?: boolean) => !nueva && (d?.tipo === 'inicio' || d?.tipo === 'pagina' || (d?.tipo === 'basedatos' && d.modo === 'pagina'));
/** Una pestaña nueva: la que se pidió, o una dirección de otra web. Bajar por la misma página nunca la abre. */
const esFuera = (d: Destino, nueva?: boolean) => (d?.tipo === 'url' && /^https?:/.test(d.url || ''))
  || (!!nueva && d?.tipo !== 'seccion' && d?.tipo !== 'contacto' && d?.tipo !== 'legal' && !(d?.tipo === 'basedatos' && d.modo === 'scroll'));

const MEDIDAS: Record<Tamano, { alto: number; logo: number; letra: string; caja: string; icono: number }> = {
  pequeno: { alto: 56, logo: 28, letra: 'text-[13px]', caja: 'h-8 px-2.5', icono: 14 },
  // 44 px de alto: el mínimo para un dedo (ronda 3 del evaluador).
  mediano: { alto: 68, logo: 36, letra: 'text-base', caja: 'h-11 px-3.5', icono: 16 },
  grande: { alto: 84, logo: 44, letra: 'text-base', caja: 'h-12 px-4', icono: 18 },
};

function EnlaceMenu({ e, rutas, tamano, acento, lleno }: {
  e: Enlace; rutas: Rutas; tamano: Tamano; acento: string;
  /** En la lista de las tres rayas, a todo lo ancho. */
  lleno?: boolean;
}) {
  const m = MEDIDAS[tamano];
  const boton = e.estilo === 'boton';
  return (
    <a href={hrefDe(e.destino, rutas)}
      data-interno={esInterno(e.destino, e.nuevaPestana) ? '' : undefined}
      target={esFuera(e.destino, e.nuevaPestana) ? '_blank' : undefined}
      rel={esFuera(e.destino, e.nuevaPestana) ? 'noopener noreferrer' : undefined}
      style={boton ? { background: acento, color: textoSobre(acento) } : undefined}
      className={cn('inline-flex items-center gap-2 rounded-lg font-bold whitespace-nowrap transition-opacity',
        m.letra, m.caja, lleno && 'w-full', boton ? 'hover:opacity-90 justify-center' : 'opacity-80 hover:opacity-100')}>
      <IconoMenu valor={e.icono} tamano={m.icono} />
      {e.texto}
    </a>
  );
}

function Marca({ logo, nombre, tamano, rutas, columna, horizontal, etiqueta }: {
  logo?: string; nombre?: string; tamano: Tamano; rutas: Rutas; columna?: boolean;
  /** `menu.logoHorizontal`, y el nombre de la web para quien no ve el logotipo. */
  horizontal?: boolean; etiqueta?: string;
}) {
  if (!logo && !nombre) return null;
  const m = MEDIDAS[tamano];
  return (
    <a href={hrefDe({ tipo: 'inicio' }, rutas)} data-interno=""
      className={cn('flex min-w-0 min-h-11 shrink-0 font-black tracking-tight', columna ? 'flex-col items-start gap-3' : 'items-center gap-2.5')}>
      {logo && <IconoMenu valor={logo} tamano={m.logo} horizontal={horizontal} alt={horizontal && !nombre ? etiqueta : undefined} />}
      {nombre && <span className={cn('truncate', tamano === 'grande' ? 'text-xl' : tamano === 'pequeno' ? 'text-sm' : 'text-base')}>{nombre}</span>}
    </a>
  );
}

/**
 * LA CAJA DE BUSCAR (2026-10-18, Wikiproducts). Un `<form>` de los de toda la
 * vida: busca aunque el JavaScript no haya llegado, y el servidor la pinta
 * dentro del HTML con el resto del menú. Lleva la raíz del sitio para que los
 * resultados sean de este sitio y no de la plataforma.
 */
function CajaBuscar({ rutas, s, lleno }: { rutas: Rutas; s: Sitio; lleno?: boolean }) {
  const mn = s.menu;
  return (
    <form role="search" method="get" action={rutas.enlaceBuscar?.() ?? '/buscar'}
      className={cn('flex items-center gap-2 rounded-lg border px-2.5 min-w-0', lleno ? 'w-full' : 'w-44 @4xl:w-60')}
      style={{ borderColor: `${mn.texto}33` }}>
      <Search className="w-4 h-4 shrink-0 opacity-60" aria-hidden />
      <input type="search" name="q" required minLength={2} aria-label="Buscar en este sitio" placeholder="Buscar"
        // 44 px la propia caja de texto, que es lo que se toca (el borde va fuera).
        className="flex-1 min-w-0 h-11 bg-transparent outline-none text-base placeholder:opacity-60" style={{ color: mn.texto }} />
      {rutas.raizId && <input type="hidden" name="sitio" value={rutas.raizId} />}
    </form>
  );
}

/** La barra de arriba. También es la del teléfono cuando el menú es lateral. */
/**
 * ¿NO CABE LA BARRA? (2026-10-18). El menú se plegaba sólo por debajo de
 * 672 px de marco. Con cuatro enlaces largos, la caja de buscar y la píldora
 * «Entrar», a 1024 px el nombre del sitio quedaba debajo de «Inicio»: el
 * ancho que hace falta depende de los textos que escribe cada autor, así que
 * ningún punto fijo vale para todos los sitios.
 *
 * Así que se mide. Con la barra abierta: lo que ocupan de verdad los enlaces
 * frente al hueco que tienen. Si no caben, se pliega (tres rayas, como en el
 * teléfono) y se recuerda cuánto hacía falta; al ensanchar la ventana hasta
 * ese ancho, se vuelve a abrir. Sin JavaScript (el HTML del servidor) la
 * barra sale abierta y los enlaces que no caben se recortan por la derecha
 * (`overflow-hidden` + `justify-end-safe`): nunca encima del nombre.
 */
function useApretado(medir: boolean) {
  const fila = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [apretado, setApretado] = useState(false);
  const necesita = useRef(0);
  useEffect(() => {
    const f = fila.current;
    if (!medir || !f || typeof ResizeObserver === 'undefined') return;
    const comprobar = () => {
      const n = nav.current;
      if (!apretado) {
        if (!n || !n.offsetParent) return; // plegado por CSS (teléfono): nada que medir
        const hijos = [...n.children] as HTMLElement[];
        const contenido = hijos.reduce((t, h) => t + h.offsetWidth, 0) + Math.max(hijos.length - 1, 0) * 4;
        if (contenido > n.clientWidth + 1) {
          necesita.current = f.clientWidth - n.clientWidth + contenido;
          setApretado(true);
        }
      } else if (f.clientWidth >= necesita.current) setApretado(false);
    };
    comprobar();
    const ro = new ResizeObserver(comprobar);
    ro.observe(f);
    // The nav too (2026-11-10): a horizontal logo (`menu.logoHorizontal`) has no fixed width and
    // only takes its room when the image arrives. The row does not change size then, the nav
    // does: watching only the row left the last links cut off at ~1030 px on solarcrowd.com.
    if (nav.current) ro.observe(nav.current);
    // Las letras web llegan después del primer pintado y cambian los anchos.
    document.fonts?.ready.then(comprobar).catch(() => {});
    return () => ro.disconnect();
  }, [medir, apretado]);
  return { fila, nav, apretado };
}

function Barra({ s, rutas, logo, nombre, etiqueta, soloMovil, cuenta }: {
  s: Sitio; rutas: Rutas; logo?: string; nombre?: string; etiqueta?: string; soloMovil?: boolean; cuenta?: string | null;
}) {
  const mn = s.menu;
  const m = MEDIDAS[mn.tamano];
  // En lateral, la barra sólo existe en el teléfono, y allí siempre plegada.
  const plegado = soloMovil ? 'siempre' : mn.plegado;
  const estilo: CSSProperties = { background: mn.fondo, color: mn.texto, borderColor: `${mn.texto}1f` };
  const { fila, nav, apretado } = useApretado(plegado === 'movil');
  const enBuscar = /\/buscar\/?$/.test(useLocation().pathname);
  return (
    <header style={estilo} data-menu-fijo={mn.fijo ? '' : undefined}
      className={cn('w-full z-40', mn.fijo ? 'sticky top-0' : 'relative', mn.borde && 'border-b', soloMovil && '@2xl:hidden')}>
      {/* El desplegable de las tres rayas se coloca respecto a la cabecera
          entera, no a esta fila: así cae debajo de la caja de buscar y no la
          tapa (comprobación en producción tras la ronda 2). */}
      <div ref={fila} className="mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 flex items-center gap-4" style={{ height: m.alto }}>
        <Marca logo={logo} nombre={nombre} tamano={mn.tamano} rutas={rutas} horizontal={!!mn.logoHorizontal} etiqueta={etiqueta} />
        <nav ref={nav} aria-label="Menú"
          className={cn('flex-1 items-center gap-1 min-w-0',
            mn.alineacion === 'centro' ? 'justify-center-safe' : mn.alineacion === 'izquierda' ? 'justify-start' : 'justify-end-safe',
            plegado === 'siempre' || apretado ? 'hidden' : plegado === 'movil' ? 'hidden @2xl:flex overflow-hidden' : 'flex flex-wrap')}>
          {mn.enlaces.map(e => <EnlaceMenu key={e.id} e={e} rutas={rutas} tamano={mn.tamano} acento={mn.acento} />)}
        </nav>
        {/* En la página de resultados guarda su sitio (los enlaces no saltan)
            pero no se ve: la caja de la página ya lleva lo que se buscó. */}
        {mn.buscador && <div aria-hidden={enBuscar || undefined} className={cn('shrink-0', apretado && 'ml-auto', enBuscar && 'invisible', plegado === 'siempre' ? 'hidden' : plegado === 'movil' ? 'hidden @2xl:block' : 'block')}><CajaBuscar rutas={rutas} s={s} /></div>}
        {plegado !== 'nunca' && mn.enlaces.length > 0 && (
          <details className={cn('group', !(apretado && mn.buscador) && 'ml-auto', plegado === 'movil' && !apretado && '@2xl:hidden')}>
            <summary aria-label="Abrir el menú"
              className="list-none [&::-webkit-details-marker]:hidden cursor-pointer w-11 h-11 grid place-items-center rounded-lg hover:bg-black/5">
              <Tres className="w-6 h-6 group-open:hidden" />
              <X className="w-6 h-6 hidden group-open:block" />
            </summary>
            {/* Opaco y por encima: sin fondo propio del menú, la caja de buscar
                de debajo se transparentaba entre los enlaces (ronda 2). */}
            <div style={{ background: mn.fondo || 'white', color: mn.texto, borderColor: `${mn.texto}1f` }}
              className="absolute z-50 right-3 left-3 @md:left-auto @md:w-72 top-full mt-1 rounded-2xl border shadow-2xl p-2 hidden group-open:flex flex-col gap-1">
              {mn.enlaces.map(e => <EnlaceMenu key={e.id} e={e} rutas={rutas} tamano={mn.tamano} acento={mn.acento} lleno />)}
            </div>
          </details>
        )}
        {/* El icono de cuenta, arriba a la derecha: sólo si la web tiene miembros (2026-10-08). */}
        {cuenta && <CuentaMenu raiz={cuenta} />}
      </div>
      {/* EL BUSCADOR A LA VISTA EN EL TELÉFONO (2026-10-18, ronda 1 del
          evaluador). Dentro de las tres rayas nadie lo encontraba: con el
          menú plegado va en su propia fila, debajo de la barra. */}
      {/* En la página de resultados ya hay una caja, con lo que se buscó
          dentro: dos seguidas eran una de más (ronda 2 del evaluador). */}
      {mn.buscador && plegado !== 'nunca' && !enBuscar && (
        <div className={cn('mx-auto max-w-[calc(576px+50vw)] px-5 pb-2.5', plegado === 'movil' && '@2xl:hidden')}>
          <CajaBuscar rutas={rutas} s={s} lleno />
        </div>
      )}
    </header>
  );
}

function Lateral({ s, rutas, logo, nombre, etiqueta, cuenta }: { s: Sitio; rutas: Rutas; logo?: string; nombre?: string; etiqueta?: string; cuenta?: string | null }) {
  const mn = s.menu;
  return (
    <aside style={{ background: mn.fondo, color: mn.texto, borderColor: `${mn.texto}1f` }}
      className={cn('hidden @2xl:flex flex-col gap-8 w-64 shrink-0 p-6 self-start sticky top-0 h-screen overflow-y-auto', mn.borde && 'border-r')}>
      {cuenta && <div className="absolute right-3 top-3"><CuentaMenu raiz={cuenta} /></div>}
      <Marca logo={logo} nombre={nombre} tamano={mn.tamano} rutas={rutas} columna horizontal={!!mn.logoHorizontal} etiqueta={etiqueta} />
      {mn.buscador && <CajaBuscar rutas={rutas} s={s} lleno />}
      <nav aria-label="Menú" className="flex flex-col gap-1">
        {mn.enlaces.map(e => <EnlaceMenu key={e.id} e={e} rutas={rutas} tamano={mn.tamano} acento={mn.acento} lleno />)}
      </nav>
    </aside>
  );
}

// ============================================================================
// EL MAPA WEB DEL PIE (2026-10-26, Eugenio: «que el pie sea un mapa web con todas
// las páginas ordenaditas»). Una columna por cada página del menú del sitio con lo
// que cuelga de ella, y delante lo de la portada (`GET /api/sitio/mapa-web/:raiz`,
// `server/mapaWeb.ts`). Cada columna enseña las primeras y «Ver todas».
// ============================================================================
type SeccionMapa = { titulo: string; pagina_id: string | null; entradas: { id: string; titulo: string }[]; total: number };
function MapaWeb({ raizId, rutas }: { raizId: string; rutas: Rutas }) {
  const [secciones, setSecciones] = useState<SeccionMapa[] | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/sitio/mapa-web/${encodeURIComponent(raizId)}`).then(r => (r.ok ? r.json() : null)).then(j => { if (vivo) setSecciones(j?.secciones || []); }).catch(() => {});
    return () => { vivo = false; };
  }, [raizId]);
  if (!secciones?.length) return null;
  return (
    <nav aria-label="Mapa web" data-mapa-web>
      <p className="text-[11px] font-black uppercase tracking-[0.15em] opacity-60 mb-4">Mapa web</p>
      <div className="grid grid-cols-2 gap-x-6 gap-y-7 @2xl:grid-cols-3 @5xl:grid-cols-5">
        {secciones.map((x, i) => (
          <div key={i} className="min-w-0">
            {x.pagina_id
              ? <a href={rutas.enlacePagina(x.pagina_id)} data-interno="" className="block text-sm font-black opacity-95 hover:underline">{x.titulo}</a>
              : <p className="text-sm font-black opacity-95">{x.titulo}</p>}
            {x.entradas.length > 0 && (
              <ul className="mt-1.5 space-y-0.5">
                {x.entradas.map(e => (
                  <li key={e.id}><a href={rutas.enlacePagina(e.id)} data-interno="" className="block truncate py-0.5 text-[13px] opacity-70 hover:opacity-100 hover:underline">{e.titulo}</a></li>
                ))}
                {x.total > x.entradas.length && (x.pagina_id || raizId) && (
                  <li><a href={rutas.enlacePagina(x.pagina_id || raizId)} data-interno="" className="block py-0.5 text-[13px] font-bold opacity-80 hover:opacity-100 hover:underline">Ver todas ({x.total})</a></li>
                )}
              </ul>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

function PieSitio({ s, rutas, logo, nombre }: { s: Sitio; rutas: Rutas; logo?: string; nombre?: string }) {
  const p = s.pie;
  const c = p.contacto;
  // LA TRANSPARENCIA, ANTES DEL PIE (2026-12-15, Eugenio: «en el footer, si no están visibles, deberían
  // estar mucho más visibles para que se puedan pinchar en ellos. Igual un banner antes del footer de
  // transparencia»). Only in an escaparate and only when the statutes really exist (`titular.estatutos`):
  // never a «coming soon» link. Addresses are a page of the site or `https`, nothing else.
  const enlaceDoc = (u: unknown): string | null =>
    typeof u === 'string' && (/^\/(?!\/)[^\s"<>]*$/.test(u) || /^https:\/\/[^\s"<>]+$/.test(u)) ? u : null;
  const estatutos = s.escaparate ? enlaceDoc(s.titular.estatutos) : null;
  const estatutosPdf = estatutos ? enlaceDoc(s.titular.estatutosPdf) : null;
  const nombreEntidad = s.titular.nombre || nombre || '';
  const transparencia = estatutos ? (
    <section data-transparencia aria-labelledby="transparencia-titulo" className="w-full border-t border-slate-200 bg-slate-50 text-slate-900">
      <div className="mx-auto flex max-w-[calc(576px+50vw)] flex-col gap-5 px-5 py-8 @2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:px-8">
        <div className="flex min-w-0 items-start gap-4">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-800"><Landmark className="h-6 w-6" /></span>
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-[0.15em] text-emerald-800">Transparencia</p>
            <h2 id="transparencia-titulo" className="mt-1 text-xl font-black leading-tight">Nuestros estatutos, a la vista</h2>
            <p className="mt-1 max-w-2xl text-base leading-relaxed text-slate-600">
              {[nombreEntidad && `${nombreEntidad}, entidad sin ánimo de lucro`, s.titular.registro, s.titular.nif && `NIF ${s.titular.nif}`].filter(Boolean).join(' · ')}.
              {' '}Qué perseguimos, qué actividades hacemos y cómo nos gobernamos.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <a href={estatutos} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-800 px-5 text-base font-bold text-white hover:bg-emerald-900">
            <FileText className="h-4 w-4" aria-hidden /> Leer los estatutos
          </a>
          {estatutosPdf && (
            <a href={estatutosPdf} download className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-emerald-800 bg-white px-5 text-base font-bold text-emerald-800 hover:bg-emerald-50">
              <Download className="h-4 w-4" aria-hidden /> PDF
            </a>
          )}
        </div>
      </div>
    </section>
  ) : null;
  const enlaceEstatutos = estatutos
    ? <a href={estatutos} className="inline-flex items-center min-h-11 hover:underline">Estatutos</a>
    : null;
  // El aviso del final (`pie.aviso`): lo último de la página, con su raya encima.
  const textoAviso = typeof p.aviso === 'string' ? p.aviso.trim() : '';
  const aviso = textoAviso ? (
    <div data-aviso-pie style={{ borderColor: `${p.texto}26` }} className="border-t">
      <p className="mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 py-4 text-sm leading-relaxed opacity-75 whitespace-pre-line">{textoAviso}</p>
    </div>
  ) : null;
  // Sin logotipo propio, el pie usa el del menú (`MarcoSitio`), y con él su forma.
  const logoHorizontal = p.logo ? !!p.logoHorizontal : !!s.menu.logoHorizontal;
  const hayContacto = p.mostrarContacto && !!(c.email || c.telefono || c.direccion);
  const legales = (Object.keys(NOMBRES_LEGALES) as DocLegal[]).filter(d => p.legales[d]);
  const titulo = 'text-[11px] font-black uppercase tracking-[0.15em] opacity-60 mb-3';
  // EL BOLETÍN DEL ESCAPARATE (2026-11-07, `AltaBoletin.tsx`): la primera franja del pie. En la
  // vista previa del editor (sin raíz) se ve igual, pero no envía. Su línea, del color de la
  // de la barra legal.
  const boletin = s.escaparate
    ? <AltaBoletin raizId={rutas.raizId || null} nombre={nombre || s.titular.nombre || ''} responsable={responsableDe(s, nombre)}
        oscuro={textoSobre(p.fondo) === '#ffffff'} colorLinea={/^#[0-9a-f]{6}$/i.test(p.texto || '') ? `${p.texto}26` : undefined} />
    : null;
  // La raya de arriba de la línea final: solo si encima va el mapa de los proyectos.
  const conLinea = Array.isArray(p.mapaProyectos) && p.mapaProyectos.length > 0;
  if (p.sencillo) return (
    <>
    {transparencia}
    <footer id="contacto" style={{ background: p.fondo, color: p.texto }} className="w-full">
      {boletin}
      {/* El mapa del sitio: los proyectos por área, con su dirección limpia (2026-11-06, SEO). */}
      {Array.isArray(p.mapaProyectos) && p.mapaProyectos.length > 0 && (
        <nav aria-label="Mapa del sitio" data-mapa-proyectos className="mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 pt-10 pb-8">
          <p className={titulo}>Proyectos por área</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-7 @2xl:grid-cols-3 @5xl:grid-cols-5">
            {p.mapaProyectos.map(sec => (
              <div key={sec.titulo} className="min-w-0">
                <p className="text-sm font-black opacity-95">{sec.titulo}</p>
                <ul className="mt-1.5 space-y-0.5">
                  {sec.entradas.map(e => (
                    <li key={e.url}><a href={e.url} data-interno="" className="block truncate py-0.5 text-[13px] opacity-70 hover:opacity-100 hover:underline">{e.titulo}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      )}
      {/* LAS PÁGINAS DEL SITIO, EN UNA LÍNEA (2026-11-07, luzhumanidad.com: «Colabora · Sala de prensa ·
          Quiénes somos»): los «Enlaces del pie» del editor del menú (`pie.enlaces`), encima de la línea legal
          y un punto más destacados. Sin enlaces, el pie sencillo sigue como estaba. */}
      {p.enlaces.length > 0 && (
        <nav aria-label="Páginas del sitio" data-enlaces-pie style={conLinea ? { borderColor: `${p.texto}26` } : undefined}
          className={cn('mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 pt-4', conLinea && 'border-t')}>
          <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 @md:gap-x-1">
            {p.enlaces.map((e, i) => (
              <li key={e.id} className="flex items-center">
                {/* El punto entre enlaces, solo cuando caben en una línea: en el móvil, al partirse, empezaba la segunda. */}
                {i > 0 && <span aria-hidden className="mx-1.5 hidden opacity-40 @md:inline">·</span>}
                <a href={hrefDe(e.destino, rutas)} data-interno={esInterno(e.destino, e.nuevaPestana) ? '' : undefined}
                  target={esFuera(e.destino, e.nuevaPestana) ? '_blank' : undefined} rel={esFuera(e.destino, e.nuevaPestana) ? 'noopener noreferrer' : undefined}
                  className="inline-flex min-h-11 items-center gap-2 px-1 text-sm font-bold opacity-95 hover:underline hover:opacity-100 @md:px-1.5 @md:text-[15px]">
                  <IconoMenu valor={e.icono} tamano={15} />{e.texto}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div style={conLinea && !p.enlaces.length ? { borderColor: `${p.texto}26` } : undefined}
        className={cn('mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 py-3 flex flex-wrap items-center justify-center gap-x-6 text-sm opacity-80', conLinea && !p.enlaces.length && 'border-t', p.enlaces.length > 0 && 'pt-0')}>
        {legales.map(d => <a key={d} href={`#${d}`} className="inline-flex items-center min-h-11 hover:underline">{NOMBRES_LEGALES[d]}</a>)}
        {enlaceEstatutos}
        {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-2 min-h-11 hover:underline break-all"><Mail className="w-4 h-4 shrink-0" /> {c.email}</a>}
        {Array.isArray(p.redes) && p.redes.length > 0 && (
          <span className="inline-flex items-center gap-1">
            {p.redes.map(r => {
              const Icono = ({ instagram: Instagram, youtube: Youtube, linkedin: Linkedin, facebook: Facebook, x: Twitter, twitter: Twitter } as Record<string, any>)[r.red.toLowerCase()] || Mail;
              return (
                <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer me" aria-label={r.red} title={r.red}
                  className="grid h-11 w-11 place-items-center rounded-full hover:opacity-100 hover:bg-white/10">
                  <Icono className="h-[18px] w-[18px]" />
                </a>
              );
            })}
          </span>
        )}
      </div>
      {/* LOS DATOS DE LA ENTIDAD, EN UNA LÍNEA (2026-12-02, Eugenio, sobre la sección «Transparencia» de «Quiénes
          somos»: «esto ponlo de forma más compacta en el footer»). Titular, NIF, domicilio y registro, si los hay; los
          textos legales y el correo ya van justo encima. Solo en un escaparate: los demás sitios no la tenían. */}
      {s.escaparate && (s.titular.nombre || s.titular.nif) && (
        <p data-titular-pie className="mx-auto max-w-[calc(576px+50vw)] px-5 pb-4 text-center text-[12.5px] leading-relaxed opacity-60 @2xl:px-8">
          {[s.titular.nombre, s.titular.nif && `NIF ${s.titular.nif}`, s.titular.domicilio, s.titular.registro].filter(Boolean).join(' · ')}
        </p>
      )}
      {aviso}
    </footer>
    </>
  );
  return (
    <>
    {transparencia}
    <footer id="contacto" style={{ background: p.fondo, color: p.texto }} className="w-full">
      {boletin}
      <div className={cn('mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 py-12 grid gap-10', p.mapaWeb && rutas.raizId ? '@2xl:grid-cols-[minmax(12rem,16rem)_1fr]' : '@2xl:grid-cols-3')}>
        <div className="space-y-3">
          {(logo || nombre) && (
            <div className="flex items-center gap-2.5 font-black text-lg">
              {logo && <IconoMenu valor={logo} tamano={36} horizontal={logoHorizontal} alt={logoHorizontal ? nombre : undefined} />}
              {/* Un logotipo horizontal ya lleva el nombre dentro: no se repite al lado. */}
              {nombre && !(logo && logoHorizontal) && <span>{nombre}</span>}
            </div>
          )}
          {p.descripcion && <p className="text-base opacity-75 leading-relaxed whitespace-pre-line max-w-xs">{p.descripcion}</p>}
        </div>
        {p.mapaWeb && rutas.raizId && <MapaWeb raizId={rutas.raizId} rutas={rutas} />}
        {p.enlaces.length > 0 && (
          <div>
            <p className={titulo}>Enlaces</p>
            <ul>
              {p.enlaces.map(e => (
                <li key={e.id}>
                  <a href={hrefDe(e.destino, rutas)} data-interno={esInterno(e.destino, e.nuevaPestana) ? '' : undefined}
                    target={esFuera(e.destino, e.nuevaPestana) ? '_blank' : undefined} rel={esFuera(e.destino, e.nuevaPestana) ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-2 min-h-11 text-base opacity-80 hover:opacity-100">
                    <IconoMenu valor={e.icono} tamano={15} /> {e.texto}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {hayContacto && (
          <div>
            <p className={titulo}>Contacto</p>
            <ul className="space-y-1 text-base">
              {c.email && <li><a href={`mailto:${c.email}`} className="inline-flex items-center gap-2 min-h-11 opacity-80 hover:opacity-100 break-all"><Mail className="w-4 h-4 shrink-0" /> {c.email}</a></li>}
              {c.telefono && <li><a href={`tel:${c.telefono.replace(/\s+/g, '')}`} className="inline-flex items-center gap-2 min-h-11 opacity-80 hover:opacity-100"><Phone className="w-4 h-4 shrink-0" /> {c.telefono}</a></li>}
              {c.direccion && <li className="inline-flex items-start gap-2 opacity-80 whitespace-pre-line"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /> {c.direccion}</li>}
            </ul>
          </div>
        )}
      </div>
      {(p.copyright || legales.length > 0 || enlaceEstatutos) && (
        <div style={{ borderColor: `${p.texto}26` }} className="border-t">
          <div className="mx-auto max-w-[calc(576px+50vw)] px-5 @2xl:px-8 py-3 flex flex-wrap items-center gap-x-5 text-base opacity-75">
            {p.copyright && <span>© {new Date().getFullYear()} {s.titular.nombre || nombre}</span>}
            {legales.map(d => <a key={d} href={`#${d}`} className="inline-flex items-center min-h-11 hover:underline">{NOMBRES_LEGALES[d]}</a>)}
            {enlaceEstatutos}
          </div>
        </div>
      )}
      {aviso}
    </footer>
    </>
  );
}

/** Las ventanas de los textos legales: aparecen cuando la dirección acaba en
 *  `#aviso-legal`, `#privacidad` o `#cookies`. Se cierran yendo a `#cerrar`,
 *  que no existe: así el navegador no salta a ninguna parte. */
function Legales({ s, nombre }: { s: Sitio; nombre: string }) {
  return (
    <>
      {(Object.keys(NOMBRES_LEGALES) as DocLegal[]).map(d => (
        <div key={d} id={d} role="dialog" aria-label={NOMBRES_LEGALES[d]}
          className="hidden target:flex fixed inset-0 z-[70] bg-slate-900/50 items-center justify-center p-4">
          <a href="#cerrar" aria-label="Cerrar" className="absolute inset-0" />
          <div className="relative bg-white text-slate-700 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl p-6 @2xl:p-10">
            <a href="#cerrar" aria-label="Cerrar" className="absolute top-3 right-3 w-11 h-11 grid place-items-center text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </a>
            <TextoSencillo texto={textoLegal(d, s, nombre)} />
          </div>
        </div>
      ))}
    </>
  );
}

/** Lo justo de Markdown para un texto legal: títulos, listas y negritas. */
export function TextoSencillo({ texto }: { texto: string }) {
  const negritas = (t: string) => t.split(/(\*\*[^*]+\*\*)/g).map((x, i) =>
    x.startsWith('**') && x.endsWith('**') ? <strong key={i} className="text-slate-900">{x.slice(2, -2)}</strong> : x);
  const trozos = texto.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-base leading-relaxed">
      {trozos.map((t, i) => {
        if (t.startsWith('# ')) return <h2 key={i} className="text-2xl font-black text-slate-900 pr-10">{t.slice(2)}</h2>;
        if (t.startsWith('## ')) return <h3 key={i} className="pt-2 text-base font-black text-slate-900">{t.slice(3)}</h3>;
        const lineas = t.split('\n');
        if (lineas.every(l => l.startsWith('- '))) {
          return <ul key={i} className="list-disc pl-5 space-y-1">{lineas.map((l, j) => <li key={j}>{negritas(l.slice(2))}</li>)}</ul>;
        }
        return <p key={i} className="whitespace-pre-line">{negritas(t)}</p>;
      })}
    </div>
  );
}

/**
 * La página entera con su menú y su pie. Sin `sitio`, la página tal cual.
 *
 * `logo` y `nombre` son los de la página raíz: si quien publica no pone otros,
 * el menú usa su icono y su título.
 */
export function MarcoSitio({ sitio, rutas, logo, nombre, cuenta, children }: {
  sitio: Sitio | null; rutas: Rutas; logo?: string | null; nombre?: string;
  /** La página raíz del sitio, si tiene miembros: con ella el menú lleva el icono de cuenta. */
  cuenta?: string | null;
  children: ReactNode;
}) {
  // LOS ENLACES DEL MENÚ Y DEL PIE, POR SU DIRECCIÓN LEGIBLE (2026-11-12): los que van a una página se
  // armaban por `/p/:id` si el HTML no traía su nombre. Se piden una vez y se vuelve a pintar.
  const [, setRutas] = useState(0);
  useEffect(() => {
    if (!sitio) return;
    const ids: string[] = [];
    const recorre = (x: any) => {
      if (!x || typeof x !== 'object') return;
      if (Array.isArray(x)) { x.forEach(recorre); return; }
      if (x.tipo === 'pagina' && typeof x.id === 'string') ids.push(x.id);
      for (const v of Object.values(x)) if (v && typeof v === 'object') recorre(v);
    };
    recorre(sitio.menu?.enlaces); recorre(sitio.pie?.enlaces);
    let vivo = true;
    pedirRutas(ids).then(ok => { if (vivo && ok) setRutas(n => n + 1); });
    return () => { vivo = false; };
  }, [sitio]);
  if (!sitio || (!sitio.menu.activo && !sitio.pie.activo)) return <>{children}</>;
  const mn = sitio.menu;
  const logoMenu = mn.mostrarLogo ? (mn.logo || logo || undefined) : undefined;
  const nombreMenu = mn.mostrarNombre ? (mn.nombre || nombre || undefined) : undefined;
  const logoPie = sitio.pie.mostrarLogo ? (sitio.pie.logo || mn.logo || logo || undefined) : undefined;
  const nombrePie = sitio.pie.nombre || mn.nombre || nombre || undefined;
  // El nombre de la web aunque no se enseñe al lado del logotipo: con uno horizontal, es su texto alternativo.
  const etiqueta = mn.nombre || nombre || undefined;
  const lateral = mn.activo && mn.posicion === 'lateral' && mn.plegado !== 'siempre';
  return (
    <div data-marco-sitio className="sitio-foco @container min-h-screen bg-white flex flex-col">
      {mn.activo && <Barra s={sitio} rutas={rutas} logo={logoMenu} nombre={nombreMenu} etiqueta={etiqueta} soloMovil={lateral} cuenta={cuenta} />}
      <div className={cn('flex-1', lateral && '@2xl:flex')}>
        {lateral && <Lateral s={sitio} rutas={rutas} logo={logoMenu} nombre={nombreMenu} etiqueta={etiqueta} cuenta={cuenta} />}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
      {sitio.pie.activo && <PieSitio s={sitio} rutas={rutas} logo={logoPie} nombre={nombrePie} />}
      <Legales s={sitio} nombre={nombrePie || ''} />
    </div>
  );
}

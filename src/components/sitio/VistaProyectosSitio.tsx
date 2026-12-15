import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GripVertical, LayoutGrid, Pencil, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useSitio } from './ContextoSitio';
import { useEdicionSitio, cambiarConfigPagina } from './edicion/edicionSitio';
import type { EdicionPortada } from './disenoUno/PortadaDisenoUno';
import { raizDe } from './CabeceraSitio';
import { miniatura } from '../../utils/miniatura';
import PresentacionSitio, { enlaceColabora } from './PresentacionSitio';
import TarjetaPortada, { CLASE_TARJETA_PORTADA, type EstadoTarjeta } from '../tablas/TarjetaPortada';
import MapaProyectosSitio from './MapaProyectosSitio';
import HistoriaSitio from './HistoriaSitio';
import { useDatosPortada, type ProyectoPortada } from './portadaEscaparate';
import { iconoCategoria } from './iconoCategoria';
import InspiranSitio, { type TablaInspiran } from './InspiranSitio';
import { columnaMadre } from './SubproyectosSitio';
import FilaSector from './FilaSector';
import PrincipiosSitio from './PrincipiosSitio';
import { useDiseno } from './disenoUno/diseno';
import { usarTemaMorado } from './disenoCuatro/tema';
const PortadaDisenoUno = lazy(() => import('./disenoUno/PortadaDisenoUno'));
const PortadaDisenoDos = lazy(() => import('./disenoDos/PortadaDisenoDos'));
const PortadaDisenoTres = lazy(() => import('./disenoTres/PortadaDisenoTres'));
// Diseño 4 (2026-12-12): the areas as circles of sacred geometry. Shown only when chosen in the logo menu.
const PortadaDisenoCuatro = lazy(() => import('./disenoCuatro/PortadaDisenoCuatro'));
// Diseño 5 (2026-12-12): the 3D map of solutions by scale. Its own chunk: three.js only loads for whoever chose it.
const PortadaDisenoCinco = lazy(() => import('./disenoCinco/PortadaDisenoCinco'));
// Diseño 3's history path and people groups (2026-12-12): designs 1 and 2 keep `HistoriaSitio` and the photo grid.
const CaminoHistoria = lazy(() => import('./disenoTres/CaminoHistoria'));
const PersonasDisenoTres = lazy(() => import('./disenoTres/PersonasDisenoTres'));
import { pedirRutas } from '../../utils/rutasLegibles';
const NoticiasSitio = lazy(() => import('./NoticiasSitio'));

// ============================================================================
// LA VISTA «PROYECTOS» — EL LABORATORIO (2026-11-05, la reestructuración)
// ============================================================================
// Eugenio: «luzhumanidad.com pasa a ser una landing page donde se puede hacer
// clic y ver sus proyectos; con varias vistas para verlos por categoría o ver
// todos». Y en la segunda vuelta (mismo día): sin titular —el nombre ya está
// en la barra—, el selector de categorías en UNA sola línea compacta (el
// nombre, su ilustración debajo y el número de proyectos), las portadas por
// su miniatura y cargadas de arriba abajo, y la base de datos de Personas al
// final de la página (el menú baja hasta ella en vez de abrirla aparte).
//
// Los datos salen de las mismas tablas de siempre, por la lectura pública
// (`/api/bd/tablas/:id?lectura=1`): nada se duplica. La columna de categorías
// se encuentra sola: es la relación que apunta a la tabla de Sistemas del
// sitio (`sitio.sistemas`); las ilustraciones de las categorías son las
// portadas de esas filas de Sistemas. El filtro viaja en la dirección
// (`?area=`, con `replaceState`, como el selector de actores de Sociedad).
//
// Quien gestiona la web (`es_equipo` en `/api/sitio-miembros/:raiz/estado`)
// ve el lápiz de cada proyecto y «Añadir»: se abren en el editor de
// humanity.wiki, que es donde se escribe.

const plano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Celda = { estado?: string; valor?: unknown };
type Fila = {
  id: string; pagina_id: string | null; orden: number; oculta?: boolean;
  pagina?: { titulo?: string; imagen?: string | null; resumen?: string | null; descripcion?: string | null; encuadre?: { x?: number; y?: number } | null } | null;
  celdas: Record<string, Celda>;
};
type Columna = { id: string; nombre: string; tipo: string; opciones?: Array<{ id: string; color?: string | null; label: string }> };
type Tabla = {
  columna_titulo?: string | null;
  columnas: Columna[];
  filas: Fila[];
  conexiones?: Array<{ tabla_id: string; columna_id: string }>;
};

const ANCHO_TARJETAS = 'min(100vw - 2.5rem, 1840px)';

const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const pide = (t: string) => fetch(`/api/bd/tablas/${encodeURIComponent(t)}?lectura=1`, { credentials: 'include' })
  .then(x => (x.ok ? x.json() : null)).catch(() => null);

/** El área elegida, en la dirección (`?area=energia`). */
function areaDeLaDireccion(): string {
  return new URLSearchParams(window.location.search).get('area') || '';
}
function ponerArea(slug: string) {
  const q = new URLSearchParams(window.location.search);
  if (slug) q.set('area', slug); else q.delete('area');
  const s = q.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${s ? `?${s}` : ''}${window.location.hash}`);
}

/** Baja hasta el ancla del `#` de la dirección (p. ej. `#personas`, desde el menú). */
function useBajarAlAncla(listo: boolean) {
  useEffect(() => {
    if (!listo) return;
    const bajar = () => {
      const nombre = window.location.hash.slice(1);
      if (!nombre) return;
      document.querySelector(`[data-ancla="${CSS.escape(nombre)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    bajar();
    window.addEventListener('hashchange', bajar);
    return () => window.removeEventListener('hashchange', bajar);
  }, [listo]);
}

export default function VistaProyectosSitio({ raizId, edicion }: { raizId: string; edicion?: { titular: string; onTitular: (v: string) => void } }) {
  const sitio = useSitio();
  const [raiz, setRaiz] = useState<{ titulo: string; config: any } | null>(null);
  // LA PORTADA DEL ESCAPARATE (2026-11-07): la presentación, el mapa y la historia leen
  // `/api/sitio/portada/:raiz`; solo en el escaparate (los demás sitios siguen como estaban).
  const datos = useDatosPortada(raiz?.config?.sitio?.escaparate === true ? raizId : null);
  const [proyectos, setProyectos] = useState<Tabla | null>(null);
  const [sistemas, setSistemas] = useState<Tabla | null>(null);
  const [personas, setPersonas] = useState<Tabla | null>(null);
  const [inspiran, setInspiran] = useState<TablaInspiran | null>(null);
  const [equipo, setEquipo] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [area, setArea] = useState(() => areaDeLaDireccion());
  const [aviso, setAviso] = useState<string | null>(null);
  // ORDENAR ARRASTRANDO (2026-11-12, Eugenio: «pinchar y arrastrar para ordenar las tarjetas… si estoy
  // logueado en Humanity Wiki»): la tarjeta que se arrastra y dónde caería (antes o después de cuál).
  const [arrastrada, setArrastrada] = useState<string | null>(null);
  const [destino, setDestino] = useState<{ id: string; lado: 'antes' | 'despues' } | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const arrastradaRef = useRef<string | null>(null);
  // Las direcciones legibles de los proyectos, si no venían en el HTML (se llegó desde otra página): así sus
  // tarjetas no enlazan por `/p/:id` (2026-11-12). Al llegar, se vuelven a pintar.
  const [, setRutas] = useState(0);
  useEffect(() => {
    if (!proyectos || edicion) return;
    let vivo = true;
    // También las personas del final de la portada.
    pedirRutas([...proyectos.filas.map(f => f.pagina_id), ...(personas?.filas || []).map(f => f.pagina_id)]).then(ok => { if (vivo && ok) setRutas(n => n + 1); });
    return () => { vivo = false; };
  }, [proyectos, personas, edicion]);

  // LA WEB PROPIA DE UN PROYECTO (2026-11-25, Eugenio: «si pincho la tarjeta de Aeromóvil, que me lleve a aeromovil.org»): el
  // proyecto que tiene un dominio comprado y activo se abre en él, no en su copia dentro de esta web. Se pregunta una vez por
  // la lista; mientras llega (o si falla) la tarjeta lleva a la página de siempre. En el editor, no: allí se abre para editar.
  const [webs, setWebs] = useState<Record<string, string>>({});
  const idsProyectos = proyectos ? proyectos.filas.map(f => f.pagina_id).filter(Boolean).join(',') : '';
  useEffect(() => {
    if (!idsProyectos || edicion) return;
    let vivo = true;
    fetch(`/api/dominios/propias?ids=${encodeURIComponent(idsProyectos)}`).then(r => (r.ok ? r.json() : {})).then((j: Record<string, string> | null) => { if (vivo && j && typeof j === 'object') setWebs(j); }).catch(() => {});
    return () => { vivo = false; };
  }, [idsProyectos, edicion]);

  // EDITAR EN EL MISMO SITIO (2026-11-10, `TarjetaPortada.tsx`): en el editor esta vista es la de la
  // web, y cada texto se guarda en su celda o en su página nada más salir de él.
  const cambiarFila = (id: string, cambio: (f: Fila) => Fila) => setProyectos(t => (t ? { ...t, filas: t.filas.map(f => (f.id === id ? cambio(f) : f)) } : t));
  const guardarCelda = async (filaId: string, columna: string, valor: unknown) => {
    setAviso(null);
    cambiarFila(filaId, f => ({ ...f, celdas: { ...f.celdas, [columna]: { estado: valor === null ? 'vacia' : 'ok', valor } } }));
    const r = await fetch(`/api/bd/filas/${encodeURIComponent(filaId)}`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ celdas: { [columna]: valor } }) }).catch(() => null);
    if (!r?.ok) { setAviso('No se ha podido guardar el cambio. Inténtalo otra vez.'); edSitio.avisar('No se ha podido guardar el cambio. Inténtalo otra vez.'); }
  };
  const guardarDescripcion = async (filaId: string, subtitulo: string) => {
    setAviso(null);
    cambiarFila(filaId, f => ({ ...f, pagina: { ...(f.pagina || {}), descripcion: subtitulo || null } }));
    const r = await fetch(`/api/bd/filas/${encodeURIComponent(filaId)}/subtitulo`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subtitulo }) }).catch(() => null);
    if (!r?.ok) setAviso('No se ha podido guardar la descripción. Inténtalo otra vez.');
  };
  const anadirProyecto = async () => {
    const t = raiz?.config?.sitio?.proyectos;
    if (!t) return;
    setAviso(null);
    const r = await fetch(`/api/bd/tablas/${encodeURIComponent(t)}/filas`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ titulo: 'Nuevo proyecto' }) }).catch(() => null);
    if (!r?.ok) { setAviso('No se ha podido crear el proyecto.'); return; }
    const p = await pide(t);
    if (p) setProyectos(p);
  };
  /** Pone `id` antes o después de `ref`. El orden es el de la tabla (el mismo que ve la base de datos en
   *  humanity.wiki): se cambia aquí al instante y se guarda con `orden-filas`, que renumera la tabla. */
  const moverProyecto = async (id: string, ref: string, lado: 'antes' | 'despues') => {
    const t = raiz?.config?.sitio?.proyectos;
    if (!t || !proyectos || id === ref) return;
    const global = proyectos.filas.map((f, i) => ({ f, i })).sort((a, b) => a.f.orden - b.f.orden || a.i - b.i).map(x => x.f);
    const sin = global.filter(f => f.id !== id);
    const k = sin.findIndex(f => f.id === ref);
    const movida = global.find(f => f.id === id);
    if (k < 0 || !movida) return;
    const pos = lado === 'antes' ? k : k + 1;
    const antesDe = sin[pos]?.id ?? null;
    const nuevo = [...sin.slice(0, pos), movida, ...sin.slice(pos)];
    if (nuevo.map(f => f.id).join() === global.map(f => f.id).join()) return;
    const previo = proyectos;
    const lugar = new Map(nuevo.map((f, i) => [f.id, i]));
    setProyectos({ ...proyectos, filas: proyectos.filas.map(f => ({ ...f, orden: lugar.get(f.id)! })) });
    setAviso(null);
    setAnuncio(`«${String(movida.pagina?.titulo || '').trim() || 'El proyecto'}» se ha movido.`);
    const r = await fetch(`/api/bd/tablas/${encodeURIComponent(t)}/orden-filas`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, antes_de: antesDe }) }).catch(() => null);
    if (!r?.ok) { setProyectos(previo); setAviso('No se ha podido guardar el nuevo orden. Inténtalo otra vez.'); }
  };

  useEffect(() => {
    let vivo = true;
    raizDe(raizId).then(async r => {
      if (!vivo) return;
      setRaiz(r);
      const tProyectos = r?.config?.sitio?.proyectos, tSistemas = r?.config?.sitio?.sistemas, tPersonas = r?.config?.sitio?.personas;
      if (!tProyectos) { setFallo(true); return; }
      const [p, s] = await Promise.all([pide(tProyectos), tSistemas ? pide(tSistemas) : null]);
      if (!vivo) return;
      if (!p) { setFallo(true); return; }
      setProyectos(p); setSistemas(s);
      // Las personas, después de los proyectos: la página carga de arriba abajo.
      if (tPersonas) pide(tPersonas).then(x => { if (vivo) setPersonas(x); });
      // Ocultos con `sitio.mostrarInspiran: false` (2026-11-13), en la web y en el editor.
      if (r?.config?.sitio?.inspiran && r.config.sitio.mostrarInspiran !== false) pide(r.config.sitio.inspiran).then(x => { if (vivo) setInspiran(x); });
    });
    // El lápiz y «Añadir», solo para quien gestiona la web.
    fetch(`/api/sitio-miembros/${encodeURIComponent(raizId)}/estado`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null)).then(j => { if (vivo) setEquipo(!!j?.es_equipo); }).catch(() => {});
    return () => { vivo = false; };
  }, [raizId]);

  const modelo = useMemo(() => {
    if (!proyectos) return null;
    const cols = proyectos.columnas || [];
    const colNombre = proyectos.columna_titulo || cols.find(c => c.tipo === 'texto')?.id || '';
    // La columna de categorías: la relación que apunta a la tabla de Sistemas.
    const tSistemas = raiz?.config?.sitio?.sistemas;
    const colArea = (proyectos.conexiones || []).find(c => c.tabla_id === tSistemas)?.columna_id || '';

    // Las categorías: nombre e ilustración (la portada de su fila de Sistemas), solo las que tienen proyectos.
    const sistemaDe = new Map<string, { nombre: string; imagen: string | null; orden: number }>();
    (sistemas?.filas || []).forEach((f, i) => {
      const n = String(f.pagina?.titulo || f.celdas[sistemas?.columna_titulo || '']?.valor || '').trim();
      if (n) sistemaDe.set(f.id, { nombre: n, imagen: f.pagina?.imagen || null, orden: i });
    });
    const madre = columnaMadre(proyectos as any);
    const usos = new Map<string, number>();
    for (const f of proyectos.filas.filter(f => !madre || lista(f.celdas[madre]?.valor).length === 0)) for (const a of lista(f.celdas[colArea]?.valor)) usos.set(a, (usos.get(a) || 0) + 1);
    const areas = [...usos.keys()]
      .map(id => ({ id, slug: plano(sistemaDe.get(id)?.nombre || id), nombre: sistemaDe.get(id)?.nombre || '', imagen: sistemaDe.get(id)?.imagen || null, n: usos.get(id) || 0, orden: sistemaDe.get(id)?.orden ?? 999 }))
      .filter(a => a.nombre)
      // De más a menos proyectos, de izquierda a derecha (2026-11-05, Eugenio: «Energía tiene 16,
      // está lo más a la izquierda posible»); a igualdad, el orden de la tabla de Sistemas.
      .sort((a, b) => b.n - a.n || a.orden - b.orden);

    // LOS PROYECTOS, JUNTOS POR CATEGORÍA (2026-11-10, Eugenio: «el orden ya no es el estado»): las
    // categorías en el orden de arriba y, dentro de cada una, el de la tabla. Los que no tienen
    // categoría, al final. Las entradas ocultas solo salen en el editor.
    const lugar = new Map(areas.map((a, i) => [a.id, i]));
    const categoriaDe = (f: Fila) => lista(f.celdas[colArea]?.valor).find(id => lugar.has(id)) || null;
    const posicion = (f: Fila) => { const c = categoriaDe(f); return c ? lugar.get(c)! : areas.length; };
    // LAS COMUNIDADES BENEFICIADAS, APARTE (2026-11-25, Eugenio: «separa lo que son invenciones de lo que son comunidades
    // beneficiadas; las comunidades beneficiadas ponlas abajo»). `sitio.beneficiarias` = { columna, opcion }: la columna
    // «Tipo» de la tabla de proyectos y su opción «Comunidad beneficiada». Esas filas salen abajo, en su propio bloque,
    // aunque estén dentro de otro proyecto (los proyectos de Sol Solidario, las comunidades de los pueblos…).
    const benef = raiz?.config?.sitio?.beneficiarias as { columna?: string; opcion?: string } | undefined;
    const esBeneficiaria = (f: Fila) => {
      if (!benef?.columna || !benef.opcion) return false;
      const v = f.celdas[benef.columna]?.valor;
      return Array.isArray(v) ? v.map(String).includes(benef.opcion) : v === benef.opcion;
    };
    const conNombre = (f: Fila) => (edicion ? true : !f.oculta && f.pagina_id) && String(f.celdas[colNombre]?.valor || f.pagina?.titulo || '').trim();
    const beneficiarias = proyectos.filas.filter(f => conNombre(f) && esBeneficiaria(f)).sort((a, b) => posicion(a) - posicion(b) || a.orden - b.orden);
    const filas = [...proyectos.filas]
      .filter(f => conNombre(f) && !esBeneficiaria(f))
      // Uno de dentro de otro proyecto sale también aquí si su «Tipo» dice que es un invento (2026-11-26, Eugenio:
      // «saca la Plataforma Solar Crowd como invento, y los Productos Solares de la Tienda también»).
      .filter(f => !madre || lista(f.celdas[madre]?.valor).length === 0 || (!!benef?.columna && f.celdas[benef.columna]?.valor != null && f.celdas[benef.columna]?.valor !== ''))
      // Los que están dentro de otro proyecto (su «Elemento madre») salen en la página de ese
      // proyecto, no aquí (2026-11-12, `SubproyectosSitio.tsx`). En el editor siguen, para editarlos.
      // En el editor, igual (2026-11-12, Eugenio: «tiene que ser igual lo que se ve en el dominio público de lo que
      // hay detrás»): se editan en la página de su madre o en la base de datos («Ver los bloques»).
      .sort((a, b) => posicion(a) - posicion(b) || a.orden - b.orden);
    const opcionesArea: EstadoTarjeta[] = [...sistemaDe.entries()].map(([id, x]) => ({ id, label: x.nombre })).sort((a, b) => a.label.localeCompare(b.label, 'es'));
    // EL ESTADO DE CADA PROYECTO (2026-12-02, Eugenio: «permite poner el estado de cada proyecto de innovación, que lo
    // pueda modificar desde su cuenta de admin cuando inicia sesión, y que aparezca en las tarjetas de la página de
    // inicio»). It is the table's «Estado» column, the same one the project's own page shows next to its year; its
    // options (and their colours) are the table's, so a new state added there appears here with nothing to deploy.
    const colEstado = cols.find(c => c.tipo === 'seleccion' && /^estado$/i.test(String(c.nombre).trim())) || null;
    const opcionesEstado: EstadoTarjeta[] = (colEstado?.opciones || []).map(o => ({ id: o.id, label: o.label, color: o.color }));
    const estadoDe = (f: { celdas?: Record<string, Celda> }): EstadoTarjeta | null => {
      if (!colEstado) return null;
      const v = f.celdas?.[colEstado.id]?.valor;
      const id = Array.isArray(v) ? String(v[0] ?? '') : v == null ? '' : String(v);
      return opcionesEstado.find(o => o.id === id) || null;
    };
    // The card's own title and line (2026-12-02, migration 0256), found by name like «Estado».
    const colTituloPortada = cols.find(c => c.tipo === 'texto' && /^t[ií]tulo en portada$/i.test(String(c.nombre).trim()))?.id || '';
    const colFrasePortada = cols.find(c => c.tipo === 'texto' && /^frase en portada$/i.test(String(c.nombre).trim()))?.id || '';
    const textoCelda = (f: { celdas?: Record<string, Celda> }, col: string) => (col ? String(f.celdas?.[col]?.valor ?? '').trim() : '');
    const textosDe = (f: { celdas?: Record<string, Celda> }) => ({ titulo: textoCelda(f, colTituloPortada) || undefined, frase: textoCelda(f, colFrasePortada) || undefined });
    return { colNombre, colArea, areas, filas, beneficiarias, categoriaDe, opcionesArea, colEstado: colEstado?.id || '', opcionesEstado, estadoDe, colTituloPortada, colFrasePortada, textosDe, nombreArea: (id: string) => sistemaDe.get(id)?.nombre || '' };
  }, [proyectos, sistemas, raiz]);

  // Las personas: su foto (la portada de su página) y su nombre.
  const gente = useMemo(() => {
    if (!personas) return null;
    // Sus columnas se encuentran por la tabla a la que apuntan: Sistemas (sus áreas) y Proyectos.
    const tSistemas = raiz?.config?.sitio?.sistemas, tProyectos = raiz?.config?.sitio?.proyectos;
    const colAreas = (personas.conexiones || []).find(c => c.tabla_id === tSistemas)?.columna_id || '';
    const colProy = (personas.conexiones || []).find(c => c.tabla_id === tProyectos)?.columna_id || '';
    // Their role in the lab (2026-12-02, Eugenio: «en Eugenio pon que es el Coordinador del Laboratorio Luz &
    // Humanidad»): a text column called «Rol», added by migration 0252 and editable in the table.
    const colRol = (personas.columnas || []).find(c => c.tipo === 'texto' && /^rol$/i.test(String(c.nombre).trim()))?.id || '';
    return personas.filas
      .filter(f => !f.oculta && f.pagina_id && String(f.pagina?.titulo || '').trim())
      .map(f => ({ id: f.pagina_id!, nombre: String(f.pagina?.titulo || '').trim(), foto: f.pagina?.imagen || null,
        rol: colRol ? String(f.celdas[colRol]?.valor || '').trim() : '',
        areas: lista(f.celdas[colAreas]?.valor), proyectos: lista(f.celdas[colProy]?.valor) }));
  }, [personas, raiz]);

  // A project's name and area by its row, for Diseño 3's people groups (`PersonasDisenoTres`).
  const proyectoDe = useMemo(() => {
    const m = new Map<string, { titulo: string; area: string | null }>();
    if (modelo && proyectos) for (const f of proyectos.filas) {
      const titulo = String(f.celdas[modelo.colNombre]?.valor || f.pagina?.titulo || '').trim();
      if (titulo) m.set(f.id, { titulo, area: lista(f.celdas[modelo.colArea]?.valor).map(modelo.nombreArea).find(Boolean) || null });
    }
    return (id: string) => m.get(id) || null;
  }, [modelo, proyectos]);

  // En el escaparate se espera también a la presentación, el mapa y la historia: si no, un
  // `#personas` bajaría antes de que se pintaran y la página se movería después.
  const esEscaparate = raiz?.config?.sitio?.escaparate === true;
  useBajarAlAncla(!!modelo && (!esEscaparate || datos !== undefined));
  // Before the early returns: a hook (2026-11-27, Diseño 1).
  const diseno = useDiseno();
  // Diseño 4 paints the whole page purple, header and footer included (2026-12-12, `disenoCuatro/tema.ts`).
  const oscuro = diseno === '4' && esEscaparate;
  usarTemaMorado(oscuro);
  // Editing the site in place, on its own domain (2026-12-02). Not inside the platform's editor (`edicion`).
  const edSitio = useEdicionSitio();

  if (fallo) return <div className="py-24 text-center text-sm text-slate-500">No se han podido cargar los proyectos. Inténtalo dentro de un momento.</div>;
  if (!modelo || !raiz) return <div className="grid min-h-[50vh] place-items-center py-24 text-sm text-slate-400 animate-pulse">Cargando los proyectos…</div>;

  // EL ESCAPARATE (2026-11-06, Eugenio: «quita los filtros de energía, vivienda, movilidad…»):
  // sin categorías, todos los proyectos.
  const escaparate = raiz.config?.sitio?.escaparate === true;
  const activa = escaparate ? null : modelo.areas.find(a => a.slug === area) || null;
  const visibles = activa ? modelo.filas.filter(f => lista(f.celdas[modelo.colArea]?.valor).includes(activa.id)) : modelo.filas;
  // LAS PERSONAS DEL ÁREA ELEGIDA (2026-11-05, Eugenio: «si se escoge Movilidad, que solo te
  // enseñe personas relacionadas con esa categoría»): las que tienen esa área en sus Áreas, o
  // trabajan en un proyecto de esa área.
  const proyectosDelArea = activa ? new Set(visibles.map(f => f.id)) : null;
  const genteVisible = gente && activa
    ? gente.filter(p => p.areas.includes(activa.id) || p.proyectos.some(x => proyectosDelArea!.has(x)))
    : gente;
  const elegir = (slug: string) => { setArea(slug); ponerArea(slug); window.scrollTo({ top: 0 }); };
  // En el escaparate las tarjetas cuelgan del «Proyectos» oculto (h2), así que su título es h3; en
  // los demás sitios siguen siendo h2 (2026-11-07, revisión de la portada).
  const Titulo = escaparate ? 'h3' : 'h2';
  // La dirección de un proyecto en el mapa y en la historia: la misma que la de su tarjeta; si el
  // navegador aún no conoce su nombre corto, el que da el servidor (el del mapa del pie).
  const enlaceProyecto = (p: ProyectoPortada) => {
    const e = sitio ? sitio.enlacePagina(p.pagina) : '';
    return e && !e.includes('/p/') ? e : p.url;
  };

  // Los sectores de la portada, si la raíz los define; también en el editor, que enseña lo mismo que la web
  // (2026-11-12). Dentro de cada sector, el orden de la tabla: el que se cambia arrastrando las tarjetas.
  // `destacado` (2026-11-24, Eugenio: «Innovación en Política, bien grande»): el sector ocupa las dos columnas de la
  // matriz y su título es más grande.
  type Sector = { titulo: string; areas?: string[]; icono?: string; destacado?: boolean; vision?: { texto?: string; claves?: string[] } };
  // Un color por sector, por su orden (no en la configuración: lo que va en ella se traduce en lighthumanity.org).
  const COLORES_SECTOR = ['sky', 'violet', 'amber', 'emerald', 'rose'];
  // Economía teal since it has its own sector again (2026-11-27), so it does not look like Política.
  const COLOR_DEL_ICONO: Record<string, string> = { Movilidad: 'sky', 'Economía': 'teal', 'Política': 'violet', 'Energía': 'amber', Vivienda: 'emerald', Cultura: 'rose', 'Educación': 'orange', Agricultura: 'lime', Salud: 'red', Seguridad: 'blue', Relaciones: 'pink' };
  const defSectores = (raiz.config?.sitio?.sectores || null) as Sector[] | null;
  const agrupar = (todas: Fila[], beneficiarias = false) => {
    const usados = new Set<string>();
    const areasDe = (f: Fila) => lista(f.celdas[modelo.colArea]?.valor).map(id => plano(modelo.nombreArea(id))).filter(Boolean);
    const grupos = defSectores!.map(d => {
      const quiere = new Set((d.areas || []).map(plano));
      const filas = todas.filter(f => !usados.has(f.id) && areasDe(f).some(a => quiere.has(a))).sort((a, b) => a.orden - b.orden);
      filas.forEach(f => usados.add(f.id));
      // El color va con el sector (por su icono), no con su sitio: así no cambia al reordenarlos (2026-11-13).
      const color = COLOR_DEL_ICONO[d.icono || ''] || COLORES_SECTOR[defSectores!.indexOf(d) % COLORES_SECTOR.length];
      return { titulo: d.titulo, icono: d.icono, color, otros: false, destacado: d.destacado === true, vision: d.vision || null, filas, clave: `sector:${defSectores!.indexOf(d)}` };
    });
    const resto = todas.filter(f => !usados.has(f.id)).sort((a, b) => a.orden - b.orden);
    // Su icono, por su nombre cuando lo tiene (2026-11-24: «Otras innovaciones» pasa a llamarse «Informática»).
    // `sitio.otrosDestacado` (2026-11-24, «todas las tarjetas en el mismo formato»): también a todo el ancho.
    if (resto.length) grupos.push({ titulo: String(raiz.config?.sitio?.sectorOtros || 'Otras innovaciones'), icono: String(raiz.config?.sitio?.iconoOtros || 'Otras'), color: 'slate', otros: true, destacado: raiz.config?.sitio?.otrosDestacado === true, vision: raiz.config?.sitio?.visionOtros || null, filas: resto, clave: 'otros' });
    // Abajo, el nombre del sector sin «Innovación en»: «Energía», «Vivienda».
    if (beneficiarias) grupos.forEach(g => { g.titulo = g.titulo.replace(/^Innovaci[oó]n en (?:el sector (?:de la |de los |del |de )?)?/i, '').replace(/^./, l => l.toUpperCase()); g.destacado = true; });
    return grupos.filter(g => g.filas.length);
  };
  const conSectores = escaparate && !activa && Array.isArray(defSectores) && defSectores.length > 0;
  // Diseño 1 or Diseño 2 (the wheel of areas, 2026-12-02): either replaces the sector rows on the public home page.
  const disenoUno = conSectores && !edicion;
  const sectores = conSectores ? agrupar(visibles) : null;
  const sectoresBeneficiarias = conSectores && modelo.beneficiarias.length ? agrupar(modelo.beneficiarias, true) : null;

  // Un panel por sector (`FilaSector`): los de las invenciones y, abajo, los de las comunidades beneficiadas.
  const pintarSectores = (grupos: NonNullable<typeof sectores>, prefijo: string, desdeN: number) => {
            // TERCERA FORMA (2026-11-12, Eugenio: «que cada sector de innovación ocupe una línea… con un slider o un botón
            // de mostrar más… que todos los proyectos tengan el mismo tamaño… quita la categoría de la tarjeta, ya
            // están englobados en un sector»): un panel por sector a todo el ancho (`FilaSector`), tarjetas iguales y
            // sin etiqueta. Un color por sector, por su orden.
            const COLOR: Record<string, { borde: string; icono: string }> = {
              sky: { borde: 'sm:border-t-sky-500', icono: 'text-sky-600' }, violet: { borde: 'sm:border-t-violet-500', icono: 'text-violet-600' },
              amber: { borde: 'sm:border-t-amber-500', icono: 'text-amber-600' }, emerald: { borde: 'sm:border-t-emerald-500', icono: 'text-emerald-600' },
              rose: { borde: 'sm:border-t-rose-500', icono: 'text-rose-600' }, lime: { borde: 'sm:border-t-lime-500', icono: 'text-lime-600' },
              teal: { borde: 'sm:border-t-teal-500', icono: 'text-teal-600' }, red: { borde: 'sm:border-t-red-500', icono: 'text-red-600' }, blue: { borde: 'sm:border-t-blue-500', icono: 'text-blue-600' },
              pink: { borde: 'sm:border-t-pink-500', icono: 'text-pink-600' }, orange: { borde: 'sm:border-t-orange-500', icono: 'text-orange-600' },
              slate: { borde: 'sm:border-t-slate-500', icono: 'text-slate-600' },
            };
            let n = desdeN;
            return grupos.map(g => {
              const c = COLOR[g.color || 'slate'] || COLOR.slate;
              // En el móvil, solo lo que cambia («Movilidad»); el título entero, desde `sm`.
              const m = g.titulo.match(/^(Innovaci[oó]n en (?:el sector (?:de la |de los |del |de )?)?)(.+)$/i);
              const titulo = m ? <><span className="hidden sm:inline">{m[1]}</span><span className="max-sm:inline-block max-sm:first-letter:uppercase">{m[2]}</span></> : g.titulo;
              const desde = n; n += g.filas.length;
              return (
                <FilaSector key={g.titulo} id={`${prefijo}${plano(g.titulo)}`} titulo={titulo}
                  colorBorde={c.borde} filas={g.filas} estrecha={!g.destacado} grande={g.destacado}
                  clase={g.destacado ? '@5xl:col-span-2' : ''}
                  pintar={(f, claseLi) => tarjetaDe(f, desde + g.filas.indexOf(f), true, true, claseLi, g.filas)} />
              );
            });
  };

  // Quien gestiona la web ordena arrastrando: en el editor de humanity.wiki y en la propia web con la sesión abierta.
  const ordenable = !!edicion || equipo;
  const tarjetaDe = (f: Fila, i: number, compacta = false, sinPildora = false, claseLi = '', grupo: Fila[] = visibles) => {
    const nombre = String(f.celdas[modelo.colNombre]?.valor || f.pagina?.titulo || '').trim();
    const img = f.pagina?.imagen || null;
    const enc = f.pagina?.encuadre;
    const categoria = modelo.categoriaDe(f);
    const nombreCategoria = categoria ? modelo.nombreArea(categoria) : '';
    const descripcion = (f.pagina?.descripcion || '').trim();
    // In the sector rows the area is already the sector's title, so the white pill says the project's state instead
    // (2026-12-02); in the editor it is a list that saves into the «Estado» cell as soon as it changes.
    const estado = sinPildora ? modelo.estadoDe(f) : null;
    return (
      <li key={f.id} className={cn('relative', claseLi, ordenable && 'cursor-grab active:cursor-grabbing', arrastrada === f.id && 'opacity-40')}
        {...(ordenable ? {
          // En el editor se arrastra desde el asa (los textos se escriben en la tarjeta); en la web, la tarjeta entera.
          draggable: edicion ? undefined : true,
          onDragStart: (e: React.DragEvent) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', f.id); arrastradaRef.current = f.id; setArrastrada(f.id); },
          onDragOver: (e: React.DragEvent) => {
            if (!arrastrada || arrastrada === f.id) return;
            e.preventDefault(); e.dataTransfer.dropEffect = 'move';
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            const lado = e.clientX < r.left + r.width / 2 ? 'antes' : 'despues';
            if (destino?.id !== f.id || destino.lado !== lado) setDestino({ id: f.id, lado });
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            const id = arrastrada, lado = destino?.id === f.id ? destino.lado : 'antes';
            setArrastrada(null); setDestino(null);
            if (id && id !== f.id) moverProyecto(id, f.id, lado);
          },
          onDragEnd: (e: React.DragEvent) => { if (edicion) (e.currentTarget as HTMLElement).removeAttribute('draggable'); arrastradaRef.current = null; setArrastrada(null); setDestino(null); },
          // Con el teclado: Alt + flechas, dentro de su fila.
          onKeyDown: (e: React.KeyboardEvent) => {
            if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
            const k = grupo.findIndex(x => x.id === f.id), otra = grupo[k + (e.key === 'ArrowLeft' ? -1 : 1)];
            if (!otra) return;
            e.preventDefault();
            moverProyecto(f.id, otra.id, e.key === 'ArrowLeft' ? 'antes' : 'despues');
          },
        } : {})}>
        {destino?.id === f.id && arrastrada && arrastrada !== f.id && (
          <span aria-hidden className={cn('pointer-events-none absolute inset-y-2 z-20 w-1 rounded-full bg-sky-500', destino.lado === 'antes' ? '-left-2.5' : '-right-2.5')} />
        )}
        {(() => {
          const tarjeta = (
            <TarjetaPortada nombre={nombre} imagen={img} encuadre={enc} descripcion={descripcion} Titulo={Titulo} prioridad={i} compacta={compacta}
              pildora={sinPildora ? estado : categoria ? { id: categoria, label: nombreCategoria } : null}
              iconoPildora={!sinPildora && nombreCategoria ? iconoCategoria(nombreCategoria) : undefined} nombrePildora={sinPildora ? 'Estado' : 'Categoría'}
              edicion={edicion ? {
                onNombre: v => guardarCelda(f.id, modelo.colNombre, v),
                onDescripcion: v => guardarDescripcion(f.id, v),
                // Sin etiqueta de categoría en los sectores, como en la web: allí el sector ya la dice. Va el estado.
                opciones: sinPildora ? modelo.opcionesEstado : modelo.opcionesArea,
                onPildora: sinPildora
                  ? (modelo.colEstado ? id => guardarCelda(f.id, modelo.colEstado, id) : undefined)
                  : modelo.colArea ? id => guardarCelda(f.id, modelo.colArea, id ? [id] : []) : undefined,
              } : undefined}
              esquina={edicion ? <>
                {f.oculta && <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white">Oculta</span>}
                {f.pagina_id && <Link to={`/paginas/${f.pagina_id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/90 px-3 text-xs font-bold text-slate-700 shadow-sm backdrop-blur hover:bg-white">
                  <Pencil className="h-3.5 w-3.5" /> Abrir
                </Link>}
              </> : undefined} />
          );
          return edicion
            ? <div className={cn(CLASE_TARJETA_PORTADA, f.oculta && 'opacity-60')}>{tarjeta}</div>
            : webs[f.pagina_id!] && webs[f.pagina_id!] !== window.location.hostname
              ? <a href={`https://${webs[f.pagina_id!]}/`} draggable={ordenable ? false : undefined} className={CLASE_TARJETA_PORTADA}>{tarjeta}</a>
              : <Link to={sitio ? sitio.enlacePagina(f.pagina_id!) : `/p/${f.pagina_id}`} draggable={ordenable ? false : undefined} className={CLASE_TARJETA_PORTADA}>{tarjeta}</Link>;
        })()}
        {ordenable && (
          <span aria-hidden title="Arrastra para cambiar el orden (Alt + flechas con el teclado)"
            onPointerDown={edicion ? e => {
              const li = (e.currentTarget as HTMLElement).closest('li');
              if (!li) return;
              li.setAttribute('draggable', 'true');
              const soltar = () => { if (!arrastradaRef.current) li.removeAttribute('draggable'); window.removeEventListener('pointerup', soltar); };
              window.addEventListener('pointerup', soltar);
            } : undefined}
            className={cn('absolute left-1/2 top-2 z-10 grid h-7 w-7 -translate-x-1/2 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm', edicion ? 'cursor-grab' : 'pointer-events-none')}>
            <GripVertical className="h-4 w-4" />
          </span>
        )}
        {equipo && !edicion && f.pagina_id && (
          <a href={`https://humanity.wiki/paginas/${encodeURIComponent(f.pagina_id)}`} target="_blank" rel="noopener noreferrer"
            title={`Editar «${nombre}»`} aria-label={`Editar «${nombre}»`}
            className="absolute right-3 top-12 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-slate-900">
            <Pencil className="h-4 w-4" />
          </a>
        )}
      </li>
    );
  };

  const tile = (activo: boolean) => cn(
    'flex h-[72px] w-[84px] shrink-0 flex-col items-center justify-between rounded-xl border px-1 py-1.5 transition-colors',
    activo ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
  );

  return (
    <div data-vista-proyectos className="mx-auto w-full max-w-[1280px] px-4 pb-20 sm:px-6">
      {/* LAS CATEGORÍAS, EN UNA SOLA LÍNEA (2026-11-05, Eugenio: «que ocupe solo una línea…
          que ponga igual energía y debajo esté la ilustración y que aparezca el número de
          proyectos, todo mucho más compacto»). El nombre arriba, su ilustración debajo y la
          cuenta; si no caben, la línea se desliza de lado. */}
      {!escaparate && <nav aria-label="Categorías" className="sticky top-0 z-30 -mx-4 overflow-x-auto bg-white/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0 [scrollbar-width:none]">
        <div className="flex w-max min-w-full items-center justify-start gap-1.5 lg:justify-center">
          <button type="button" onClick={() => elegir('')} aria-pressed={!activa} className={tile(!activa)}>
            <span className="text-[11px] font-black leading-none">Todos</span>
            <LayoutGrid className={cn('h-6 w-6', !activa ? 'text-white/80' : 'text-slate-400')} strokeWidth={1.5} />
            <span className={cn('text-[10px] font-bold leading-none', !activa ? 'text-white/70' : 'text-slate-400')}>{modelo.filas.length}</span>
          </button>
          {modelo.areas.map(a => (
            <button key={a.id} type="button" onClick={() => elegir(a.slug)} aria-pressed={activa?.id === a.id} title={`${a.nombre}: ${a.n} proyectos`} className={tile(activa?.id === a.id)}>
              <span className="max-w-full truncate text-[11px] font-black leading-none">{a.nombre}</span>
              {a.imagen
                ? <img src={miniatura(a.imagen, 72)} alt="" loading="lazy" decoding="async" className={cn('h-7 w-14 rounded object-cover', activa?.id === a.id && 'opacity-90')} />
                : <span aria-hidden className="h-7 w-14 rounded bg-slate-100" />}
              <span className={cn('text-[10px] font-bold leading-none', activa?.id === a.id ? 'text-white/70' : 'text-slate-400')}>{a.n}</span>
            </button>
          ))}
        </div>
      </nav>}

      {/* Quien gestiona la web añade o edita desde aquí; se abre en el editor de humanity.wiki. */}
      {equipo && !escaparate && (
        <div className="mt-2 flex items-center justify-end gap-2">
          <a href={`https://humanity.wiki/paginas/${encodeURIComponent(raizId)}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:border-slate-300 hover:text-slate-900">
            <Plus className="h-3.5 w-3.5" /> Añadir proyecto
          </a>
        </div>
      )}

      {/* A TODO EL ANCHO DEL ESCRITORIO (2026-11-10, Eugenio: «tres por fila, pero aprovecha el ancho total»):
          la portada y las tarjetas se salen de la columna de lectura; lo de debajo sigue en ella. En el
          editor, no: allí el ancho lo marcan sus paneles. */}
      <div style={escaparate && !edicion ? { width: ANCHO_TARJETAS, marginLeft: `calc((100% - ${ANCHO_TARJETAS}) / 2)` } : undefined}>
      {/* LA PRESENTACIÓN (2026-11-07, Eugenio: «haz todas las propuestas… con alta calidad, no
          quiero nada cutre»): qué es el laboratorio en una línea y el botón de colaborar,
          encima de las tarjetas y sin empujarlas fuera de la primera pantalla. */}
      {/* Sin el titular ni el botón cuando `sitio.presentacion` es false (2026-11-12: Colaborar sube a la barra). */}
      {/* DISEÑO 1 (2026-11-27, Eugenio: «tocando en el logo se puede elegir diseño 1 o diseño 2»): the areas menu and
          three illustrated tools per area (disenoUno/PortadaDisenoUno.tsx) instead of the presentation, the sector
          rows, the communities and the principles. Only on the public home page, never in the editor. */}
      {disenoUno && sectores ? (() => {
        // EDITING IN PLACE (2026-12-02): the same design, with its texts answering to a click. Cells go through
        // `guardarCelda` (the table's own save, which checks the permission); a vision or its key words go into the
        // root's config, read fresh and written with its version so a save made meanwhile is not overwritten.
        const cambiarVision = (clave: string, cambio: (v: { texto?: string; claves?: string[] }) => { texto?: string; claves?: string[] }) => {
          const aplicar = (cfg: any) => {
            const st = (cfg.sitio = cfg.sitio || {});
            if (clave === 'otros') st.visionOtros = cambio({ ...(st.visionOtros || {}) });
            else {
              const i = Number(clave.split(':')[1]);
              if (!Array.isArray(st.sectores) || !st.sectores[i]) return cfg;
              st.sectores[i] = { ...st.sectores[i], vision: cambio({ ...(st.sectores[i].vision || {}) }) };
            }
            return cfg;
          };
          setRaiz(r => (r ? { ...r, config: aplicar(structuredClone(r.config || {})) } : r));
          void cambiarConfigPagina(raizId, aplicar).then(ok => { if (!ok) edSitio.avisar('No se ha podido guardar la visión. Recarga la página e inténtalo otra vez.'); });
        };
        const editar: EdicionPortada | null = edSitio.edita && !edicion ? {
          onTitulo: (f, v) => { if (modelo.colTituloPortada) void guardarCelda(f.id, modelo.colTituloPortada, v); else edSitio.avisar('Falta la columna «Título en portada» en la tabla.'); },
          onFrase: (f, v) => { if (modelo.colFrasePortada) void guardarCelda(f.id, modelo.colFrasePortada, v); else edSitio.avisar('Falta la columna «Frase en portada» en la tabla.'); },
          opcionesEstado: modelo.opcionesEstado,
          onEstado: (f, id) => { if (modelo.colEstado) void guardarCelda(f.id, modelo.colEstado, id); },
          onVision: (clave, texto) => cambiarVision(clave, v => ({ ...v, texto: texto || undefined })),
          onClaves: (clave, claves) => cambiarVision(clave, v => ({ ...v, claves })),
        } : null;
        const comunes = {
          textosDe: (f: { id: string }) => modelo.textosDe(f as Fila),
          editar,
          grupos: sectores, beneficiarias: sectoresBeneficiarias,
          nombreFila: (f: { id: string; pagina?: { titulo?: string | null } | null }) => String((f as Fila).celdas[modelo.colNombre]?.valor || f.pagina?.titulo || '').trim(),
          estadoDe: (f: { id: string }) => modelo.estadoDe(f as Fila),
          destino: (f: { pagina_id?: string | null }) => !f.pagina_id ? null
            : webs[f.pagina_id] && webs[f.pagina_id] !== window.location.hostname ? { href: `https://${webs[f.pagina_id]}/`, fuera: true }
            : { href: sitio ? sitio.enlacePagina(f.pagina_id) : `/p/${f.pagina_id}`, fuera: false },
        };
        return (
          <Suspense fallback={null}>
            {diseno === '5'
              // The map (2026-12-12, 22:08): no in-place editing either; its words live in `disenoCinco/escalas.ts`.
              ? <PortadaDisenoCinco portada={datos} enlaceProyecto={enlaceProyecto} enlacePersona={id => (sitio ? sitio.enlacePagina(id) : `/p/${id}`)}
                  logo={raiz.config?.icono || null} marca={raiz.titulo || ''}
                  participa={enlaceColabora(raiz.config?.sitio?.colabora, sitio)?.href || null} raizId={raizId}
                  personas={gente?.map(p => ({ ...p, areas: p.areas.map(id => modelo.nombreArea(id)).filter(Boolean) })) || null} />
              : diseno === '4'
              // The circles (2026-12-12), like the flower, have no in-place editing.
              ? <PortadaDisenoCuatro {...comunes} logo={raiz.config?.icono || null} marca={raiz.titulo || ''} principios={raiz.config?.sitio?.principios || null} portada={datos} />
              : diseno === '3'
              // The flower (2026-12-12) has no in-place editing: the team edits texts in Diseño 1 or 2.
              ? <PortadaDisenoTres {...comunes} logo={raiz.config?.icono || null} marca={raiz.titulo || ''} principios={raiz.config?.sitio?.principios || null} portada={datos} />
              : diseno === '2'
              ? <PortadaDisenoDos {...comunes} logo={raiz.config?.icono || null} marca={raiz.titulo || ''} />
              : <PortadaDisenoUno {...comunes} />}
          </Suspense>
        );
      })() : (<>
      {escaparate && raiz.config?.sitio?.presentacion !== false && <PresentacionSitio cfg={raiz.config} edicion={edicion} />}

      {/* LAS TARJETAS (2026-11-06, Eugenio: «el título en blanco con un poco de sombra y de fondo
          la portada, como en la página del proyecto; debajo la descripción en letra pequeña sobre
          blanco; el estado y el año arriba de la imagen y algo más grandes; todas del mismo tamaño,
          dos por fila»). Las primeras cargan ya y con prioridad; el resto, al acercarse. */}
      {/* Sin título visible arriba (2026-11-26, Eugenio: «el nuevo título quítalo»). */}
      {escaparate && <h2 className="sr-only">Proyectos</h2>}
      {/* LOS SECTORES DE INNOVACIÓN (2026-11-12, Eugenio: «agrupa los proyectos de la página de inicio en
          sectores: una tarjeta grande donde están esas tarjetas un poco más pequeñas… que se vean varios
          sectores a lo ancho y largo de la página»). `sitio.sectores` de la raíz: cada sector reúne las
          categorías (filas de Sistemas) que nombra; lo que no cae en ninguno va a «Otras innovaciones». */}
      {sectores ? (
        // UNA MATRIZ DE 2 × 2 (2026-11-13, Eugenio: «arriba movilidad y energía, abajo socioeconómico y vivienda… las
        // tarjetas un poco más pequeñas, que en la primera plana de un ordenador se vean esos cuatro sectores»): dos
        // sectores por fila cuando cabe (por el ancho de la caja, así el editor, más estrecho, sigue en una columna).
        <div className="@container">
        <div data-ancla="proyectos" data-sectores className="mt-6 grid scroll-mt-36 grid-cols-1 gap-8 outline-none sm:mt-8 sm:scroll-mt-24 sm:gap-5 @5xl:grid-cols-2 @5xl:items-start 2xl:gap-6">
          {pintarSectores(sectores, 'sector-', 0)}
        </div>
        </div>
      ) : (
      <ul data-ancla="proyectos" className={cn('grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2', escaparate ? 'lg:grid-cols-3 ' + 'mt-6 scroll-mt-36 outline-none sm:mt-8 sm:scroll-mt-24' : 'mt-4')}>
        {visibles.map((f, i) => tarjetaDe(f, i))}
        {edicion && (
          <li>
            <button type="button" onClick={anadirProyecto}
              className="grid aspect-[3/2] h-full w-full place-items-center rounded-2xl border-2 border-dashed border-slate-300 text-sm font-bold text-slate-500 transition-colors hover:border-slate-500 hover:text-slate-800">
              <span className="inline-flex items-center gap-2"><Plus className="h-4 w-4" /> Añadir proyecto</span>
            </button>
          </li>
        )}
      </ul>
      )}
      {sectores && edicion && (
        <button type="button" onClick={anadirProyecto}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full border-2 border-dashed border-slate-300 px-4 text-sm font-bold text-slate-500 transition-colors hover:border-slate-500 hover:text-slate-800">
          <Plus className="h-4 w-4" /> Añadir proyecto
        </button>
      )}
      {/* LAS COMUNIDADES BENEFICIADAS, ABAJO (2026-11-25): las que viven de esos inventos, por sector. */}
      {sectoresBeneficiarias && (
        <section data-ancla="comunidades" aria-label="Comunidades beneficiadas" className="mt-14 scroll-mt-36 outline-none sm:mt-20 sm:scroll-mt-24">
          <Apartado titulo="Comunidades beneficiadas" texto="Las personas, pueblos y comunidades que ya disfrutan de esos inventos." />
          <div className="@container">
            <div data-sectores-beneficiarias className="mt-6 grid grid-cols-1 gap-8 sm:mt-8 sm:gap-5 @5xl:grid-cols-2 @5xl:items-start 2xl:gap-6">
              {pintarSectores(sectoresBeneficiarias, 'comunidades-', visibles.length)}
            </div>
          </div>
        </section>
      )}
      </>)}
      {aviso && (edicion || equipo) && <p role="alert" className="mt-3 text-sm font-bold text-rose-600">{aviso}</p>}
      {ordenable && <p aria-live="polite" className="sr-only">{anuncio}</p>}
      </div>
      {visibles.length === 0 && <p className="py-16 text-center text-sm text-slate-500">No hay proyectos en esta categoría.</p>}

      {/* DÓNDE TRABAJAMOS Y NUESTRA HISTORIA (2026-11-07): el dónde y el cuándo de los proyectos,
          después de verlos y antes de las personas y los medios. */}
      {/* «Dónde trabajamos», oculto con `sitio.mostrarMapa: false` (2026-11-13, Eugenio: «oculta la sección de dónde trabajamos»). */}
      {escaparate && datos && raiz.config?.sitio?.mostrarMapa !== false && <MapaProyectosSitio datos={datos} enlace={enlaceProyecto} />}
      {escaparate && datos && (diseno === '3' || diseno === '4' || diseno === '5'
        // 2026-12-12 (21:01), Eugenio: «más que un bosque que va creciendo, es como una carretera que se va recorriendo…
        // Un camino rural donde va habiendo más personas… van apareciendo ramas». Replaces the tree of that afternoon.
        ? <Suspense fallback={null}><CaminoHistoria datos={datos} enlace={enlaceProyecto} oscuro={oscuro}
            personas={gente?.map(p => ({ id: p.id, nombre: p.nombre, foto: p.foto, proyectos: p.proyectos })) || null} /></Suspense>
        : <HistoriaSitio datos={datos} enlace={enlaceProyecto} />)}

      {/* LAS PERSONAS, AL FINAL DE LA PORTADA (2026-11-05, Eugenio: «que la base de datos de
          personas esté en la página inicial y que te haga un scroll down hasta allí»). El menú
          baja hasta aquí (`sitio.anclas`, en `VistaPagina`) en vez de abrir otra página. */}
      {gente && gente.length > 0 && genteVisible && (diseno === '3' || diseno === '4' || diseno === '5') && !activa && (
        <Suspense fallback={null}>
          {/* 2026-12-12 (later), Eugenio: «en la parte de los humanos pon equipo humano, Luz & Humanidad». */}
          <PersonasDisenoTres titulo="Equipo humano Luz & Humanidad" oscuro={oscuro}
            personas={genteVisible.map(p => ({ ...p, areas: p.areas.map(id => modelo.nombreArea(id)).filter(Boolean) }))}
            proyectoDe={proyectoDe} enlace={id => (sitio ? sitio.enlacePagina(id) : `/p/${id}`)} />
        </Suspense>
      )}
      {gente && gente.length > 0 && genteVisible && !((diseno === '3' || diseno === '4' || diseno === '5') && !activa) && (
        <section data-ancla="personas" className="mt-20 scroll-mt-36 sm:scroll-mt-24">
          {/* 2026-11-27, Eugenio: «el título de personas un poco más grande, como el resto de títulos… pon personas que han
              contribuido en el laboratorio de Luz y Humanidad». Same size as «Cómo ha crecido la asociación Luz & Humanidad». */}
          <h2 className="mx-auto max-w-3xl text-center text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            {activa ? <>Personas del área de {activa.nombre}</> : 'Personas que han contribuido en el laboratorio de Luz & Humanidad'}
          </h2>
          {genteVisible.length === 0 && <p className="mt-4 text-center text-sm text-slate-400">Todavía no hay personas en esta área.</p>}
          {/* 2026-12-02, Eugenio: «haz que aparezcan más grandes». Bigger photos, four or five a row.
              2026-12-12, Eugenio: «quita la parte de en qué proyecto ha contribuido cada uno… que las personas solo
              pongan su nombre… y Eugenio, quítale lo de coordinador y todos los proyectos que tiene, porque es un lío».
              Under each photo, only the name: no role, no projects, no areas. The order is the table's (drag the rows
              in Personas to change it). */}
          <ul className="mt-8 grid list-none grid-cols-2 gap-x-4 gap-y-9 p-0 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {genteVisible.map(p => (
              <li key={p.id} className="flex min-w-0 flex-col items-center text-center">
                <Link to={sitio ? sitio.enlacePagina(p.id) : `/p/${p.id}`} className="group flex flex-col items-center">
                  {p.foto
                    ? <img src={miniatura(p.foto, 224)} alt={p.nombre} loading="lazy" decoding="async" className="h-28 w-28 rounded-full object-cover ring-1 ring-slate-200 transition-transform group-hover:scale-105 sm:h-32 sm:w-32" />
                    : <span className="grid h-28 w-28 place-items-center rounded-full bg-slate-100 text-3xl font-black text-slate-400 sm:h-32 sm:w-32">{p.nombre.slice(0, 1)}</span>}
                  <span className="mt-3 text-[15px] font-bold leading-tight text-slate-900 group-hover:underline sm:text-base">{p.nombre}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* LOS PRINCIPIOS DEL LABORATORIO (2026-11-27). Eugenio, the same day: «pon antes las comunidades beneficiadas que
          los principios, y los principios después de las personas». In both designs. */}
      {escaparate && <PrincipiosSitio cfg={raiz.config?.sitio?.principios} oscuro={oscuro} />}

      {/* EN LOS MEDIOS (2026-11-06): todas las noticias de los proyectos, debajo de las personas. */}
      {/* Diseño 3 and 4: the videos of every project first, playing under the pointer (2026-12-12, `NoticiasSitio.tsx`). */}
      <Suspense fallback={null}><NoticiasSitio raizId={raizId} conVideos={diseno === '3' || diseno === '4' || diseno === '5'} oscuro={oscuro} /></Suspense>

      {/* PROYECTOS QUE NOS INSPIRAN (2026-11-10): lo último antes del pie, al ancho de las tarjetas. */}
      {inspiran && (
        <div style={escaparate && !edicion ? { width: ANCHO_TARJETAS, marginLeft: `calc((100% - ${ANCHO_TARJETAS}) / 2)` } : undefined}>
          <InspiranSitio tabla={inspiran} oscuro={oscuro} />
        </div>
      )}
    </div>
  );
}

/** El encabezado de un apartado de la portada: «Inventos y modelos», «Comunidades beneficiadas». */
function Apartado({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="mt-8 border-b border-slate-200 pb-4 sm:mt-10">
      <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">{titulo}</h2>
      <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate-500">{texto}</p>
    </div>
  );
}

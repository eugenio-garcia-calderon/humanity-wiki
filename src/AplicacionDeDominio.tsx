import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import MontarGraciasDonacion from './components/bloquesDatos/donacion/MontarGraciasDonacion';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProveedorSitio, sitioConAnfitrion } from './components/sitio/ContextoSitio';
import PaginaDeDominio, { type Resuelto } from './pages/PaginaDeDominio';
import SubpaginaSitio from './pages/SubpaginaSitio';
import RutaSitio from './pages/RutaSitio';
import BuscadorSitio from './components/sitio/BuscadorSitio';
import NoEncontradaSitio from './components/sitio/NoEncontradaSitio';
import { resolverPrecargado } from './utils/precargado';
import { ProveedorEdicionSitio } from './components/sitio/edicion/edicionSitio';
const EntrarSitio = lazy(() => import('./components/sitio/edicion/EntrarSitio'));
const MapaDominio = lazy(() => import('./pages/MapaDominio'));
const RedIntercambio = lazy(() => import('./pages/RedIntercambio'));
// A SITE WHOSE HOME IS AN APPLICATION (2026-12-15, Eugenio: «Esto en realidad va a ser solarcrowd.com… reformar la web
// de SolarCrowd, que estaba pensada para préstamos, y evolucionarla a participación colectiva en medios de producción»).
// The home of these sites is the application; every other address of the site (its loan pages, its contracts) is still
// the site's. Keyed by the root page, so it holds on solarcrowd.com, www.solarcrowd.com and solarcrowd.humanity.wiki.
const PORTADA_APLICACION: Record<string, () => ReactNode> = {
  KWMWAFZMATPX: () => <RedIntercambio />,
};

// The one exception to «no lazy» below: the order-tracking page. It is opened
// from an order e-mail, never on a first visit, so it should not make every
// visitor download it (W5, 2026-10-18).
const MiPedido = lazy(() => import('./pages/MiPedido'));

// The second exception: the Planificador económico de proyectos (2026-12-05), a whole application of its own that
// only luzhumanidad.com has and nobody opens on a first visit to a site.
const AppPlanificador = lazy(() => import('./components/planificador/AppPlanificador'));

// ── SIN `lazy` AQUÍ DENTRO (2026-10-01) ──────────────────────────────────────
// Este fichero ya llega aparte de la plataforma (`main.tsx` lo importa a
// demanda), así que partirlo otra vez sólo añadía un viaje más en fila antes
// del título: medido, medio segundo. Y con `lazy`, al montar se enseñaba la
// rueda ENCIMA de la cabecera que el servidor ya había pintado.

/** Lo que contesta el resolvedor, traducido a lo que la pantalla necesita. */
function traducir(status: number, j: any): Resuelto {
  if (status === 404) return { estado: j?.tipo === 'despublicada' ? 'despublicada' : 'no-existe' };
  if (status < 200 || status >= 300) return { estado: 'fallo' };
  return { estado: j?.tipo === 'espacio' ? 'espacio' : 'pagina', datos: j };
}

// ============================================================================
// LA APLICACIÓN QUE SE MONTA EN UN DOMINIO PROPIO (2026-08-22)
// ============================================================================
// Eugenio: «permitir que el usuario ponga su dominio propio en una de sus
// páginas como hace notion».
//
// ── POR QUÉ ES OTRA APLICACIÓN Y NO UNA RUTA MÁS ────────────────────────────
// En `lamieldelasierra.com` no existe la plataforma. No hay barra lateral, no
// hay menú de herramientas, no hay proyectos ni mercado ni asistente. Hay una
// web que es de otra persona.
//
// Montarlo como una ruta dentro de la aplicación grande obligaría a cargar sus
// cincuenta páginas, sus proveedores de datos y su armazón para acabar
// pintando un texto. Y sobre todo: cualquier ruta que se añadiera mañana
// aparecería también aquí, en el dominio de alguien, sin que nadie lo
// decidiera.
//
// Así que la decisión se toma antes de montar nada, en `main.tsx`. Es la misma
// forma que ya tienen los subdominios, y por el mismo motivo.
//
// ── TODO LLEVA A LA MISMA PÁGINA, SALVO LAS SUBPÁGINAS ─────────────────────
// (Sustituido el 2026-10-18: una dirección que no existe dice que no existe,
// ver `NoEncontradaSitio`. Lo de abajo es la historia.)
// Un dominio propio apunta a UNA cosa. Si alguien escribe
// `lamieldelasierra.com/loquesea`, lo que quiere ver es la miel, no un error.
// La única excepción son las páginas que cuelgan de ella (los elementos de sus
// bases de datos), que viven en `/p/:id` — ver `SubpaginaSitio`.

export default function AplicacionDeDominio({ host }: { host: string }) {
  // Se pregunta UNA vez a qué apunta el dominio, antes de enrutar: la raíz del
  // sitio tiene que saberse para que una subpágina pueda volver a «/» en vez
  // de a `/p/:id` de la misma página.
  // Normalmente la respuesta ya viene dentro del HTML (`precargado.ts`) y no
  // se pregunta nada: la página se pinta en el primer render.
  const [resuelto, setResuelto] = useState<Resuelto | null>(() => {
    const p = resolverPrecargado(host);
    return p ? traducir(p.status, p.body) : null;
  });
  useEffect(() => {
    if (resuelto) return;
    let vivo = true;
    fetch(`/api/dominios/resolver?host=${encodeURIComponent(host)}`)
      .then(async r => {
        const j = await r.json().catch(() => ({}));
        if (vivo) setResuelto(traducir(r.status, j));
      })
      .catch(() => vivo && setResuelto({ estado: 'fallo' }));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host]);

  if (!resuelto) return <Esperando />;
  const raizId = resuelto.estado === 'pagina' ? resuelto.datos?.id : null;
  // Un dominio que todavía no apunta a nada (o a algo despublicado) lo dice
  // igual en cualquier dirección: eso lo explica `PaginaDeDominio`.
  const perdida = raizId ? <NoEncontradaSitio /> : <PaginaDeDominio host={host} resuelto={resuelto} />;

  return (
    <BrowserRouter>
      <MontarGraciasDonacion />
      <Routes>
        {/* /planificador (2026-12-05): its own application, outside the site's frame and its edit bar. On a site that
            has not switched it on (the server says, by host), it is one more address that does not exist. */}
        {raizId && <Route path="planificador/*" element={<PlanificadorDelSitio siNo={<ProveedorSitio sitio={sitioConAnfitrion(raizId)}>{perdida}</ProveedorSitio>} />} />}
        <Route path="*" element={
          <ProveedorSitio sitio={sitioConAnfitrion(raizId)}>
            {/* Editing the site on its own domain (2026-12-02): the same pages, with their texts editable for its team. */}
            <ProveedorEdicionSitio raizId={raizId}>
              <Routes>
                {/* Entrar a editar (2026-12-02). Before `:pagina`, which would take «entrar» for a page's name. */}
                {raizId && <Route path="entrar" element={<Suspense fallback={null}><EntrarSitio /></Suspense>} />}
                {/* LAS SUBPÁGINAS SE QUEDAN EN EL DOMINIO (2026-09-30). Antes todo
                    camino llevaba a la misma página; ahora un elemento de una base
                    de datos se abre en `dominio.com/p/…`, sin salir de aquí. */}
                <Route path="p/:id" element={<SubpaginaSitio propio />} />
                {/* El buscador del sitio (2026-10-18). */}
                <Route path="buscar" element={<BuscadorSitio />} />
                {/* Seguir un pedido (2026-10-18): el correo de compra de Wikiproducts
                    lleva aquí, `dominio/pedido?codigo=…`. */}
                <Route path="pedido" element={<Suspense fallback={null}><MiPedido /></Suspense>} />
                {/* El mapa de indicadores, para el marco del bloque «Mapa» (2026-10-21). Sólo incrustado. */}
                <Route path="mapa" element={new URLSearchParams(window.location.search).get('embed') === '1'
                  ? <Suspense fallback={null}><MapaDominio /></Suspense>
                  : <RutaSitio propio siNo={perdida} />} />
                {/* La portada: sólo `/`. */}
                <Route index element={raizId && PORTADA_APLICACION[raizId]
                  ? <Suspense fallback={null}>{PORTADA_APLICACION[raizId]()}</Suspense>
                  : <PaginaDeDominio host={host} resuelto={resuelto} />} />
                {/* Una página del sitio por su nombre corto (`/powerbanks`, su
                    dirección canónica) o una ficha por su dirección legible
                    (`/powerbanks/anker-737`, SEO R2). Si no es ninguna: «esta
                    página no existe» (2026-10-18), con el buscador y las
                    secciones, no la portada haciéndose pasar por ella. */}
                <Route path=":pagina" element={<RutaSitio propio siNo={perdida} />} />
                <Route path=":categoria/:ficha" element={<RutaSitio propio siNo={perdida} />} />
                <Route path=":categoria/:sub/:ficha" element={<RutaSitio propio siNo={perdida} />} />
                <Route path="*" element={perdida} />
              </Routes>
            </ProveedorEdicionSitio>
          </ProveedorSitio>
        } />
      </Routes>
    </BrowserRouter>
  );
}

/** The planner, if this site has it. One small question to the server first (cached five minutes). */
function PlanificadorDelSitio({ siNo }: { siNo: ReactNode }) {
  const [hay, setHay] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch('/api/planificador/disponible').then(r => r.json()).then(j => vivo && setHay(j?.disponible === true)).catch(() => vivo && setHay(false));
    return () => { vivo = false; };
  }, []);
  if (hay === null) return <Esperando />;
  return hay ? <Suspense fallback={<Esperando />}><AppPlanificador /></Suspense> : <>{siNo}</>;
}

/**
 * Lo que se ve mientras baja la página.
 *
 * Sobrio y sin marca: es el sitio de otra persona y todavía no sabemos ni de
 * qué color es. Una rueda girando con nuestro logo sería lo primero que ve
 * alguien que entra en la tienda de un desconocido.
 */
function Esperando() {
  return (
    <div className="min-h-screen bg-white grid place-items-center">
      <div className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-slate-400 animate-spin" />
    </div>
  );
}

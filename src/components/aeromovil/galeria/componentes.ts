/**
 * The components gallery (2026-11-30, Eugenio: «Haz que el programa se transforme también en un centro de compras de componentes …
 * en formato de Galería, donde vemos los X componentes … cada componente supone una imagen, un título y te dice el proveedor, coste,
 * peso y principales características mecánicas/eléctricas y si está OK! o si está pendiente de revisar … si entras dentro puedes ver
 * qué alternativas a ese componente hay, también en una galería … podremos indicar si se hace fabricación propia o si es una compra
 * externa … ordenar por una propiedad, por ejemplo por peso, o por precio»).
 *
 * Pure: what a card shows, for a part of the vehicle (`partes/subsistemas.ts`) and for each of its options. Nothing here is a new
 * list of parts: a card is a part of the registry with the design's own kg and € (`numerosActuales`) and its starred option; an
 * alternative is an option of `opcionesDe` (with the model's tries, `conEvaluaciones`). What only a person can say — reviewed or
 * not, made or bought, the supplier, the picture — is the owner's, kept in the part's record (`fichas/almacen.ts`, key
 * `parte/<id>`), readable by everybody.
 */
import type { Adjunto } from '../proveedores/datos';
import type { OpcionRodaje, IdSub } from '../partes/tipos';
import type { Subsistema } from '../partes/subsistemas';

export type Estado = 'ok' | 'pendiente';
export type Origen = 'propia' | 'externa' | 'mixta';

/** What the owner sets on a part's record (`FichaValor` carries these fields since 2026-11-30). */
export interface MarcasParte {
  estado?: Estado;
  origen?: Origen;
  proveedor?: string;
  /** the part's picture: the first of `imagenes` */
  imagenes?: Adjunto[];
  /** one picture per option, by option id */
  imagenesOpcion?: Record<string, Adjunto>;
  /** reviewed or not, per option */
  estadoOpcion?: Record<string, Estado>;
}

/** One card of a gallery: a part as the vehicle carries it, or an alternative to it. */
export interface Tarjeta {
  id: string;
  titulo: string;
  /** under the title: the starred option of a part, or what an option is */
  subtitulo: string;
  imagen?: string;
  proveedor: string;
  /** null: still being worked out by the model */
  eur: number | null;
  kg: number | null;
  /** the main mechanical / electrical figures, three at most */
  caracteristicas: [string, string][];
  estado: Estado;
  origen: Origen;
  /** the vehicle carries it (a part card) or it is the starred option (an alternative) */
  estrella: boolean;
  /** price published by a shop (true) or estimated */
  precioPublicado?: boolean;
  enlace?: string;
  /** what an alternative's figures are for: «por rueda», «por esquina», «el conjunto» */
  por?: string;
}

export const NOMBRE_ORIGEN: Record<Origen, string> = { propia: 'Fabricación propia', externa: 'Compra externa', mixta: 'Mixta' };
export const NOMBRE_ESTADO: Record<Estado, string> = { ok: 'OK', pendiente: 'Pendiente de revisar' };

/** The host of a link, without «www.»: «schwalbe.com». */
export function host(url?: string): string | null {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/**
 * The parts whose options carry no bill of materials (the model's own: body, glass, seats…): what each usually is, until the owner
 * marks it. The body, its doors and the frame are made in the workshop; the dome is thermoformed by a supplier; lights, mirrors, seats
 * and the solar cells are bought; the battery is bought cells assembled at home; dashboard and trim, both.
 */
export const ORIGEN_PARTE: Record<string, Origen> = {
  carenado: 'propia', accesos: 'propia', bastidor: 'propia', cristales: 'externa', solar: 'externa', retrovisores: 'externa', luces: 'externa',
  asientos: 'externa', mandos: 'externa', salpicadero: 'mixta', acabado: 'mixta', bateria: 'mixta',
};

/** Made in the workshop, bought, or both: from the option's bill of materials; with no bill, `ORIGEN_PARTE`, else a catalogue part is bought and a model part is made. */
export function origenDeOpcion(o: OpcionRodaje | null | undefined, S: Subsistema): Origen {
  const ps = o?.partes ?? [];
  if (!ps.length) return ORIGEN_PARTE[S.id] ?? (S.origen === 'catalogo' ? 'externa' : 'propia');
  const f = ps.some(p => p.origen === 'fabricar'), c = ps.some(p => p.origen === 'comprar');
  return f && c ? 'mixta' : f ? 'propia' : 'externa';
}

/** Who sells it: the shop the price was read at, else the first source's site, else the workshop. */
export function proveedorDeOpcion(o: OpcionRodaje | null | undefined, origen: Origen): string {
  const h = host(o?.precio.fuente) ?? host(o?.fuentes.find(f => f.leido)?.url) ?? host(o?.fuentes[0]?.url);
  if (origen === 'propia') return h ? `Taller propio (ref. ${h})` : 'Taller propio';
  return h ?? 'Por elegir';
}

/** The main figures: the option's own sheet first (the rack's travel, the motor's power and voltage…), else the design's numbers for the part. */
export function caracteristicas(o: OpcionRodaje | null | undefined, delDiseno: [string, string][] = []): [string, string][] {
  const propias = (o?.datos ?? []).filter(([k]) => !/^(Clase|Medida)$/.test(k));
  return (propias.length ? propias : delDiseno).slice(0, 3);
}

/** An alternative as a card. */
export function tarjetaDeOpcion(o: OpcionRodaje, S: Subsistema, fav: boolean, m: MarcasParte): Tarjeta {
  const origen = origenDeOpcion(o, S);
  return {
    id: o.id, titulo: o.n, subtitulo: o.resumen, imagen: m.imagenesOpcion?.[o.id]?.url,
    proveedor: proveedorDeOpcion(o, origen),
    eur: o.calculando ? null : o.precio.eur, kg: o.calculando || (!o.kg && S.origen === 'catalogo' && o.datoKg !== 'publicado' && o.kg === 0) ? null : o.kg,
    caracteristicas: caracteristicas(o), estado: m.estadoOpcion?.[o.id] ?? 'pendiente', origen, estrella: fav,
    precioPublicado: o.precio.tipo === 'publicado', enlace: o.precio.fuente ?? o.fuentes[0]?.url, por: o.por && o.por !== 'el conjunto' ? o.por : undefined,
  };
}

/** A part of the vehicle as a card: the design's own kg and €, its starred option, the owner's marks. */
export function tarjetaDeParte(S: Subsistema, elegidas: OpcionRodaje[], numeros: { kg: number; eur: number }, m: MarcasParte, delDiseno: [string, string][] = []): Tarjeta {
  const o = elegidas[0] ?? null, origen = m.origen ?? origenDeOpcion(o, S);
  return {
    id: S.id, titulo: S.nombre,
    subtitulo: elegidas.length ? elegidas.map(x => x.n).join(' · ') : S.medida ?? 'la estimación del proyecto',
    imagen: m.imagenes?.[0]?.url ?? (o ? m.imagenesOpcion?.[o.id]?.url : undefined),
    proveedor: m.proveedor?.trim() || proveedorDeOpcion(o, origen),
    eur: numeros.eur, kg: numeros.kg, caracteristicas: caracteristicas(o, delDiseno),
    estado: m.estado ?? 'pendiente', origen, estrella: true,
    precioPublicado: o?.precio.tipo === 'publicado', enlace: o?.precio.fuente,
  };
}

export type Orden = 'vehiculo' | 'peso' | 'precio' | 'nombre' | 'estado' | 'origen' | 'proveedor';
export const ORDENES: { id: Orden; nombre: string }[] = [
  { id: 'vehiculo', nombre: 'Orden del vehículo' }, { id: 'peso', nombre: 'Peso' }, { id: 'precio', nombre: 'Precio' },
  { id: 'nombre', nombre: 'Nombre' }, { id: 'estado', nombre: 'Pendientes primero' }, { id: 'origen', nombre: 'Compra / fabricación' }, { id: 'proveedor', nombre: 'Proveedor' },
];

/** Sorted copy. Numbers ascending (lightest, cheapest first); unknown figures last; the starred first only in «Orden del vehículo». */
export function ordenar<T extends Tarjeta>(lista: T[], orden: Orden, descendente = false): T[] {
  const num = (v: number | null) => (v == null ? Number.POSITIVE_INFINITY : v);
  const cmp: Record<Orden, (a: T, b: T) => number> = {
    vehiculo: (a, b) => Number(b.estrella) - Number(a.estrella),
    peso: (a, b) => num(a.kg) - num(b.kg),
    precio: (a, b) => num(a.eur) - num(b.eur),
    nombre: (a, b) => a.titulo.localeCompare(b.titulo, 'es'),
    estado: (a, b) => Number(a.estado === 'ok') - Number(b.estado === 'ok'),
    origen: (a, b) => a.origen.localeCompare(b.origen),
    proveedor: (a, b) => a.proveedor.localeCompare(b.proveedor, 'es'),
  };
  const r = [...lista].sort((a, b) => cmp[orden](a, b));
  return descendente ? r.reverse() : r;
}

export const clavePart = (sub: IdSub) => `parte/${sub}`;

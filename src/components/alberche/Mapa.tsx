// The map of the Alberche estate: orthophoto, the nine cadastral parcels, the Red Natura 2000 zones of the
// management plan, official layers served live by the Comunidad de Madrid and the Catastro, and the
// team's points of interest. Plain Leaflet (already a dependency) behind a React effect: the map is
// created once and each layer is a ref that the props switch on and off.
//
// Live layers are WMS images from their owners' servers (IDEM Comunidad de Madrid, Catastro) and tiles
// from the IGN: nothing of theirs is copied here, so they are always the current edition. The parcels and
// the zones are vectors from datos.ts, because the side panel needs their numbers.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PARCELAS, ZONAS_RED_NATURA, type Parcela } from './datos';
import type { Punto } from './notas';
import { COLOR_PARCELA, COLOR_PARCELA_ELEGIDA, COLOR_PUNTO, COLOR_ZONA } from './colores';

export type CapaId = 'zonas' | 'suelo' | 'forestal' | 'preservados' | 'habitats' | 'agua' | 'vias' | 'catastro';
export const CAPAS: { id: CapaId; nombre: string; fuente: string; wms?: { url: string; capa: string; opacidad: number } }[] = [
  { id: 'zonas', nombre: 'Zonas del plan de Red Natura 2000', fuente: 'IDEM Comunidad de Madrid' },
  { id: 'suelo', nombre: 'Clases de suelo de las Normas Subsidiarias (1997)', fuente: 'Visor SIT, Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geosrvg/wms', capa: 'vpla:VPLA_V_CLASIFICACION', opacidad: 0.5 } },
  { id: 'forestal', nombre: 'Mapa de terreno forestal', fuente: 'IDEM Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geoserver3/MedioAmbiente/ows', capa: 'IDEM_MA_MTFOREST_MADRID', opacidad: 0.6 } },
  { id: 'preservados', nombre: 'Montes preservados (Ley 16/1995)', fuente: 'IDEM Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geoserver3/MedioAmbiente/ows', capa: 'IDEM_MA_MONTES_PRESERVADOS', opacidad: 0.55 } },
  { id: 'habitats', nombre: 'Hábitats de interés comunitario', fuente: 'IDEM Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geoserver3/MedioAmbiente/ows', capa: 'IDEM_MA_HABITATS', opacidad: 0.55 } },
  { id: 'agua', nombre: 'Ríos y arroyos', fuente: 'IDEM Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geoserver3/MedioAmbiente/ows', capa: 'IDEM_MA_RED_HIDROGRAF', opacidad: 1 } },
  { id: 'vias', nombre: 'Vías pecuarias', fuente: 'IDEM Comunidad de Madrid',
    wms: { url: 'https://idem.comunidad.madrid/geoserver3/MedioAmbiente/ows', capa: 'IDEM_MA_VIAS_PECUARIAS', opacidad: 1 } },
  { id: 'catastro', nombre: 'Parcelas catastrales vecinas', fuente: 'Dirección General del Catastro',
    wms: { url: 'https://ovc.catastro.meh.es/cartografia/INSPIRE/spadgcwms.aspx', capa: 'CP.CadastralParcel', opacidad: 0.9 } },
];

/** The legend image the owner's server draws for a WMS layer. */
export function leyendaWms(id: CapaId): string | null {
  const c = CAPAS.find(x => x.id === id)?.wms;
  if (!c || id === 'catastro' || id === 'suelo') return null; // suelo: the legend lists every class of the region
  return `${c.url}?service=WMS&version=1.1.1&request=GetLegendGraphic&format=image/png&layer=${encodeURIComponent(c.capa)}`;
}

export type Fondo = 'ortofoto' | 'mapa';

const anillosLatLng = (p: Parcela) => p.anillos.map(r => r.map(([lon, lat]) => [lat, lon] as [number, number]));
const etiqueta = (p: Parcela) => `${p.poligono}-${p.parcela}`;

export default function Mapa({
  fondo, capas, elegida, onElegir, puntos, anadiendo, onAnadir, onElegirPunto,
}: {
  fondo: Fondo;
  capas: Set<CapaId>;
  elegida: string | null;
  onElegir: (ref: string | null) => void;
  puntos: Punto[];
  anadiendo: boolean;
  onAnadir: (lat: number, lon: number) => void;
  onElegirPunto: (id: string) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const fondos = useRef<Record<Fondo, L.TileLayer> | null>(null);
  const wms = useRef<Partial<Record<CapaId, L.TileLayer.WMS>>>({});
  const zonas = useRef<L.LayerGroup | null>(null);
  const parcelas = useRef<Record<string, L.Polygon>>({});
  const grupoPuntos = useRef<L.LayerGroup | null>(null);
  // The latest callbacks, read by handlers registered once.
  const cb = useRef({ onElegir, onAnadir, onElegirPunto, anadiendo });
  cb.current = { onElegir, onAnadir, onElegirPunto, anadiendo };

  // Create the map once.
  useEffect(() => {
    if (!caja.current || mapa.current) return;
    const m = L.map(caja.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: true, maxZoom: 20 });
    mapa.current = m;

    fondos.current = {
      ortofoto: L.tileLayer(
        'https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
        { maxZoom: 20, maxNativeZoom: 19, attribution: 'Ortofoto PNOA © Instituto Geográfico Nacional' }),
      mapa: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        { maxZoom: 20, maxNativeZoom: 19, attribution: '© colaboradores de OpenStreetMap' }),
    };

    for (const c of CAPAS) {
      if (!c.wms) continue;
      wms.current[c.id] = L.tileLayer.wms(c.wms.url, {
        layers: c.wms.capa, format: 'image/png', transparent: true, opacity: c.wms.opacidad, maxZoom: 20,
        attribution: c.fuente,
      } as L.WMSOptions);
    }

    zonas.current = L.layerGroup(ZONAS_RED_NATURA.map(z => L.polygon(
      z.poligonos.map(pol => pol.map(r => r.map(([lon, lat]) => [lat, lon] as [number, number]))),
      { color: COLOR_ZONA[z.zona].borde, weight: 1, fillColor: COLOR_ZONA[z.zona].relleno, fillOpacity: 0.38, interactive: false },
    )));

    const todas: L.LatLngExpression[] = [];
    for (const p of PARCELAS) {
      const pol = L.polygon(anillosLatLng(p), { color: COLOR_PARCELA, weight: 2.5, fillOpacity: 0.06, fillColor: COLOR_PARCELA });
      pol.bindTooltip(`Polígono ${p.poligono} · Parcela ${p.parcela}`, { sticky: true });
      pol.on('click', (e: L.LeafletMouseEvent) => {
        if (cb.current.anadiendo) { cb.current.onAnadir(e.latlng.lat, e.latlng.lng); return; }
        L.DomEvent.stopPropagation(e);
        cb.current.onElegir(p.ref);
      });
      pol.addTo(m);
      // A permanent label at a point inside the parcel.
      L.marker(pol.getBounds().getCenter(), {
        interactive: false,
        icon: L.divIcon({ className: 'alb-etiqueta', html: `<span>${etiqueta(p)}</span>`, iconSize: [44, 20], iconAnchor: [22, 10] }),
      }).addTo(m);
      parcelas.current[p.ref] = pol;
      todas.push(...anillosLatLng(p)[0]);
    }
    m.fitBounds(L.latLngBounds(todas), { padding: [24, 24] });

    grupoPuntos.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => {
      if (cb.current.anadiendo) cb.current.onAnadir(e.latlng.lat, e.latlng.lng);
      else cb.current.onElegir(null);
    });
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(m);

    // The map's box can change size with the side panel.
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(caja.current);
    return () => { ro.disconnect(); m.remove(); mapa.current = null; };
  }, []);

  // Base layer.
  useEffect(() => {
    const m = mapa.current, f = fondos.current;
    if (!m || !f) return;
    for (const [k, capa] of Object.entries(f)) {
      if (k === fondo) { if (!m.hasLayer(capa)) capa.addTo(m).bringToBack(); }
      else if (m.hasLayer(capa)) m.removeLayer(capa);
    }
  }, [fondo]);

  // Overlays, in a fixed order so the parcels and points always stay on top.
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    const z = zonas.current;
    if (z) { if (capas.has('zonas')) { if (!m.hasLayer(z)) z.addTo(m); } else if (m.hasLayer(z)) m.removeLayer(z); }
    for (const c of CAPAS) {
      const l = wms.current[c.id];
      if (!l) continue;
      if (capas.has(c.id)) { if (!m.hasLayer(l)) l.addTo(m); } else if (m.hasLayer(l)) m.removeLayer(l);
    }
    for (const pol of Object.values(parcelas.current)) pol.bringToFront();
  }, [capas]);

  // Selected parcel.
  useEffect(() => {
    for (const [ref, pol] of Object.entries(parcelas.current)) {
      const si = ref === elegida;
      pol.setStyle({ color: si ? COLOR_PARCELA_ELEGIDA : COLOR_PARCELA, weight: si ? 4 : 2.5, fillOpacity: si ? 0.18 : 0.06, fillColor: si ? COLOR_PARCELA_ELEGIDA : COLOR_PARCELA });
      if (si) pol.bringToFront();
    }
    const m = mapa.current, pol = elegida ? parcelas.current[elegida] : null;
    if (m && pol && !m.getBounds().contains(pol.getBounds())) m.flyToBounds(pol.getBounds(), { padding: [40, 40], duration: 0.6 });
  }, [elegida]);

  // Points of interest.
  useEffect(() => {
    const g = grupoPuntos.current;
    if (!g) return;
    g.clearLayers();
    for (const p of puntos) {
      const c = COLOR_PUNTO[p.tipo] || COLOR_PUNTO.otro;
      const mk = L.circleMarker([p.lat, p.lon], { radius: 8, color: '#ffffff', weight: 2, fillColor: c, fillOpacity: 1 });
      mk.bindTooltip(p.titulo || 'Punto sin título', { direction: 'top', offset: [0, -6] });
      mk.on('click', (e: L.LeafletMouseEvent) => { L.DomEvent.stopPropagation(e); cb.current.onElegirPunto(p.id); });
      mk.addTo(g);
    }
  }, [puntos]);

  // Crosshair while adding.
  useEffect(() => {
    const el = caja.current;
    if (el) el.style.cursor = anadiendo ? 'crosshair' : '';
  }, [anadiendo]);

  return <div ref={caja} className="alb-mapa h-full w-full" />;
}

import { useEffect, useMemo, useState } from 'react';
import {
  completar, porDefecto, presupuesto, simularDia, temporada, ECONOMIA_INICIAL, TIPOS,
  type Ajustes, type Economia, type Parametros, type ResultadoDia, type TipoDia,
} from './modelo';

// The whole state of the renewable-heating page, kept in this browser (localStorage) and in a shareable
// link (#c=…). Nothing goes to the server: it is a design tool, like the syntropic-forest designer.

export type EstadoCompra = 'pendiente' | 'presupuesto' | 'pedido' | 'recibido' | 'instalado';
export type Compra = { estado: EstadoCompra; proveedor: string; fecha: string; notas: string };
export type Finanzas = { interes: number; anos: number; entrada: number; subvencion: number };

export type Estado = {
  p: Parametros; ajustes: Ajustes; eco: Economia; compras: Record<string, Compra>; fin: Finanzas;
};

export const FIN_INICIAL: Finanzas = { interes: 6, anos: 7, entrada: 0, subvencion: 0 };
const CLAVE = 'calefaccion-renovable:v1';

export function estadoInicial(): Estado {
  return { p: porDefecto(), ajustes: {}, eco: { ...ECONOMIA_INICIAL }, compras: {}, fin: { ...FIN_INICIAL } };
}

function revivir(x: any): Estado {
  const e = estadoInicial();
  if (!x || typeof x !== 'object') return e;
  return {
    p: completar(x.p),
    ajustes: x.ajustes && typeof x.ajustes === 'object' ? x.ajustes : {},
    eco: { ...e.eco, ...(x.eco || {}) },
    compras: x.compras && typeof x.compras === 'object' ? x.compras : {},
    fin: { ...e.fin, ...(x.fin || {}) },
  };
}

function cargar(): Estado {
  if (typeof window === 'undefined') return estadoInicial();
  try {
    const h = window.location.hash.replace(/^#/, '');
    if (h.startsWith('c=')) return revivir(JSON.parse(decodeURIComponent(escape(atob(h.slice(2))))));
  } catch { /* a broken link opens the saved design */ }
  try { const s = window.localStorage.getItem(CLAVE); if (s) return revivir(JSON.parse(s)); } catch { /* storage blocked */ }
  return estadoInicial();
}

export function enlaceCompartir(e: Estado) {
  const datos = btoa(unescape(encodeURIComponent(JSON.stringify(e))));
  return `${window.location.origin}${window.location.pathname}#c=${datos}`;
}

export function useEstado() {
  const [estado, setEstado] = useState<Estado>(cargar);
  useEffect(() => {
    const t = setTimeout(() => { try { window.localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* full or blocked */ } }, 300);
    return () => clearTimeout(t);
  }, [estado]);
  return [estado, setEstado] as const;
}

export type Calculo = ReturnType<typeof calcular>;

/** Everything derived from the state, computed once per change. */
export function calcular(p: Parametros, ajustes: Ajustes) {
  const dias = Object.fromEntries(TIPOS.map(t => [t.id, simularDia(p, t.id)])) as Record<TipoDia, ResultadoDia>;
  const tempo = temporada(p, dias);
  const lineas = presupuesto(p, ajustes);
  const inversion = lineas.filter(l => !l.tengo).reduce((s, l) => s + l.total, 0);
  const aFinanciar = lineas.filter(l => !l.tengo && l.financiar).reduce((s, l) => s + l.total, 0);
  return { dias, tempo, lineas, inversion, aFinanciar };
}

export function useCalculo(e: Estado) {
  return useMemo(() => calcular(e.p, e.ajustes), [e.p, e.ajustes]);
}

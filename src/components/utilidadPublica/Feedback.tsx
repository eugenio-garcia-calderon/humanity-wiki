// The floating «¿Mejoramos algo?» button (2026-12-15). Eugenio: «un botón de feedback… abajo a la derecha flotante para
// que María pueda decir, arréglame esto, gestióname aquello». A scheduled agent reads the pending requests every day,
// builds them, publishes and answers here.
import { useCallback, useEffect, useState } from 'react';
import { MessageCircleHeart, X, Send, Loader2 } from 'lucide-react';
import { Button } from '../ui/core';
import { cn } from '../../utils/cn';
import { llamar } from './api';

type Peticion = { id: number; texto: string; autor: string; estado: 'pendiente' | 'hecho' | 'descartado'; respuesta: string; creado: string; hecho_at: string | null };

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export function BotonFeedback() {
  const [abierto, setAbierto] = useState(false);
  const [lista, setLista] = useState<Peticion[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');
  const cargar = useCallback(() => llamar<Peticion[]>('/feedback').then(setLista).catch(e => setAviso(e.message)), []);
  useEffect(() => { if (abierto) cargar(); }, [abierto, cargar]);
  const pendientes = lista.filter(p => p.estado === 'pendiente').length;

  return (
    <>
      {abierto && (
        <div className="fixed bottom-24 right-3 z-40 flex max-h-[70vh] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border-4 border-fuchsia-300 bg-white shadow-2xl sm:right-6">
          <div className="flex items-start gap-2 border-b border-slate-100 p-4">
            <div className="flex-1">
              <p className="text-base font-black text-slate-900">¿Mejoramos algo?</p>
              <p className="text-xs text-slate-500">Escribe lo que quieras cambiar de esta herramienta. Cada día se revisa, se hace y se publica, y aquí verás la respuesta.</p>
            </div>
            <Button variant="ghost" className="h-8 w-8 p-0" aria-label="Cerrar" onClick={() => setAbierto(false)}><X className="h-5 w-5" /></Button>
          </div>
          <form className="border-b border-slate-100 p-4" onSubmit={async e => {
            e.preventDefault(); if (texto.trim().length < 3) return;
            setEnviando(true); setAviso('');
            try { await llamar('/feedback', { method: 'POST', json: { texto } }); setTexto(''); setAviso('¡Recibido! Mañana como tarde está hecho.'); await cargar(); }
            catch (er: any) { setAviso(er.message); } finally { setEnviando(false); }
          }}>
            <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={3} placeholder="Arréglame esto, gestióname aquello…"
              className="w-full rounded-2xl border-2 border-slate-200 p-3 text-sm focus:border-fuchsia-400 focus:outline-none" />
            <div className="mt-2 flex items-center gap-2">
              <p className="min-w-0 flex-1 text-xs font-semibold text-fuchsia-700">{aviso}</p>
              <Button type="submit" disabled={enviando || texto.trim().length < 3} className="bg-fuchsia-600 normal-case tracking-normal hover:bg-fuchsia-700">
                {enviando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Send className="mr-1 h-4 w-4" />} Enviar
              </Button>
            </div>
          </form>
          <ul className="flex-1 space-y-2 overflow-y-auto p-4">
            {lista.map(p => (
              <li key={p.id} className={cn('rounded-2xl p-3 text-sm', p.estado === 'hecho' ? 'bg-emerald-50' : p.estado === 'descartado' ? 'bg-slate-50' : 'bg-amber-50')}>
                <p className="text-slate-800">{p.texto}</p>
                <p className="mt-1 text-[11px] font-bold">
                  <span className={p.estado === 'hecho' ? 'text-emerald-700' : p.estado === 'descartado' ? 'text-slate-500' : 'text-amber-700'}>
                    {p.estado === 'hecho' ? '✓ Hecho' : p.estado === 'descartado' ? 'No se hará' : '⏳ Pendiente'}
                  </span>
                  <span className="ml-2 font-normal text-slate-500">{fecha(p.creado)}{p.hecho_at ? ` → ${fecha(p.hecho_at)}` : ''}</span>
                </p>
                {p.respuesta && <p className="mt-1 rounded-xl bg-white/70 p-2 text-xs text-slate-600">{p.respuesta}</p>}
              </li>
            ))}
            {!lista.length && <li className="text-center text-xs text-slate-500">Todavía no hay peticiones.</li>}
          </ul>
        </div>
      )}
      <Button aria-label="Pedir una mejora" onClick={() => setAbierto(v => !v)}
        className="fixed bottom-5 right-3 z-40 h-14 rounded-full bg-fuchsia-600 px-5 text-sm normal-case tracking-normal shadow-xl shadow-fuchsia-300/50 hover:bg-fuchsia-700 sm:right-6">
        <MessageCircleHeart className="mr-2 h-5 w-5" /> ¿Mejoramos algo?
        {pendientes > 0 && <span className="ml-2 rounded-full bg-white px-1.5 text-xs font-black text-fuchsia-700">{pendientes}</span>}
      </Button>
    </>
  );
}

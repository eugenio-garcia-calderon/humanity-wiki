import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { BookOpen, HandCoins, Landmark, LayoutDashboard, ListChecks, LogOut, ReceiptText, Scale, Settings } from 'lucide-react';
import { cn } from '../utils/cn';
import { FUERA, llamar, type Acceso, type Estado } from '../components/contabilidad/api';
import { Aviso, Espera } from '../components/contabilidad/piezas';
import Puerta from '../components/contabilidad/Puerta';
import Resumen from '../components/contabilidad/Resumen';
import Facturas from '../components/contabilidad/Facturas';
import Banco from '../components/contabilidad/Banco';
import Prestamos from '../components/contabilidad/Prestamos';
import Impuestos from '../components/contabilidad/Impuestos';
import Libros from '../components/contabilidad/Libros';
import Pasos from '../components/contabilidad/Pasos';
import Ajustes from '../components/contabilidad/Ajustes';
import { anioDe, hoy } from '../utils/contabilidad/fechas';

// ============================================================================
// humanity.wiki/contabilidad — THE ASSOCIATION'S ACCOUNTING (2026-12-15)
// ============================================================================
// Eugenio: «una web que se llame contabilidad y que se pueda acceder con el código… tan sofisticado como Holded, pero
// propio nuestro… indica los pasos que tenemos que ir dando para desprendernos de pagar a una contable». Its own page,
// outside the platform's frame, like /redes. Server: `src/server/contabilidad/`. It fetches its own data (exception to
// «never fetch in a page»): nothing here may sit in the context every other page reads.
const SECCIONES = [
  { a: '', texto: 'Resumen', Icono: LayoutDashboard }, { a: 'facturas', texto: 'Facturas', Icono: ReceiptText }, { a: 'banco', texto: 'Banco', Icono: Landmark }, { a: 'prestamos', texto: 'Préstamos', Icono: HandCoins },
  { a: 'impuestos', texto: 'Impuestos', Icono: Scale }, { a: 'libros', texto: 'Libros', Icono: BookOpen }, { a: 'pasos', texto: 'Pasos pendientes', Icono: ListChecks }, { a: 'ajustes', texto: 'Ajustes', Icono: Settings },
];
export default function Contabilidad() {
  const [acceso, setAcceso] = useState<Acceso | null>(null), [error, setError] = useState('');
  const comprobar = useCallback(() => llamar<Acceso>('/acceso').then(a => { setAcceso(a); setError(''); }).catch(e => setError(e.message)), []);
  useEffect(() => {
    document.title = 'Contabilidad'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m);
    void comprobar(); const f = () => setAcceso(a => a && { ...a, dentro: false }); window.addEventListener(FUERA, f);
    return () => { m.remove(); window.removeEventListener(FUERA, f); };
  }, [comprobar]);
  if (error) return <div className="mx-auto max-w-md p-8"><Aviso tono="rojo">{error}</Aviso></div>;
  if (!acceso) return <Espera />;
  return acceso.dentro ? <Programa salir={() => void llamar('/salir', 'POST', {}).then(comprobar)} /> : <Puerta acceso={acceso} entrado={comprobar} />;
}
function Programa({ salir }: { salir: () => void }) {
  const [estado, setEstado] = useState<Estado | null>(null), [error, setError] = useState(''), ahora = anioDe(hoy()), [anio, setAnio] = useState(ahora);
  const recargar = useCallback(() => llamar<Estado>('/estado').then(setEstado).catch(e => setError(e.message)), []);
  useEffect(() => { void recargar(); }, [recargar]);
  const anios = [...new Set([ahora + 1, ahora, ahora - 1, anioDe(estado?.ajustes.inicio || hoy())])].sort((a, b) => b - a);
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 border-b border-slate-200 bg-white md:flex md:h-dvh md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-3 md:block md:px-5 md:pb-4 md:pt-6"><div className="min-w-0"><p className="font-bold tracking-tight">Contabilidad</p><p className="truncate text-xs text-slate-500">{estado?.ajustes.entidad.nombre || 'Asociación'}</p></div>
          <select aria-label="Año" value={anio} onChange={e => setAnio(Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold md:mt-4 md:w-full">{anios.map(a => <option key={a}>{a}</option>)}</select></div>
        <nav aria-label="Secciones" className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-1 md:flex-col md:overflow-visible">{SECCIONES.map(({ a, texto, Icono }) => <NavLink key={a} to={a ? `/contabilidad/${a}` : '/contabilidad'} end={!a} className={({ isActive }) => cn('inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold', isActive ? 'bg-emerald-50 text-emerald-900' : 'text-slate-600 hover:bg-slate-100')}><Icono className="h-4 w-4" /> {texto}</NavLink>)}
          <button type="button" onClick={salir} className="inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 md:mb-3 md:mt-auto"><LogOut className="h-4 w-4" /> Salir</button></nav>
      </aside>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">{error && <Aviso tono="rojo" className="mb-4">{error}</Aviso>}
        {!estado ? <Espera /> : <Routes><Route index element={<Resumen estado={estado} anio={anio} />} /><Route path="facturas" element={<Facturas estado={estado} anio={anio} recargar={recargar} />} /><Route path="banco" element={<Banco estado={estado} anio={anio} recargar={recargar} />} /><Route path="prestamos" element={<Prestamos />} /><Route path="impuestos" element={<Impuestos anio={anio} />} /><Route path="libros" element={<Libros anio={anio} estado={estado} />} /><Route path="pasos" element={<Pasos estado={estado} recargar={recargar} />} /><Route path="ajustes" element={<Ajustes estado={estado} recargar={recargar} />} /></Routes>}
      </main>
    </div>
  );
}

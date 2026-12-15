// The door: which account is asking, and the code.
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { Aviso, Boton, useAccion } from './piezas';
import { llamar, type Acceso } from './api';

export default function Puerta({ acceso, entrado }: { acceso: Acceso; entrado: () => void }) {
  const [codigo, setCodigo] = useState(''), { ocupado, error, hacer } = useAccion();
  const crear = acceso.admin && !acceso.hayCodigo;
  const marco = (c: ReactNode) => (
    <main className="grid min-h-dvh place-items-center bg-slate-50 p-5">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><LockKeyhole className="h-6 w-6" /></span>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Contabilidad</h1>{c}
      </div>
    </main>
  );
  if (!acceso.sesion) return marco(<><p className="mt-2 text-sm text-slate-600">Entra con tu cuenta de humanity.wiki y después escribe el código.</p><Link to="/login?volver=/contabilidad" className="mt-5 block rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Entrar con mi cuenta</Link></>);
  if (!acceso.autorizado) return marco(<p className="mt-2 text-sm text-slate-600">La cuenta {acceso.email} no tiene acceso. Un administrador puede dárselo en Ajustes; el correo de la cuenta tiene que estar verificado.</p>);
  return marco(
    <form onSubmit={e => { e.preventDefault(); void hacer('entrar', async () => { if (crear) await llamar('/codigo', 'PUT', { codigo }); else await llamar('/entrar', 'POST', { codigo }); entrado(); }); }}>
      <p className="mt-2 text-sm text-slate-600">{crear ? 'Es la primera vez que se abre. Crea el código con el que se entrará.' : 'Escribe el código.'}</p>
      <input value={codigo} onChange={e => setCodigo(e.target.value)} type="password" inputMode="numeric" autoComplete="off" autoFocus aria-label={crear ? 'Código nuevo' : 'Código'} className="mt-5 w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-center text-2xl font-bold tracking-[0.4em] focus:border-emerald-600 focus:outline-none" />
      {error && <Aviso tono="rojo" className="mt-3 text-left">{error}</Aviso>}
      {!acceso.listo && <Aviso className="mt-3 text-left">En el servidor falta la llave de cifrado (CLAVE_MAESTRA): sin ella no se abre.</Aviso>}
      <Boton type="submit" className="mt-4 w-full py-2.5" disabled={codigo.length < 2} cargando={!!ocupado}>{crear ? 'Crear el código y entrar' : 'Entrar'}</Boton>
    </form>,
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { entrar, registrarse, crearPlan } from './api';
import { useSesion } from './AppPlanificador';
import { BarraHerramienta } from './Shell';
import { claseEntrada } from './ui';

// The account, on luzhumanidad.com itself (open accounts, migration 0257). Same accounts as humanity.wiki.
// After signing up, a plan is created and its questionnaire opens — unless the person came from an invitation
// (`volver` points at a shared plan), where the shared plan is what they came for.

const volverSeguro = (v: string | null) => (v && /^\/planificador(\/|$)/.test(v) ? v : null);

export default function Cuenta({ modo }: { modo: 'entrar' | 'registro' }) {
  const navigate = useNavigate();
  const { recargar } = useSesion();
  const volver = volverSeguro(new URLSearchParams(window.location.search).get('volver'));
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const registro = modo === 'registro';

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (registro && clave.length < 8) { setError('La contraseña necesita al menos 8 caracteres.'); return; }
    if (registro && !acepta) { setError('Para crear la cuenta tienes que aceptar las condiciones y la privacidad.'); return; }
    setEnviando(true);
    const r = registro ? await registrarse(nombre, email, clave) : await entrar(email, clave);
    if (!r.ok) { setEnviando(false); setError(r.estado === 409 ? 'Ya hay una cuenta con ese correo. Entra con ella.' : r.error); return; }
    await recargar();
    if (registro && !volver) {
      const p = await crearPlan();
      if (p.ok) { navigate(`/planificador/${p.datos.id}`, { replace: true }); return; }
    }
    navigate(volver || '/planificador', { replace: true });
  };

  const sufijo = volver ? `?volver=${encodeURIComponent(volver)}` : '';
  return (
    <div>
      <BarraHerramienta />
      <main id="contenido" className="mx-auto max-w-md px-4 pb-24 pt-10 sm:pt-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{registro ? 'Crea tu cuenta gratis' : 'Entra en tu cuenta'}</h1>
          <p className="mt-1 text-sm text-slate-600">{registro ? 'Al entrar se crea tu primer plan y te guiamos con unas preguntas.' : 'Con tu correo y tu contraseña de Luz & Humanidad o humanity.wiki.'}</p>
          <form onSubmit={enviar} className="mt-6 grid grid-cols-1 gap-4" noValidate>
            {registro && (
              <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">Tu nombre
                <input className={claseEntrada} value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="name" required />
              </label>
            )}
            <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">Correo
              <input className={claseEntrada} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">Contraseña
              <input className={claseEntrada} type="password" value={clave} onChange={e => setClave(e.target.value)} autoComplete={registro ? 'new-password' : 'current-password'} required minLength={registro ? 8 : undefined} />
              {registro && <span className="text-xs font-normal text-slate-500">Al menos 8 caracteres.</span>}
            </label>
            {registro && (
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300" />
                <span>Acepto las <a href="https://humanity.wiki/avisos-legales" className="font-semibold underline underline-offset-2" target="_blank" rel="noreferrer">condiciones de uso</a> y la <a href="https://humanity.wiki/privacidad" className="font-semibold underline underline-offset-2" target="_blank" rel="noreferrer">política de privacidad</a>.</span>
              </label>
            )}
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">{error}</p>}
            <button type="submit" disabled={enviando} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
              {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{registro ? 'Crear cuenta y empezar' : 'Entrar'}
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-600">
            {registro
              ? <>¿Ya tienes cuenta? <Link to={`/planificador/entrar${sufijo}`} className="font-bold text-slate-900 underline underline-offset-2">Entra</Link></>
              : <>¿Primera vez? <Link to={`/planificador/registro${sufijo}`} className="font-bold text-slate-900 underline underline-offset-2">Crea tu cuenta gratis</Link></>}
          </p>
          {!registro && <p className="mt-2 text-center text-xs text-slate-500">¿Has olvidado la contraseña? Pide una nueva en <a href="https://humanity.wiki/login" className="underline underline-offset-2">humanity.wiki</a> con «He olvidado mi contraseña».</p>}
        </div>
      </main>
    </div>
  );
}

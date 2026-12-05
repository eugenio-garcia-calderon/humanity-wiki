import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { entrar, registrarse, crearPlan, leerInvitacion, type Invitacion } from './api';
import { useSesion } from './AppPlanificador';
import { BarraHerramienta } from './Shell';
import { claseEntrada } from './ui';

// The account, on luzhumanidad.com itself (open accounts, migration 0257). Same accounts as humanity.wiki.
// After signing up, a plan is created and its questionnaire opens — unless the person came from an invitation
// (`volver` points at a shared plan), where the shared plan is what they came for.
//
// FROM AN INVITATION E-MAIL (2026-12-05, Eugenio: «con ese enlace no le hagas repetir el email, que solo ponga su nombre
// y que cree una contraseña y listo»): the link carries `?invitacion=` (signed, see `server/planificador.ts`). The
// address comes from the server and is shown, not asked; the form is the name and a password. The terms are accepted
// by creating the account (a sentence under the button) instead of a box to tick, so it really is two fields.

const volverSeguro = (v: string | null) => (v && /^\/planificador(\/|$)/.test(v) ? v : null);
const ROL: Record<string, string> = { editar: 'podrás editarlo', ver: 'podrás verlo' };
const enlaceLegal = 'font-semibold underline underline-offset-2';
const Legales = () => <>las <a href="https://humanity.wiki/avisos-legales" className={enlaceLegal} target="_blank" rel="noreferrer">condiciones de uso</a> y la <a href="https://humanity.wiki/privacidad" className={enlaceLegal} target="_blank" rel="noreferrer">política de privacidad</a></>;

export default function Cuenta({ modo }: { modo: 'entrar' | 'registro' }) {
  const navigate = useNavigate();
  const { recargar } = useSesion();
  const params = new URLSearchParams(window.location.search);
  const volver = volverSeguro(params.get('volver'));
  const token = params.get('invitacion');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inv, setInv] = useState<Invitacion | null>(null);
  const [invCargando, setInvCargando] = useState(!!token);
  const [invAviso, setInvAviso] = useState<{ texto: string; usada: boolean } | null>(null);
  const registro = modo === 'registro';

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    void leerInvitacion(token).then(r => {
      if (!vivo) return;
      if (r.ok) { setInv(r.datos); setEmail(r.datos.email); } else setInvAviso({ texto: r.error, usada: r.estado === 410 });
      setInvCargando(false);
    });
    return () => { vivo = false; };
  }, [token]);

  // Two fields only when the invitation is valid and that address has no account yet.
  const invitado = registro && !!inv && !inv.yaTieneCuenta;
  const destino = inv ? `/planificador/${inv.plan}` : volver;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (invitado && !nombre.trim()) { setError('Escribe tu nombre.'); return; }
    if (registro && clave.length < 8) { setError('La contraseña necesita al menos 8 caracteres.'); return; }
    if (registro && !invitado && !acepta) { setError('Para crear la cuenta tienes que aceptar las condiciones y la privacidad.'); return; }
    setEnviando(true);
    const r = registro ? await registrarse(nombre, invitado ? inv!.email : email, clave) : await entrar(email, clave);
    if (!r.ok) { setEnviando(false); setError(r.estado === 409 ? 'Ya hay una cuenta con ese correo. Entra con ella.' : r.error); return; }
    await recargar();
    if (registro && !destino) {
      const p = await crearPlan();
      if (p.ok) { navigate(`/planificador/${p.datos.id}`, { replace: true }); return; }
    }
    navigate(destino || '/planificador', { replace: true });
  };

  const sufijo = [token ? `invitacion=${encodeURIComponent(token)}` : '', volver ? `volver=${encodeURIComponent(volver)}` : ''].filter(Boolean).join('&');
  const conSufijo = (ruta: string) => (sufijo ? `${ruta}?${sufijo}` : ruta);
  return (
    <div>
      <BarraHerramienta />
      <main id="contenido" className="mx-auto max-w-md px-4 pb-24 pt-10 sm:pt-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {invCargando ? (
            <p className="flex items-center gap-2 py-6 text-sm text-slate-600" data-invitacion="cargando"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Cargando tu invitación…</p>
          ) : (<>
          {invitado ? (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Únete al plan «{inv!.titulo}»</h1>
              <p className="mt-1 text-sm text-slate-600">{inv!.de} te ha invitado y {ROL[inv!.rol] || 'podrás abrirlo'}. Solo falta tu nombre y una contraseña.</p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{registro ? 'Crea tu cuenta gratis' : 'Entra en tu cuenta'}</h1>
              <p className="mt-1 text-sm text-slate-600">{registro ? (destino ? 'Al crearla, el plan al que te han invitado aparece en tu lista.' : 'Al entrar se crea tu primer plan y te guiamos con unas preguntas.') : 'Con tu correo y tu contraseña de Luz & Humanidad o humanity.wiki.'}</p>
            </>
          )}
          {invAviso && (
            <p role="status" className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900" data-invitacion="nula">
              {invAviso.texto}{' '}
              {invAviso.usada
                ? registro && <Link to={conSufijo('/planificador/entrar')} className="font-bold underline underline-offset-2">Entrar</Link>
                : registro && 'Puedes crear la cuenta con el correo en el que te llegó la invitación, o entrar si ya la tienes.'}
            </p>
          )}
          {registro && inv?.yaTieneCuenta && (
            <p role="status" className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900" data-invitacion="con-cuenta">
              Ya hay una cuenta con <strong>{inv.email}</strong>. <Link to={conSufijo('/planificador/entrar')} className="font-bold underline underline-offset-2">Entra con tu contraseña</Link> y el plan estará en tu lista.
            </p>
          )}
          <form onSubmit={enviar} className="mt-6 grid grid-cols-1 gap-4" noValidate data-invitacion={invitado ? 'valida' : undefined}>
            {invitado && (
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
                Tu cuenta será con <strong className="break-all text-slate-900">{inv!.email}</strong>
                {/* For password managers: the address the new password belongs to. */}
                <input type="email" name="username" autoComplete="username" value={inv!.email} readOnly tabIndex={-1} aria-hidden className="sr-only" />
              </div>
            )}
            {registro && (
              <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">Tu nombre
                <input className={claseEntrada} value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="name" required autoFocus={invitado} />
              </label>
            )}
            {!invitado && (
              <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">Correo
                <input className={claseEntrada} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
              </label>
            )}
            <label className="grid grid-cols-1 gap-1 text-sm font-semibold text-slate-700">{invitado ? 'Elige una contraseña' : 'Contraseña'}
              <input className={claseEntrada} type="password" value={clave} onChange={e => setClave(e.target.value)} autoComplete={registro ? 'new-password' : 'current-password'} required minLength={registro ? 8 : undefined} />
              {registro && <span className="text-xs font-normal text-slate-500">Al menos 8 caracteres.</span>}
            </label>
            {registro && !invitado && (
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300" />
                <span>Acepto <Legales />.</span>
              </label>
            )}
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">{error}</p>}
            <button type="submit" disabled={enviando} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 font-bold text-white hover:bg-slate-700 disabled:opacity-60">
              {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{invitado ? 'Crear cuenta y abrir el plan' : registro ? 'Crear cuenta y empezar' : 'Entrar'}
            </button>
            {invitado && <p className="-mt-1 text-center text-xs text-slate-500">Al crear la cuenta aceptas <Legales />.</p>}
          </form>
          <p className="mt-5 text-center text-sm text-slate-600">
            {registro
              ? <>¿Ya tienes cuenta? <Link to={conSufijo('/planificador/entrar')} className="font-bold text-slate-900 underline underline-offset-2">Entra</Link></>
              : <>¿Primera vez? <Link to={conSufijo('/planificador/registro')} className="font-bold text-slate-900 underline underline-offset-2">Crea tu cuenta gratis</Link></>}
          </p>
          {!registro && <p className="mt-2 text-center text-xs text-slate-500">¿Has olvidado la contraseña? Pide una nueva en <a href="https://humanity.wiki/login" className="underline underline-offset-2">humanity.wiki</a> con «He olvidado mi contraseña».</p>}
          </>)}
        </div>
      </main>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Coins, Landmark, Loader2, Scale, X } from 'lucide-react';
import { limpiarAjustes, type Ajustes } from '../data/redIntercambio';
import { entrar, leerEstado, registrarse, salir, type Estado } from '../components/red/api';
import { ComoFunciona, LoQueEntra } from '../components/red/Animacion';
import { CarteraFlotante } from '../components/red/Cartera';
import { Comprar, type Comun } from '../components/red/Comprar';
import { Proveedores } from '../components/red/Proveedores';
import { ElPunto, Respaldo } from '../components/red/Valor';
import { Vender } from '../components/red/Vender';
import { Accion, Aviso, Campo, Desplegable, Titulo, claseEntrada } from '../components/red/ui';

// ============================================================================
// RED DE INTERCAMBIO (2026-12-15, Eugenio) — luzhumanidad.com/economia/red-de-intercambio (migrations 0273, 0274).
// Second version, the morning after: one page, no tabs and no site menu, «todo muy compacto, con desplegables», «muy a
// lo Revolut, con ese estilo de neobanco fintech». Order: a small header («creado por Luz & Humanidad»), how it works
// (animated), Comprar (participations in euros), Vender (surplus → points, the market), then three collapsibles (the
// point, what backs the network, providers). The wallet and the pilot note float bottom right.
// Data and arithmetic: src/data/redIntercambio.ts · server: src/server/redIntercambio.ts · blocks: src/components/red/.
// ============================================================================

function DialogoCuenta({ alCerrar, alEntrar }: { alCerrar: () => void; alEntrar: () => Promise<void> }) {
  const [registro, setRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const primero = useRef<HTMLInputElement>(null);
  useEffect(() => { primero.current?.focus(); const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [alCerrar, registro]);
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    if (registro && !nombre.trim()) return setError('Escribe tu nombre.');
    if (registro && clave.length < 8) return setError('La contraseña necesita al menos 8 caracteres.');
    setEnviando(true);
    const r = registro ? await registrarse(nombre, email, clave) : await entrar(email, clave);
    setEnviando(false);
    if (!r.ok) return setError(r.error);
    await alEntrar();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 sm:items-center sm:p-4" onMouseDown={e => e.target === e.currentTarget && alCerrar()}>
      <form role="dialog" aria-modal="true" aria-labelledby="red-cuenta-titulo" onSubmit={enviar} className="w-full max-w-sm rounded-t-3xl bg-white p-6 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="red-cuenta-titulo" className="text-2xl font-bold tracking-tight text-slate-950">{registro ? 'Crea tu cuenta' : 'Entra'}</h2>
          <Accion tono="texto" aria-label="Cerrar" onClick={alCerrar} className="text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></Accion>
        </div>
        <p className="mt-1 text-sm text-slate-600">Con tu cuenta de Luz & Humanidad o de humanity.wiki. La primera vez recibes <strong className="text-slate-950">100 puntos de prueba</strong>.</p>
        <div className="mt-5 space-y-3">
          {registro && <Campo etiqueta="Nombre"><input ref={primero} value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="name" className={claseEntrada} /></Campo>}
          <Campo etiqueta="Correo"><input ref={registro ? undefined : primero} type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className={claseEntrada} /></Campo>
          <Campo etiqueta="Contraseña" ayuda={registro ? 'Al menos 8 caracteres.' : undefined}>
            <input type="password" required value={clave} onChange={e => setClave(e.target.value)} autoComplete={registro ? 'new-password' : 'current-password'} className={claseEntrada} /></Campo>
        </div>
        <Aviso texto={error} />
        <Accion type="submit" disabled={enviando} className="mt-5 w-full py-3">
          {enviando && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}{registro ? 'Crear cuenta y recibir 100 puntos' : 'Entrar'}
        </Accion>
        {registro && <p className="mt-2 text-xs text-slate-500">Al crear la cuenta aceptas las <a href="https://humanity.wiki/avisos-legales" target="_blank" rel="noreferrer" className="underline">condiciones de uso</a> y la <a href="https://humanity.wiki/privacidad" target="_blank" rel="noreferrer" className="underline">política de privacidad</a>.</p>}
        <p className="mt-4 text-center text-sm text-slate-600">
          {registro ? '¿Ya tienes cuenta? ' : '¿Aún no tienes cuenta? '}
          <Accion tono="texto" onClick={() => { setRegistro(!registro); setError(null); }}>{registro ? 'Entra' : 'Crea una'}</Accion>
        </p>
      </form>
    </div>
  );
}

export default function RedIntercambio() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cuenta, setCuenta] = useState(false);
  const [cartera, setCartera] = useState(false);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);

  // The values someone is trying in «Qué vale un punto» survive a reload; they follow the saved ones only while
  // nobody has changed them.
  const guardados = useRef<Ajustes | null>(null);
  const recargar = useCallback(async () => {
    const r = await leerEstado();
    if (!r.ok) { setError(r.error); return; }
    setError(null);
    const limpio = { ...r.datos, ajustes: limpiarAjustes(r.datos.ajustes) };
    setEstado(limpio);
    setAjustes(prev => (!prev || JSON.stringify(prev) === JSON.stringify(guardados.current) ? limpio.ajustes : prev));
    guardados.current = limpio.ajustes;
  }, []);
  useEffect(() => { void recargar(); }, [recargar]);

  if (!estado || !ajustes) return (
    <main className="grid min-h-[70vh] place-items-center bg-slate-100 px-4 text-slate-600">
      {error ? <div className="text-center"><p>{error}</p><Accion className="mt-3" onClick={() => void recargar()}>Reintentar</Accion></div> : <Loader2 aria-label="Cargando" className="h-6 w-6 animate-spin" />}
    </main>
  );

  const c: Comun = { estado, recargar, pedirCuenta: () => setCuenta(true), abrirCartera: () => setCartera(true) };
  const aj = { ajustes, setAjustes };

  return (
    <main className="min-h-screen bg-slate-100 pb-40">
      <div className="mx-auto max-w-3xl px-3 sm:px-4">
        <header className="flex items-center gap-3 px-1 pb-2 pt-5">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-500 text-white"><Coins className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="text-lg font-bold tracking-tight text-slate-950">Red de Intercambio</h1>
            <p className="text-[11px] text-slate-500">Creado por <a href="https://luzhumanidad.com" className="font-medium text-slate-700 hover:underline">Luz &amp; Humanidad</a></p>
          </div>
          {!estado.yo && <Accion onClick={() => setCuenta(true)} className="py-2">Entrar</Accion>}
        </header>

        <p className="mt-4 px-1 text-[24px] font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl">Participa en comunidades que producen alimento, vivienda, energía y transporte.</p>
        <p className="mt-2 px-1 text-[15px] leading-relaxed text-slate-600">Compras participaciones en euros, usas lo que producen y lo que te sobra lo cambias por puntos para conseguir otras cosas de la red.</p>
        <ul className="mt-4 flex flex-wrap gap-2 px-1 text-[13px] font-medium text-slate-800">
          {['Luz a 0 € con tu participación solar', 'Desde 100 €', 'Lo que te sobra, en puntos'].map(t => <li key={t} className="rounded-full bg-white px-3 py-1.5">{t}</li>)}
        </ul>
        <Accion onClick={() => document.getElementById('comprar')?.scrollIntoView({ behavior: 'smooth' })} className="ml-1 mt-4 px-5 py-3">Ver participaciones</Accion>

        <Titulo>Cómo funciona</Titulo>
        <ComoFunciona ajustes={estado.ajustes} />
        <p className="mb-2 mt-4 px-1 text-sm font-semibold text-slate-700">Lo que entra hoy en la red</p>
        <LoQueEntra />

        <div id="comprar" className="scroll-mt-4"><Titulo>Comprar</Titulo></div>
        <Comprar c={c} />

        <Titulo>Vender e intercambiar</Titulo>
        <Vender c={c} />

        <Titulo>Más</Titulo>
        <div className="space-y-2">
          <Desplegable titulo="Qué vale un punto" resumen="Sus referencias, en euros y frente a otras monedas" Icono={Coins}><ElPunto c={c} aj={aj} /></Desplegable>
          <Desplegable titulo="Lo que respalda la red" resumen="Lo que hay en los bancos y cuántos puntos se pueden vender" Icono={Scale}><Respaldo c={c} aj={aj} /></Desplegable>
          <Desplegable titulo="Para proveedores: compramos" resumen="Fincas, olivares, encinares, excedentes solares y vehículos usados" Icono={Landmark}><Proveedores c={c} /></Desplegable>
        </div>
      </div>

      <CarteraFlotante c={c} abierta={cartera} setAbierta={setCartera} salir={async () => { setCartera(false); await salir(); await recargar(); }} />
      {cuenta && <DialogoCuenta alCerrar={() => setCuenta(false)} alEntrar={async () => { setCuenta(false); await recargar(); }} />}
    </main>
  );
}

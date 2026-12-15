import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeftRight, Coins, Handshake, Landmark, Loader2, LogOut, Scale, Store, Wallet, X } from 'lucide-react';
import { limpiarAjustes, type Ajustes } from '../data/redIntercambio';
import { cn } from '../utils/cn';
import { entrar, leerEstado, registrarse, salir, type Estado } from '../components/red/api';
import { Cartera, Mercado, Tienda, type Comun } from '../components/red/Comercio';
import { BancoTiempo, Proveedores } from '../components/red/Comunidad';
import { ElPunto, Respaldo } from '../components/red/Valor';
import { Accion, Aviso, Campo, Puntos, claseEntrada } from '../components/red/ui';

// ============================================================================
// RED DE INTERCAMBIO (2026-12-15, Eugenio) — the page of the project, `config.aplicacion` = 'red-intercambio'
// (migration 0273, luzhumanidad.com/economia/red-de-intercambio), under the site's menu and the pilot banner
// (SubpaginaSitio). The data and the arithmetic: src/data/redIntercambio.ts. The server: src/server/redIntercambio.ts.
// The tabs: src/components/red/ (Comercio: shop, market, wallet · Comunidad: time bank, providers · Valor: the point
// and what backs it).
// ============================================================================

type Pestana = 'tienda' | 'mercado' | 'cartera' | 'tiempo' | 'punto' | 'respaldo' | 'proveedores';
const PESTANAS: { id: Pestana; nombre: string; Icono: typeof Store }[] = [
  { id: 'tienda', nombre: 'Tienda', Icono: Store },
  { id: 'mercado', nombre: 'Mercado entre personas', Icono: ArrowLeftRight },
  { id: 'cartera', nombre: 'Mi cartera', Icono: Wallet },
  { id: 'tiempo', nombre: 'Banco de tiempo', Icono: Handshake },
  { id: 'punto', nombre: 'El punto', Icono: Coins },
  { id: 'respaldo', nombre: 'Lo que respalda la red', Icono: Scale },
  { id: 'proveedores', nombre: 'Proveedores', Icono: Landmark },
];
const deHash = (): Pestana => { const h = window.location.hash.slice(1) as Pestana; return PESTANAS.some(p => p.id === h) ? h : 'tienda'; };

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
    <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/50 p-4" onMouseDown={e => e.target === e.currentTarget && alCerrar()}>
      <form role="dialog" aria-modal="true" aria-labelledby="red-cuenta-titulo" onSubmit={enviar} className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="red-cuenta-titulo" className="text-xl font-bold text-stone-900">{registro ? 'Crear cuenta' : 'Entrar'}</h2>
          <Accion tono="texto" aria-label="Cerrar" onClick={alCerrar} className="no-underline"><X className="h-5 w-5 text-stone-500" /></Accion>
        </div>
        <p className="mt-1 text-sm text-stone-600">Con tu cuenta de Luz & Humanidad o de humanity.wiki. La primera vez recibes <strong>100 puntos de prueba</strong>.</p>
        <div className="mt-4 space-y-3">
          {registro && <Campo etiqueta="Nombre"><input ref={primero} value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="name" className={claseEntrada} /></Campo>}
          <Campo etiqueta="Correo"><input ref={registro ? undefined : primero} type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className={claseEntrada} /></Campo>
          <Campo etiqueta="Contraseña" ayuda={registro ? 'Al menos 8 caracteres.' : undefined}>
            <input type="password" required value={clave} onChange={e => setClave(e.target.value)} autoComplete={registro ? 'new-password' : 'current-password'} className={claseEntrada} /></Campo>
        </div>
        <Aviso texto={error} />
        <Accion type="submit" disabled={enviando} className="mt-5 w-full py-2.5">
          {enviando && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}{registro ? 'Crear cuenta y recibir 100 puntos' : 'Entrar'}
        </Accion>
        {registro && <p className="mt-2 text-xs text-stone-500">Al crear la cuenta aceptas las <a href="https://humanity.wiki/avisos-legales" target="_blank" rel="noreferrer" className="underline">condiciones de uso</a> y la <a href="https://humanity.wiki/privacidad" target="_blank" rel="noreferrer" className="underline">política de privacidad</a>.</p>}
        <p className="mt-4 text-center text-sm text-stone-600">
          {registro ? '¿Ya tienes cuenta? ' : '¿Aún no tienes cuenta? '}
          <Accion tono="texto" onClick={() => { setRegistro(!registro); setError(null); }}>{registro ? 'Entrar' : 'Crear una'}</Accion>
        </p>
      </form>
    </div>
  );
}

export default function RedIntercambio() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pestana, setPestana] = useState<Pestana>(deHash);
  const [cuenta, setCuenta] = useState(false);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);

  // The values someone is trying in «El punto» survive a reload of the shop; they follow the saved ones only while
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
  useEffect(() => { const f = () => setPestana(deHash()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const ir = (p: Pestana) => { history.replaceState(null, '', `#${p}`); setPestana(p); };

  if (!estado || !ajustes) return (
    <main className="grid min-h-[60vh] place-items-center bg-stone-100 px-4 text-stone-600">
      {error ? <div className="text-center"><p>{error}</p><Accion className="mt-3" onClick={() => void recargar()}>Reintentar</Accion></div> : <Loader2 aria-label="Cargando" className="h-6 w-6 animate-spin" />}
    </main>
  );

  const c: Comun = { estado, recargar, pedirCuenta: () => setCuenta(true) };
  const aj = { ajustes, setAjustes };
  const yo = estado.yo;

  return (
    <main className="min-h-screen bg-stone-100 pb-16">
      <header className="bg-lime-950 text-lime-50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 pb-6 pt-10 sm:px-6">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Red de Intercambio</h1>
            <p className="mt-3 text-[17px] leading-relaxed text-lime-100">Compra y vende participaciones de las comunidades de Luz & Humanidad: energía, olivos, encinares, flotas de vehículos y noches en ecoaldeas. Con puntos respaldados por cosas reales, que no caducan nunca.</p>
          </div>
          <div className="rounded-2xl bg-lime-900/60 p-4 ring-1 ring-lime-700">
            {yo ? (
              <>
                <p className="text-sm text-lime-200">{yo.nombre ? `${yo.nombre.split(' ')[0]}, tienes` : 'Tienes'}</p>
                <p className="text-amber-300"><Puntos n={yo.puntos} grande /></p>
                <div className="mt-2 flex items-center gap-3 text-sm">
                  <Accion tono="texto" onClick={() => ir('cartera')} className="text-lime-100 decoration-lime-100/40">Mi cartera</Accion>
                  <Accion tono="texto" onClick={async () => { await salir(); await recargar(); }} className="text-lime-200 decoration-lime-200/30"><LogOut aria-hidden className="h-3.5 w-3.5" />Salir</Accion>
                </div>
              </>
            ) : (
              <>
                <p className="max-w-[16rem] text-sm text-lime-100">Entra y recibe <strong className="text-amber-300">100 puntos de prueba</strong> para comprar.</p>
                <Accion onClick={() => setCuenta(true)} className="mt-3 w-full bg-amber-400 text-stone-950 hover:bg-amber-300">Entrar o crear cuenta</Accion>
              </>
            )}
          </div>
        </div>
        <nav aria-label="Secciones de la Red de Intercambio" className="mx-auto max-w-6xl overflow-x-auto px-2 sm:px-4">
          <ul className="flex min-w-max gap-1">
            {PESTANAS.map(p => (
              <li key={p.id}>
                <Accion tono="texto" aria-current={pestana === p.id ? 'page' : undefined} onClick={() => ir(p.id)}
                  className={cn('rounded-none rounded-t-xl px-4 py-3 no-underline', pestana === p.id ? 'bg-stone-100 text-stone-900' : 'text-lime-100 hover:bg-lime-900')}>
                  <p.Icono aria-hidden className="h-4 w-4" />{p.nombre}
                  {p.id === 'mercado' && estado.mercado.length > 0 && <span className="ml-1 rounded-full bg-amber-400 px-1.5 text-xs text-stone-950 tabular-nums">{estado.mercado.length}</span>}
                </Accion>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {pestana === 'tienda' && <Tienda c={c} />}
      {pestana === 'mercado' && <Mercado c={c} />}
      {pestana === 'cartera' && <Cartera c={c} />}
      {pestana === 'tiempo' && <BancoTiempo c={c} />}
      {pestana === 'punto' && <ElPunto c={c} aj={aj} />}
      {pestana === 'respaldo' && <Respaldo c={c} aj={aj} />}
      {pestana === 'proveedores' && <Proveedores c={c} />}

      <p className="mx-auto mt-6 max-w-6xl px-4 text-xs leading-relaxed text-stone-500 sm:px-6">
        Piloto en pruebas: los productos, los precios, los proveedores asignados y los puntos son ilustrativos. Los puntos de prueba no tienen valor en dinero
        ni son los puntos de humanity.wiki.
      </p>
      {cuenta && <DialogoCuenta alCerrar={() => setCuenta(false)} alEntrar={async () => { setCuenta(false); await recargar(); }} />}
    </main>
  );
}

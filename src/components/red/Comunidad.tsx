import { useState } from 'react';
import { Car, Hand, HandHelping, Mountain, Sun, Trees, TreePine } from 'lucide-react';
import { fmt } from '../../data/redIntercambio';
import { cn } from '../../utils/cn';
import { enviarProveedor, publicarTiempo, retirarTiempo, type Anuncio } from './api';
import type { Comun } from './Comercio';
import { Accion, Aviso, Campo, Seccion, claseEntrada } from './ui';

// The time bank and the section for providers.

function ListaTiempo({ titulo, lista, c, Icono }: { titulo: string; lista: Anuncio[]; c: Comun; Icono: typeof Hand }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <h3 className="flex items-center gap-2 font-semibold text-stone-900"><Icono aria-hidden className="h-4 w-4 text-lime-800" />{titulo}</h3>
      {lista.length === 0 ? <p className="mt-2 text-sm text-stone-500">Nada todavía.</p> : (
        <ul className="mt-2 divide-y divide-stone-100">
          {lista.map(a => (
            <li key={a.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-stone-900">{a.texto}</p>
                <p className="text-xs text-stone-500">{a.mia ? 'Tú' : a.autor}</p>
              </div>
              <span className="whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-semibold text-amber-900 tabular-nums">{fmt(a.horas, a.horas % 1 ? 1 : 0)} h</span>
              {(a.mia || c.estado.yo?.admin) && (
                <Accion tono="peligro" aria-label="Retirar este anuncio" onClick={async () => { const r = await retirarTiempo(a.id); if (r.ok) await c.recargar(); }}>Retirar</Accion>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BancoTiempo({ c }: { c: Comun }) {
  const [tipo, setTipo] = useState<'necesito' | 'ofrezco'>('necesito');
  const [texto, setTexto] = useState('');
  const [horas, setHoras] = useState(2);
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const euroHora = c.estado.ajustes.euroHora;
  const enviar = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    const r = await publicarTiempo(tipo, texto, horas);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setMsg({ t: 'Publicado.', bien: true }); setTexto(''); await c.recargar();
  };
  return (
    <Seccion titulo="Banco de tiempo"
      entradilla={<>Pide y ofrece trabajo en <strong>horas estándar</strong>: una hora de cualquier oficio vale lo mismo.{euroHora > 0 ? ` Como referencia, una hora estándar se cuenta a ${fmt(euroHora)} €.` : ''}</>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <ListaTiempo titulo="Necesito" lista={c.estado.tiempo.filter(a => a.tipo === 'necesito')} c={c} Icono={Hand} />
        <ListaTiempo titulo="Ofrezco" lista={c.estado.tiempo.filter(a => a.tipo === 'ofrezco')} c={c} Icono={HandHelping} />
      </div>
      <div className="mt-5 rounded-2xl border border-stone-200 bg-stone-50 p-5">
        <h3 className="font-semibold text-stone-900">Publicar</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr_8rem_auto] sm:items-end">
          <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-stone-300" role="group" aria-label="Tipo">
            {(['necesito', 'ofrezco'] as const).map(t => (
              <Accion key={t} tono="texto" aria-pressed={tipo === t} onClick={() => setTipo(t)}
                className={cn('rounded-full px-3 py-1.5 no-underline', tipo === t ? 'bg-lime-900 text-lime-50' : 'text-stone-700')}>{t === 'necesito' ? 'Necesito' : 'Ofrezco'}</Accion>
            ))}
          </div>
          <Campo etiqueta={tipo === 'necesito' ? 'Qué necesitas' : 'Qué ofreces'}>
            <input value={texto} maxLength={300} onChange={e => setTexto(e.target.value)} className={claseEntrada}
              placeholder={tipo === 'necesito' ? 'Carpintero para arreglar una puerta' : 'Cambio del aceite del coche'} />
          </Campo>
          <Campo etiqueta="Horas estándar">
            <input type="number" min={0.5} max={1000} step={0.5} value={horas} onChange={e => setHoras(Number(e.target.value))} className={claseEntrada} />
          </Campo>
          <Accion onClick={enviar}>{c.estado.yo ? 'Publicar' : 'Entrar para publicar'}</Accion>
        </div>
        <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
      </div>
    </Seccion>
  );
}

// ── Providers ──
const TIPOS: { id: string; nombre: string; Icono: typeof Sun; texto: string }[] = [
  { id: 'finca', nombre: 'Fincas', Icono: Mountain, texto: 'Compramos fincas rústicas para nuevas comunidades y bosques.' },
  { id: 'olivar', nombre: 'Olivares', Icono: TreePine, texto: 'Compramos olivares para el banco de aceite.' },
  { id: 'encinar', nombre: 'Encinares', Icono: Trees, texto: 'Compramos encinares para la harina de bellota.' },
  { id: 'solar', nombre: 'Excedentes solares', Icono: Sun, texto: 'Compramos los excedentes de energía de productores solares.' },
  { id: 'vehiculo', nombre: 'Vehículos usados', Icono: Car, texto: 'Compramos vehículos usados para la flota de la red.' },
];

export function Proveedores({ c }: { c: Comun }) {
  const [tipo, setTipo] = useState('finca');
  const [texto, setTexto] = useState('');
  const [msg, setMsg] = useState<{ t: string; bien: boolean } | null>(null);
  const enviar = async () => {
    if (!c.estado.yo) return c.pedirCuenta();
    const r = await enviarProveedor(tipo, texto);
    if (!r.ok) return setMsg({ t: r.error, bien: false });
    setMsg({ t: 'Recibido. Te escribiremos al correo de tu cuenta.', bien: true }); setTexto('');
  };
  return (
    <Seccion titulo="Para proveedores: compramos"
      entradilla="La red crece con lo que respalda sus puntos. Si tienes alguna de estas cosas y quieres venderla, cuéntanoslo.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {TIPOS.map(t => (
          <li key={t.id} className="rounded-2xl border border-stone-200 bg-white p-4">
            <t.Icono aria-hidden className="h-6 w-6 text-lime-800" />
            <p className="mt-3 font-semibold text-stone-900">{t.nombre}</p>
            <p className="mt-1 text-sm leading-relaxed text-stone-600">{t.texto}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
          <h3 className="font-semibold text-stone-900">Cómo compramos: con una opción de compra</h3>
          <ol className="mt-3 space-y-3 text-[15px] leading-relaxed text-stone-700">
            {[
              ['Firmamos una opción de compra', 'Acordamos el precio y la red reserva el bien con un 1 % de ese precio.'],
              ['Lo ponemos a la venta en participaciones', 'Con la opción firmada, la red puede ofrecer el bien en participaciones a sus miembros.'],
              ['Ejecutamos la opción', 'Cuando las participaciones se han vendido, la red paga el resto y compra el bien.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-900 text-xs font-bold text-amber-50">{i + 1}</span>
                <span><strong className="font-semibold text-stone-900">{t}.</strong> {d}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="font-semibold text-stone-900">Ofrece lo tuyo</h3>
          <div className="mt-3 space-y-3">
            <Campo etiqueta="Qué ofreces">
              <select value={tipo} onChange={e => setTipo(e.target.value)} className={claseEntrada}>
                {TIPOS.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                <option value="otro">Otra cosa</option>
              </select>
            </Campo>
            <Campo etiqueta="Cuéntanos" ayuda="Dónde está, cuánto es (hectáreas, árboles, kWh al año, modelo y kilómetros…) y el precio que pides. Te responderemos al correo de tu cuenta.">
              <textarea rows={4} maxLength={2000} value={texto} onChange={e => setTexto(e.target.value)} className={claseEntrada} />
            </Campo>
            <Accion onClick={enviar}>{c.estado.yo ? 'Enviar' : 'Entrar para enviar'}</Accion>
            <Aviso texto={msg?.t ?? null} bien={msg?.bien} />
          </div>
        </div>
      </div>
    </Seccion>
  );
}

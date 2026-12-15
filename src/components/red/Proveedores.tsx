import { useState } from 'react';
import { Car, Mountain, Sun, Trees, TreePine } from 'lucide-react';
import { enviarProveedor } from './api';
import type { Comun } from './Comprar';
import { Accion, Aviso, Campo, claseEntrada } from './ui';

// «Para proveedores: compramos» (Eugenio, 2026-12-15): farms, olive groves, holm-oak groves, solar surplus and used
// vehicles, bought with a purchase option reserved with 1 %.

// ── Providers ──
const TIPOS: { id: string; nombre: string; Icono: typeof Sun; texto: string }[] = [
  { id: 'finca', nombre: 'Fincas', Icono: Mountain, texto: 'Compramos fincas rústicas para nuevas comunidades y bosques.' },
  { id: 'olivar', nombre: 'Olivares', Icono: TreePine, texto: 'Compramos olivares para el banco de aceite.' },
  { id: 'encinar', nombre: 'Encinares', Icono: Trees, texto: 'Compramos encinares para nuevas comunidades de alimentos.' },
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
    <div>
      <p className="mb-4 max-w-[64ch] text-sm leading-relaxed text-slate-600">La red crece con nuevas comunidades. Si tienes alguna de estas cosas y quieres venderla, cuéntanoslo.</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 grid-cols-2">
        {TIPOS.map(t => (
          <li key={t.id} className="rounded-2xl bg-slate-50 p-4">
            <t.Icono aria-hidden className="h-6 w-6 text-indigo-600" />
            <p className="mt-3 font-semibold text-slate-950">{t.nombre}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.texto}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-5">
          <h3 className="font-semibold text-slate-950">Cómo compramos: con una opción de compra</h3>
          <ol className="mt-3 space-y-3 text-[15px] leading-relaxed text-slate-700">
            {[
              ['Firmamos una opción de compra', 'Acordamos el precio y la red reserva el bien con un 1 % de ese precio.'],
              ['Lo ponemos a la venta en participaciones', 'Con la opción firmada, la red puede ofrecer el bien en participaciones a sus miembros.'],
              ['Ejecutamos la opción', 'Cuando las participaciones se han vendido, la red paga el resto y compra el bien.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-950 text-xs font-bold text-white">{i + 1}</span>
                <span><strong className="font-semibold text-slate-950">{t}.</strong> {d}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl bg-slate-50 p-5">
          <h3 className="font-semibold text-slate-950">Ofrece lo tuyo</h3>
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
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Facebook, Instagram, CheckCircle2, AlertTriangle, Mail, MessageCircle, Linkedin, Twitter, Youtube, Copy } from 'lucide-react';
import { cn } from '../../utils/cn';
import { llamar, ICONO, COLOR, fechaCorta, type Estado } from './api';

// The accounts: connect with Facebook (which brings the Instagram linked to the Page), see what is connected, and —
// while the Meta app is not set up — the exact steps to set it up, with the address to paste.

const PROXIMAMENTE = [
  { Icono: Mail, nombre: 'Correo (boletín y campañas)', nota: 'Con Cloudflare Email Sending, en tandas diarias, solo a quien se haya apuntado.' },
  { Icono: MessageCircle, nombre: 'WhatsApp', nota: 'WhatsApp Business de Meta: responder gratis 24 h; iniciar conversaciones necesita plantillas aprobadas y tiene coste.' },
  { Icono: Linkedin, nombre: 'LinkedIn', nota: 'Página de empresa de Luz & Humanidad.' },
  { Icono: Twitter, nombre: 'X (Twitter)', nota: 'Sus condiciones y precios para publicar cambian a menudo: se revisarán antes de conectarla.' },
  { Icono: Youtube, nombre: 'YouTube', nota: 'Subir vídeos y leer sus números.' },
];

export function Cuentas({ estado, recargar }: { estado: Estado; recargar: () => void }) {
  const [aviso, setAviso] = useState('');
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    const oir = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.redes) { setAviso(e.data.redes === 'ok' ? 'Conectado.' : 'No se ha conectado.'); recargar(); } };
    window.addEventListener('message', oir);
    return () => window.removeEventListener('message', oir);
  }, [recargar]);
  const conectar = () => {
    // A small window, so this screen stays where it was; if the browser blocks it, the whole page goes and comes back.
    const w = window.open('/api/redes/meta/conectar', 'conectar-meta', 'width=620,height=760');
    if (!w) window.location.href = '/api/redes/meta/conectar';
  };
  const desconectar = async (id: string) => {
    try { await llamar(`/cuentas/${id}`, { metodo: 'DELETE' }); setAviso('Desconectada. Para retirar también el permiso en Facebook: Configuración › Integraciones empresariales.'); recargar(); }
    catch (e: any) { setAviso(e.message); }
  };
  const conectadas = estado.cuentas.filter(c => c.con_llave);
  const m = estado.meta;
  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><Facebook className="h-5 w-5 text-blue-600" /><Instagram className="h-5 w-5 text-pink-600" /> Facebook e Instagram</h2>
            <p className="mt-1 text-sm text-slate-600">Entras tú en la pantalla de Facebook (nunca aquí) y eliges la página de Luz & Humanidad. Su Instagram profesional viene con ella.</p>
          </div>
          <button type="button" onClick={conectar} disabled={!m.configurada}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-black text-white hover:bg-blue-700 disabled:opacity-40">
            <Facebook className="h-4 w-4" /> {conectadas.length ? 'Volver a conectar' : 'Conectar con Facebook'}
          </button>
        </div>
        {aviso && <p className="mt-3 text-sm font-semibold text-slate-700">{aviso}</p>}

        {conectadas.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-100">
            {estado.cuentas.map(c => {
              const Icono = ICONO[c.red];
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 p-3">
                  {c.foto ? <img src={c.foto} alt="" className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" /> : <span className={cn('grid h-9 w-9 place-items-center rounded-full text-white', COLOR[c.red].fondo)}><Icono className="h-4 w-4" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-black text-slate-900"><Icono className={cn('h-4 w-4', COLOR[c.red].texto)} /> {c.usuario ? `@${c.usuario}` : c.nombre}</span>
                    <span className="block text-xs text-slate-500">{c.con_llave ? `Conectada el ${fechaCorta(c.conectada_at)}` : 'Desconectada'}</span>
                  </span>
                  {c.con_llave && !c.rota_desde && <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Lista para publicar</span>}
                  {c.rota_desde && c.con_llave && <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700"><AlertTriangle className="h-4 w-4" /> {c.rota_porque || 'El permiso se ha roto: vuelve a conectar'}</span>}
                  {c.con_llave && <button type="button" onClick={() => desconectar(c.id)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500 ring-1 ring-slate-200 hover:text-slate-800 hover:ring-slate-400">Desconectar</button>}
                </li>
              );
            })}
          </ul>
        )}

        {!m.configurada && (
          <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
            <p className="font-black">Antes de conectar: la app de Meta de Luz & Humanidad (unos 10 minutos, una sola vez)</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              <li>Entra en <a className="font-bold underline" href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer">developers.facebook.com/apps</a> con tu usuario de Facebook (el que administra la página) y pulsa <b>Crear app</b>.</li>
              <li>Nombre: «Luz & Humanidad Redes». Casos de uso: <b>Administrar todo en tu página</b> y <b>Administrar mensajes y contenido en Instagram</b> (con inicio de sesión de Facebook). Si te pide un portfolio empresarial, el de la asociación.</li>
              <li>En el inicio de sesión con Facebook › Configuración, en <b>URI de redireccionamiento de OAuth válidos</b>, pega:
                <span className="mt-1 flex items-center gap-2"><code className="break-all rounded bg-white px-2 py-1 text-xs ring-1 ring-amber-200">{m.vuelta}</code>
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(m.vuelta).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1500); }); }} className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-bold ring-1 ring-amber-200"><Copy className="h-3.5 w-3.5" /> {copiado ? 'Copiado' : 'Copiar'}</button></span>
              </li>
              <li>Déjala en <b>modo desarrollo</b>: como tú eres administrador de la app y de la página, basta para publicar en vuestras cuentas sin pasar la revisión de Meta.</li>
              <li>En Configuración › Básica copia el <b>Identificador de la app</b> y la <b>Clave secreta</b>. Guárdalos en GitHub como secretos del repositorio (Settings › Secrets and variables › Actions › New repository secret) con estos nombres: <code className="rounded bg-white px-1">META_APP_ID</code> y <code className="rounded bg-white px-1">META_APP_SECRET</code>. No los pegues en ningún chat.</li>
              <li>Avísame y publico un cambio: con eso llegan al servidor y este botón se enciende.</li>
            </ol>
            <p className="mt-2 text-xs">Falta en el servidor: {m.faltan.join(', ')}. Tu Instagram tiene que ser una cuenta <b>profesional</b> (empresa o creador) vinculada a la página de Facebook.</p>
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <h2 className="text-lg font-black text-slate-900">Lo siguiente</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {PROXIMAMENTE.map(({ Icono, nombre, nota }) => (
            <li key={nombre} className="flex gap-3 rounded-2xl bg-slate-50 p-3">
              <Icono className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
              <span><span className="block text-sm font-black text-slate-800">{nombre}</span><span className="text-xs text-slate-600">{nota}</span></span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

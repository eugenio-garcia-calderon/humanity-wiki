// The frame shared by both pyramid pages: the dark night page, the header with
// title and line, the colour switch and, for whoever can edit, «Editar».
import type { ReactNode } from 'react';
import { Palette, Pencil } from 'lucide-react';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/josefin-sans/400.css';
import '@fontsource/josefin-sans/600.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/josefin-sans/400-italic.css';
import { BotonOscuro } from '../conciencia/botones';
import { cn } from '../../utils/cn';

export const SERIF = { fontFamily: '"Cinzel", Georgia, serif' };

export function MarcoPiramide({ titulo, subtitulo, intro, color, cambiarColor, puedeEditar, editando, editar, aviso, pie, children }: {
  titulo: string; subtitulo: string; intro: string; color: boolean; cambiarColor(): void;
  puedeEditar: boolean; editando: boolean; editar(): void; aviso?: string; pie?: ReactNode; children: ReactNode;
}) {
  return (
    <div className={cn('min-h-screen bg-slate-950 text-slate-100', editando && 'pb-[70vh] lg:pb-0 lg:pr-[430px]')}
      style={{ fontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif' }}>
      <header className="border-b border-white/10 bg-slate-950/90">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <div className="shrink-0">
            <h1 className="text-xl font-semibold leading-tight text-white sm:text-2xl" style={SERIF}>{titulo}</h1>
            <p className="text-xs text-slate-400">{subtitulo}</p>
          </div>
          {intro ? <p className="min-w-[16rem] flex-1 text-sm leading-snug text-slate-300">{intro}</p> : <span className="flex-1" />}
          <div className="flex items-center gap-2">
            <BotonOscuro onClick={cambiarColor} aria-pressed={color} className="text-xs ring-1 ring-white/15">
              <Palette className="h-4 w-4" /> Color: {color ? 'encendido' : 'apagado'}
            </BotonOscuro>
            {puedeEditar && !editando && (
              <BotonOscuro onClick={editar} className="bg-amber-200/15 text-xs text-amber-100 ring-1 ring-amber-200/40">
                <Pencil className="h-4 w-4" /> Editar
              </BotonOscuro>
            )}
          </div>
        </div>
        {aviso && <p className="bg-teal-400/10 px-4 py-1.5 text-center text-xs text-teal-100">{aviso}</p>}
      </header>
      {children}
      {pie && <footer className="border-t border-white/10 px-4 py-8 text-center text-xs leading-relaxed text-slate-400">{pie}</footer>}
    </div>
  );
}

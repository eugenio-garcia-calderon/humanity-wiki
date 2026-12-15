// One draft to sign, shown as a page, printable, and downloadable as a Word document.
import { Printer, FileDown, X } from 'lucide-react';
import { Button } from '../ui/core';
import type { Borrador } from './api';

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const enLinea = (s: string) => escapar(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/** The tiny Markdown of `utilidadPublicaBorradores.ts` to HTML. Everything is escaped first: the text is ours,
 *  but whoever edits it next should not have to remember that it ends up in innerHTML. */
export function aHtml(md: string): string {
  const fuera: string[] = [];
  let lista: string[] = [];
  const cerrarLista = () => { if (lista.length) { fuera.push(`<ul>${lista.map(l => `<li>${l}</li>`).join('')}</ul>`); lista = []; } };
  for (const bloque of md.split(/\n{2,}/)) {
    const lineas = bloque.split('\n');
    if (lineas.every(l => /^\s*[-] /.test(l))) { lineas.forEach(l => lista.push(enLinea(l.replace(/^\s*- /, '')))); continue; }
    if (/^\d+\. /.test(lineas[0])) { cerrarLista(); fuera.push(`<ol>${lineas.map(l => `<li>${enLinea(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`); continue; }
    cerrarLista();
    if (bloque.startsWith('# ')) fuera.push(`<h1>${enLinea(bloque.slice(2))}</h1>`);
    else if (bloque.startsWith('## ')) fuera.push(`<h2>${enLinea(bloque.slice(3))}</h2>`);
    else fuera.push(`<p>${lineas.map(enLinea).join('<br>')}</p>`);
  }
  cerrarLista();
  return fuera.join('\n');
}

const ESTILO_PAPEL = `body{font-family:Georgia,'Times New Roman',serif;font-size:12pt;line-height:1.5;color:black;max-width:17cm;margin:2cm auto;padding:0 1cm}
h1{font-size:16pt;text-align:center;margin:0 0 18pt}h2{font-size:12.5pt;margin:16pt 0 6pt}p{margin:0 0 9pt;text-align:justify}li{margin:0 0 4pt}
@page{size:A4;margin:2cm}`;

function documentoCompleto(b: Borrador) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escapar(b.titulo)}</title><style>${ESTILO_PAPEL}</style></head><body>${aHtml(b.texto)}</body></html>`;
}

export function imprimir(b: Borrador) {
  const v = window.open('', '_blank');
  if (!v) return;
  v.document.write(documentoCompleto(b));
  v.document.close();
  v.focus();
  setTimeout(() => v.print(), 300);
}

/** Word opens an HTML file saved as .doc and keeps headings, bold and lists. No library, nothing to install. */
export function descargarWord(b: Borrador) {
  const blob = new Blob(['﻿', documentoCompleto(b)], { type: 'application/msword' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${b.titulo.replace(/[^\p{L}\p{N} ]+/gu, '').trim().replace(/\s+/g, '-')}.doc`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function VisorBorrador({ b, onCerrar }: { b: Borrador; onCerrar: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 sm:p-8" onClick={onCerrar}>
      <div className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 flex flex-wrap items-center gap-2 rounded-t-3xl border-b border-slate-100 bg-white/95 p-3 backdrop-blur">
          <p className="mr-auto text-sm font-black text-slate-900">✍️ Borrador para firmar · <span className="font-semibold text-slate-500">firma: {b.firma}</span></p>
          <Button variant="outline" className="normal-case tracking-normal" onClick={() => imprimir(b)}><Printer className="mr-1 h-4 w-4" /> Imprimir</Button>
          <Button variant="outline" className="normal-case tracking-normal" onClick={() => descargarWord(b)}><FileDown className="mr-1 h-4 w-4" /> Word</Button>
          <Button variant="ghost" className="h-9 w-9 p-0" aria-label="Cerrar" onClick={onCerrar}><X className="h-5 w-5" /></Button>
        </div>
        <p className="mx-4 mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 sm:mx-8">
          Lo que va entre corchetes <b>[ ]</b> se completa o se comprueba antes de firmar: DNI, fechas, horas y cifras. Descárgalo en Word para rellenarlo, imprímelo, fírmalo y sube aquí el papel firmado.
        </p>
        <article className="prose-borrador px-5 pb-10 pt-4 font-serif text-[15px] leading-relaxed text-slate-900 sm:px-12
          [&_h1]:mb-5 [&_h1]:text-center [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-bold
          [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1"
          dangerouslySetInnerHTML={{ __html: aHtml(b.texto) }} />
      </div>
    </div>
  );
}

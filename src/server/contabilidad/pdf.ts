// The two papers the programme makes: an issued invoice (RD 1619/2012, art. 6) and the receipt of a loan payment with
// its withholding. Same quiet design for both.
import { euros, numero } from '../../utils/contabilidad/dinero.js';
import { corta } from '../../utils/contabilidad/fechas.js';
import type { Ajustes } from './nucleo.js';
import { urlQr } from './verifactu.js';

const TINTA = '#0f172a', GRIS = '#64748b', RAYA = '#cbd5e1', VERDE = '#047857';
const M = 56;
/** The PDF's built-in fonts only know the Western European letters: anything else would print as a wrong sign. */
const imprimible = (t: string) => t.normalize('NFC').replace(/[\u2212\u2010\u2011]/g, '-').replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, '?');
async function lienzo(titulo: string, autor: string) {
  const PDF = (await import('pdfkit')).default;
  const doc = new PDF({ size: 'A4', margins: { top: M, bottom: M, left: M, right: M }, info: { Title: titulo, Author: autor } });
  const trozos: Buffer[] = []; doc.on('data', (c: Buffer) => trozos.push(c));
  const fin = new Promise<Buffer>(ok => doc.on('end', () => ok(Buffer.concat(trozos))));
  const ancho = doc.page.width - 2 * M;
  const t = (s: string, x: number, y: number, o: any = {}) => doc.font(o.negrita ? 'Helvetica-Bold' : 'Helvetica').fontSize(o.tam || 9.5).fillColor(o.color || TINTA).text(imprimible(s), x, y, { width: o.ancho ?? ancho, align: o.alinear || 'left', lineGap: 2 });
  const raya = (y: number, color = RAYA) => doc.moveTo(M, y).lineTo(M + ancho, y).lineWidth(0.7).strokeColor(color).stroke();
  return { doc, fin, ancho, t, raya };
}
const LEYENDA: Record<string, string> = {
  exenta: 'Operación exenta de IVA (art. 20 de la Ley 37/1992).', no_sujeta: 'Operación no sujeta a IVA.',
  intracomunitaria: 'Operación exenta por entrega o servicio intracomunitario (art. 25 de la Ley 37/1992). Inversión del sujeto pasivo: el IVA lo declara el destinatario.',
  extranjero: 'Operación no sujeta a IVA en España por reglas de localización (arts. 69 y 70 de la Ley 37/1992).',
};
export async function pdfFactura(a: Ajustes, f: any, rectificada?: { numero: string; fecha: string } | null): Promise<Buffer> {
  const { doc, fin, ancho, t, raya } = await lienzo(`Factura ${f.numero}`, a.entidad.nombre);
  const e = a.entidad, medio = M + ancho / 2 + 10;
  t(e.nombre, M, M, { negrita: true, tam: 15, ancho: ancho * 0.58 });
  t([`NIF ${e.nif}`, e.direccion, e.email].filter(Boolean).join('\n'), M, doc.y + 2, { color: GRIS, tam: 9, ancho: ancho * 0.55 });
  const izquierda = doc.y;
  t(rectificada ? 'FACTURA RECTIFICATIVA' : 'FACTURA', medio, M, { negrita: true, tam: 11, color: VERDE, alinear: 'right', ancho: ancho / 2 - 10 });
  t(f.numero, medio, M + 16, { negrita: true, tam: 17, alinear: 'right', ancho: ancho / 2 - 10 });
  t(`Fecha: ${corta(f.fecha)}${f.vencimiento ? `\nVencimiento: ${corta(f.vencimiento)}` : ''}`, medio, M + 40, { color: GRIS, alinear: 'right', ancho: ancho / 2 - 10 });
  let y = Math.max(izquierda, doc.y) + 22;
  raya(y); y += 14;
  t('CLIENTE', M, y, { tam: 7.5, negrita: true, color: GRIS });
  t(f.contraparte.nombre || '', M, y + 12, { negrita: true, tam: 11 });
  t([f.contraparte.nif && `NIF ${f.contraparte.nif}`, f.contraparte.direccion].filter(Boolean).join('\n'), M, doc.y + 1, { color: GRIS });
  y = doc.y + 18;
  if (rectificada) { t(`Rectifica la factura ${rectificada.numero} de ${corta(rectificada.fecha)}.${f.notas ? ` Motivo: ${f.notas}` : ''}`, M, y); y = doc.y + 12; }
  const C = { cant: M + ancho * 0.56, precio: M + ancho * 0.64, iva: M + ancho * 0.78, imp: M + ancho * 0.84 };
  const cabecera = () => {
    t('Concepto', M, y, { tam: 8, negrita: true, color: GRIS }); t('Cant.', C.cant, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right', ancho: ancho * 0.07 });
    t('Precio', C.precio, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right', ancho: ancho * 0.12 }); t('IVA', C.iva, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right', ancho: ancho * 0.06 });
    t('Importe', C.imp, y, { tam: 8, negrita: true, color: GRIS, alinear: 'right', ancho: ancho * 0.16 }); y += 13; raya(y); y += 8;
  };
  cabecera();
  for (const l of f.lineas) {
    const alto = doc.font('Helvetica').fontSize(9.5).heightOfString(l.concepto, { width: ancho * 0.53, lineGap: 2 });
    if (y + alto > doc.page.height - M - 40) { doc.addPage(); y = M; cabecera(); }
    t(l.concepto, M, y, { ancho: ancho * 0.53 }); t(String(l.cantidad).replace('.', ','), C.cant, y, { alinear: 'right', ancho: ancho * 0.07 });
    t(numero(l.precio), C.precio, y, { alinear: 'right', ancho: ancho * 0.12 }); t(f.regimen === 'interior' ? `${l.iva} %` : '—', C.iva, y, { alinear: 'right', ancho: ancho * 0.06 });
    t(numero(Math.round(l.cantidad * l.precio)), C.imp, y, { alinear: 'right', ancho: ancho * 0.16 }); y += alto + 8;
  }
  raya(y); y += 12;
  if (y > doc.page.height - M - 200) { doc.addPage(); y = M; }
  const inicio = y, tx = M + ancho * 0.52, ta = ancho * 0.48;
  const total = (k: string, v: string, o: any = {}) => { t(k, tx, y, { ...o, ancho: ta * 0.6 }); t(v, tx + ta * 0.5, y, { ...o, alinear: 'right', ancho: ta * 0.5 }); y += o.tam ? 20 : 15; };
  total('Base imponible', euros(f.base));
  if (f.regimen === 'interior') for (const d of f.desglose) total(`IVA ${d.tipo} % sobre ${numero(d.base)}`, euros(d.cuota));
  if (f.retencion) total(`Retención IRPF ${String(f.retencion_pct).replace('.', ',')} %`, `-${euros(f.retencion)}`);
  y += 3; total('TOTAL', euros(f.total), { negrita: true, tam: 14, color: VERDE });
  const finTotales = y;
  // The QR goes only on an invoice that has been, or is about to be, sent to the AEAT (see `verifactu.ts`).
  y = inicio;
  if (f.vf?.modo === 'real') {
    const QR = (await import('qrcode')).default;
    doc.image(await QR.toBuffer(urlQr(true, { nif: e.nif, numero: f.numero, fecha: f.fecha, importe: f.base + f.iva }), { errorCorrectionLevel: 'M', margin: 1, width: 400 }), M, y, { width: 96 });
    t('QR tributario:\nFactura verificable en la sede electrónica de la AEAT\nVERI*FACTU', M + 104, y + 6, { tam: 8, color: GRIS, ancho: ancho * 0.28 });
    y += 106;
  }
  y = Math.max(y, finTotales) + 14;
  if (LEYENDA[f.regimen]) { t(LEYENDA[f.regimen], M, y, { color: GRIS, tam: 8.5 }); y = doc.y + 8; }
  if (e.iban) { t('Forma de pago: transferencia', M, y, { negrita: true, tam: 9 }); t(`IBAN ${e.iban.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()}`, M, doc.y + 1); y = doc.y + 8; }
  if (a.pie_factura) t(a.pie_factura, M, y, { color: GRIS, tam: 8.5 });
  doc.end(); return fin;
}
export async function pdfRecibo(a: Ajustes, p: any, pago: any, pendiente: number): Promise<Buffer> {
  const { doc, fin, ancho, t, raya } = await lienzo(`Recibo de liquidación de préstamo · ${p.nombre}`, a.entidad.nombre), e = a.entidad;
  t('Recibo de liquidación de préstamo', M, M, { negrita: true, tam: 16 });
  t(`${p.residente ? 'Retención a cuenta del IRPF' : 'Retención a cuenta del IRNR (no residente)'} · ${corta(pago.fecha)}`, M, doc.y + 2, { color: GRIS });
  let y = doc.y + 14; raya(y); y += 14;
  const parte = (titulo: string, l: string[], x: number) => { t(titulo, x, y, { tam: 7.5, negrita: true, color: GRIS, ancho: ancho / 2 - 12 }); t(l.filter(Boolean).join('\n'), x, y + 12, { ancho: ancho / 2 - 12 }); return doc.y; };
  const recibido = p.sentido === 'recibido', otro = [p.nombre, p.privado?.nif && `NIF ${p.privado.nif}`, p.privado?.direccion, p.privado?.iban && `IBAN ${p.privado.iban}`];
  const nos = [e.nombre, `NIF ${e.nif}`, e.direccion, e.representante && `Representante: ${e.representante}`];
  const y1 = parte('QUIEN PAGA', recibido ? nos : otro, M), y2 = parte('QUIEN COBRA', recibido ? otro : nos, M + ancho / 2 + 12);
  y = Math.max(y1, y2) + 20; raya(y); y += 14;
  const linea = (k: string, v: string, o: any = {}) => { t(k, M, y, o); t(v, M, y, { ...o, alinear: 'right' }); y += o.tam ? 24 : 18; };
  linea(`Préstamo${p.proyecto ? ` «${p.proyecto}»` : ''} del ${corta(p.inicio)}`, euros(p.principal));
  linea('Capital que se devuelve con este pago', euros(pago.capital));
  if (pago.donado) linea('Capital que la persona prestamista dona a la entidad', euros(pago.donado));
  linea(`Intereses brutos (${String(p.interes).replace('.', ',')} % anual)`, euros(pago.interes)); linea('Retención practicada', `-${euros(pago.retencion)}`);
  linea('Intereses netos', euros(pago.interes - pago.retencion)); y += 4; raya(y); y += 12;
  linea('Importe transferido', euros(pago.capital + pago.interes - pago.retencion), { negrita: true, tam: 14, color: VERDE });
  linea('Capital pendiente después de este pago', euros(pendiente)); y += 10;
  if (pago.retencion) t(p.residente ? 'La retención se ingresa en la Agencia Tributaria con el modelo 123 y figura en el resumen anual, modelo 193 (rendimientos del capital mobiliario).' : 'La retención se ingresa en la Agencia Tributaria con el modelo 216 y figura en el resumen anual, modelo 296 (no residentes), sin perjuicio del convenio para evitar la doble imposición que corresponda.', M, y, { color: GRIS, tam: 8.5 });
  t(`Y para que conste a efectos fiscales, se emite este recibo.\n\n\n\n${e.representante || ''}${e.representante_nif ? ` · ${e.representante_nif}` : ''}\n${e.nombre}`, M, doc.y + 24);
  doc.end(); return fin;
}

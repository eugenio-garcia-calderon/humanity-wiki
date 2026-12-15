// ============================================================================
// VERI*FACTU (RD 1007/2023, Orden HAC/1177/2024): the record of every issued invoice, chained to the previous one,
// and its sending to the Tax Agency's web service.
// ============================================================================
// This is the only real API the AEAT offers for this programme's day to day. Filing a 303 or a 200 has no public API:
// those go through the AEAT's own page with the certificate (see `memory/03_DECISIONS.md`, 2026-12-15).
//
// THREE MODES (`conta_ajustes.datos.verifactu`):
//   apagado  each invoice gets its record and its hash, chained. Nothing is sent and the PDF carries no QR: a QR that
//            leads the customer to «factura no encontrada» would be worse than none.
//   pruebas  records can be sent by hand to the AEAT's test environment, which has no legal effect.
//   real     every invoice is sent as soon as it is issued. It can only be switched on after the test environment has
//            accepted a record from here (`index.ts`, PUT /ajustes).
//
// NOT SEEN WORKING AGAINST THE AEAT (2026-12-15): that needs the association's certificate. The hash is checked
// against the AEAT's published example in `scripts/probar-contabilidad.ts`.
import crypto from 'node:crypto';
import https from 'node:https';
import { decimal } from '../../utils/contabilidad/dinero.js';
import { guiones } from '../../utils/contabilidad/fechas.js';
import type { Desglose, Regimen } from '../../utils/contabilidad/facturas.js';

export type Registro = { nif: string; numero: string; fecha: string; tipo: string; cuota: number; importe: number; anterior: string; generado: string };
/** SHA-256 over «campo=valor» pairs joined by «&», in the order the AEAT sets, upper-case hex. */
export function huella(r: Registro): string {
  const t = [['IDEmisorFactura', r.nif], ['NumSerieFactura', r.numero], ['FechaExpedicionFactura', guiones(r.fecha)], ['TipoFactura', r.tipo],
    ['CuotaTotal', decimal(r.cuota)], ['ImporteTotal', decimal(r.importe)], ['Huella', r.anterior], ['FechaHoraHusoGenRegistro', r.generado]].map(([k, v]) => `${k}=${String(v).trim()}`).join('&');
  return crypto.createHash('sha256').update(t, 'utf8').digest('hex').toUpperCase();
}
/** 2027-01-04T10:20:30+01:00, in Spanish time. */
export function ahoraConHuso(d = new Date()): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  const local = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
  const min = Math.round((Date.parse(`${local}Z`) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
  return `${local}${min >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(min) / 60)).padStart(2, '0')}:${String(Math.abs(min) % 60).padStart(2, '0')}`;
}
export const urlQr = (real: boolean, f: { nif: string; numero: string; fecha: string; importe: number }) =>
  `${real ? 'https://www2.agenciatributaria.gob.es' : 'https://prewww2.aeat.es'}/wlpl/TIKE-CONT/ValidarQR?${new URLSearchParams({ nif: f.nif, numserie: f.numero, fecha: guiones(f.fecha), importe: decimal(f.importe) })}`;

const x = (t: unknown) => String(t ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]!)).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const NS = 'https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/';
export type FacturaVF = Registro & {
  nombre: string; huella: string; descripcion: string; regimen: Regimen; desglose: Desglose[]; cliente: { nombre: string; nif: string; pais: string } | null;
  rectifica?: { numero: string; fecha: string } | null; previa?: { numero: string; fecha: string; huella: string } | null; instalacion: string;
};
export function sobre(f: FacturaVF): string {
  const t = (n: string, v: unknown) => `<sf:${n}>${x(v)}</sf:${n}>`;
  // Spanish and exempt/outside-VAT lines: S1 = subject, not exempt; E1 = exempt by art. 20; N1/N2 = not subject.
  const detalle = f.desglose.map(d => `<sf:DetalleDesglose>${t('Impuesto', '01')}${t('ClaveRegimen', f.regimen === 'extranjero' ? '02' : '01')}${
    f.regimen === 'exenta' ? t('OperacionExenta', 'E1') : f.regimen === 'intracomunitaria' ? t('OperacionExenta', 'E5')
      : t('CalificacionOperacion', f.regimen === 'no_sujeta' ? 'N1' : f.regimen === 'extranjero' ? 'N2' : 'S1')}${
    f.regimen === 'interior' ? t('TipoImpositivo', d.tipo.toFixed(2)) : ''}${t('BaseImponibleOimporteNoSujeto', decimal(d.base))}${f.regimen === 'interior' ? t('CuotaRepercutida', decimal(d.cuota)) : ''}</sf:DetalleDesglose>`).join('');
  const id = (n: string, fe: string) => `${t('IDEmisorFactura', f.nif)}${t('NumSerieFactura', n)}${t('FechaExpedicionFactura', guiones(fe))}`;
  const cliente = f.cliente ? `<sf:Destinatarios><sf:IDDestinatario>${t('NombreRazon', f.cliente.nombre)}${f.cliente.pais === 'ES' ? t('NIF', f.cliente.nif) : `<sf:IDOtro>${t('CodigoPais', f.cliente.pais)}${t('IDType', f.regimen === 'intracomunitaria' ? '02' : '04')}${t('ID', f.cliente.nif)}</sf:IDOtro>`}</sf:IDDestinatario></sf:Destinatarios>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:sfLR="${NS}SuministroLR.xsd" xmlns:sf="${NS}SuministroInformacion.xsd"><soapenv:Header/><soapenv:Body><sfLR:RegFactuSistemaFacturacion><sfLR:Cabecera><sf:ObligadoEmision>${t('NombreRazon', f.nombre)}${t('NIF', f.nif)}</sf:ObligadoEmision></sfLR:Cabecera><sfLR:RegistroFactura><sf:RegistroAlta>${t('IDVersion', '1.0')}<sf:IDFactura>${id(f.numero, f.fecha)}</sf:IDFactura>${t('NombreRazonEmisor', f.nombre)}${t('TipoFactura', f.tipo)}${
    f.rectifica ? `${t('TipoRectificativa', 'I')}<sf:FacturasRectificadas><sf:IDFacturaRectificada>${id(f.rectifica.numero, f.rectifica.fecha)}</sf:IDFacturaRectificada></sf:FacturasRectificadas>` : ''}${t('DescripcionOperacion', f.descripcion.slice(0, 500) || 'Factura')}${cliente}<sf:Desglose>${detalle}</sf:Desglose>${t('CuotaTotal', decimal(f.cuota))}${t('ImporteTotal', decimal(f.importe))}<sf:Encadenamiento>${
    f.previa ? `<sf:RegistroAnterior>${id(f.previa.numero, f.previa.fecha)}${t('Huella', f.previa.huella)}</sf:RegistroAnterior>` : t('PrimerRegistro', 'S')}</sf:Encadenamiento><sf:SistemaInformatico>${t('NombreRazon', f.nombre)}${t('NIF', f.nif)}${t('NombreSistemaInformatico', 'Contabilidad humanity.wiki')}${t('IdSistemaInformatico', 'HW')}${t('Version', '1.0')}${t('NumeroInstalacion', f.instalacion)}${t('TipoUsoPosibleSoloVerifactu', 'S')}${t('TipoUsoPosibleMultiOT', 'N')}${t('IndicadorMultiplesOT', 'N')}</sf:SistemaInformatico>${t('FechaHoraHusoGenRegistro', f.generado)}${t('TipoHuella', '01')}${t('Huella', f.huella)}</sf:RegistroAlta></sfLR:RegistroFactura></sfLR:RegFactuSistemaFacturacion></soapenv:Body></soapenv:Envelope>`;
}
export type Respuesta = { aceptada: boolean; estado: string; csv: string | null; error: string | null };
export function leerRespuesta(xml: string): Respuesta {
  const de = (n: string) => new RegExp(`<(?:\\w+:)?${n}>([^<]*)</`).exec(xml)?.[1]?.trim() || null;
  const estado = de('EstadoRegistro') || de('EstadoEnvio') || 'SinRespuesta', codigo = de('CodigoErrorRegistro'), texto = de('DescripcionErrorRegistro') || de('faultstring');
  return { aceptada: /^(Correcto|AceptadoConErrores)$/.test(estado), estado, csv: de('CSV'), error: texto ? `${codigo ? `${codigo}: ` : ''}${texto}` : null };
}
/** Mutual TLS with the certificate. The AEAT identifies the sender by it: there is no password or key in the message. */
export function enviar(xml: string, real: boolean, cert: { pfx: Buffer; clave: string }): Promise<Respuesta> {
  const host = real ? 'www1.agenciatributaria.gob.es' : 'prewww1.aeat.es';
  return new Promise((ok, mal) => {
    let r: ReturnType<typeof https.request>;
    try {
      r = https.request({ host, path: '/wlpl/TIKE-CONT/ws/SistemaFacturacion/VerifactuSOAP', method: 'POST', pfx: cert.pfx, passphrase: cert.clave, timeout: 25000,
        headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: '""', 'Content-Length': Buffer.byteLength(xml) } }, res => {
        const t: Buffer[] = [];
        res.on('data', c => t.push(c)); res.on('error', mal);
        res.on('end', () => { const c = Buffer.concat(t).toString('utf8'); /<\?xml|Envelope/.test(c) ? ok(leerRespuesta(c)) : mal(new Error(`Hacienda ha contestado ${res.statusCode} sin un acuse legible (¿certificado no admitido?).`)); });
      });
    } catch (e: any) { return mal(new Error(motivoCert(e))); }
    r.on('timeout', () => r.destroy(new Error('Hacienda no ha contestado a tiempo.')));
    r.on('error', e => mal(new Error(motivoCert(e)))); r.end(xml);
  });
}
const motivoCert = (e: any) => (/mac verify|bad decrypt|password/i.test(e?.message || '') ? 'La contraseña del certificado no es correcta.'
  : /unsupported/i.test(e?.message || '') ? 'El certificado está guardado con un cifrado antiguo que el servidor no admite. Vuelve a exportarlo desde el navegador o el llavero con cifrado AES-256.' : e?.message || 'No se ha podido usar el certificado.');
/** Opens the .p12 to check the password before saving it, and reads whose it is and until when. */
export async function leerCertificado(pfx: Buffer, clave: string): Promise<{ error?: string }> {
  const tls = await import('node:tls');
  try { tls.createSecureContext({ pfx, passphrase: clave }); return {}; } catch (e: any) { return { error: motivoCert(e) }; }
}

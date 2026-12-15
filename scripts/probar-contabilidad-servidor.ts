// humanity.wiki/contabilidad end to end, over HTTP and against a real Postgres (2026-12-15). Needs a SCRATCH database
// with migrations 0076, 0097 and 0281 and a `users(id)` table; it empties the conta_* tables. It never runs against a
// database that is not on localhost.
//   SQL_HOST=localhost PGPORT=5433 SQL_DB_NAME=humanity SQL_ADMIN_USER=humanity SQL_ADMIN_PASSWORD=x \
//   CLAVE_MAESTRA=$(openssl rand -base64 32) UPLOADS_DIR=/tmp/subidas npx tsx scripts/probar-contabilidad-servidor.ts
// The session is a stand-in (a header says who is asking); the door itself is the real one.
import express from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../src/db/index';
import { registrarContabilidad } from '../src/server/contabilidad/index';

if (process.env.SQL_HOST !== 'localhost') { console.error('Solo contra localhost.'); process.exit(1); }
const USUARIOS: Record<string, any> = { admin: { id: 'U1', email: 'a@x.org', roleLevel: 4, emailVerified: true }, socia: { id: 'U2', email: 'socia@x.org', roleLevel: 1, emailVerified: true }, falsa: { id: 'U3', email: 'socia@x.org', roleLevel: 1, emailVerified: false }, otra: { id: 'U4', email: 'o@x.org', roleLevel: 3, emailVerified: true } };
const app = express(); app.use(express.json());
app.use((req: any, _res, next) => { req.user = USUARIOS[String(req.headers['x-quien'])]; next(); });
registrarContabilidad(app, db);
const srv = app.listen(0), base = `http://127.0.0.1:${(srv.address() as any).port}/api/contabilidad`;
const galleta: Record<string, string> = {};
async function ir(quien: string, metodo: string, ruta: string, cuerpo?: any, cab: any = {}) {
  const r = await fetch(base + ruta, { method: metodo, headers: { ...(quien === 'nadie' || quien === 'ladron' ? {} : { 'x-quien': quien }), cookie: galleta[quien] || '', ...(cuerpo instanceof Buffer ? { 'Content-Type': 'application/octet-stream' } : cuerpo ? { 'Content-Type': 'application/x-contabilidad-json' } : {}), ...cab }, body: cuerpo instanceof Buffer ? new Uint8Array(cuerpo) : cuerpo ? JSON.stringify(cuerpo) : undefined });
  const g = r.headers.get('set-cookie'); if (g) galleta[quien] = g.split(';')[0];
  const t = r.headers.get('content-type') || ''; return { s: r.status, j: t.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) } as { s: number; j: any };
}
let mal = 0, n = 0;
const es = (que: string, a: unknown, b: unknown) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.error(`✗ ${que}\n   sale ${JSON.stringify(a)}\n   debe ${JSON.stringify(b)}`); } };
const ok = (que: string, r: { s: number; j: any }) => { n++; if (r.s !== 200) { mal++; console.error(`✗ ${que}: ${r.s} ${JSON.stringify(r.j)}`); } return r.j; };
const cta = (l: any, c: string) => l.cuentas.find((x: any) => x.cuenta === c)?.saldo ?? 0;

await db.execute(sql.raw(`TRUNCATE conta_accesos, conta_registro, conta_contactos, conta_asientos, conta_apuntes, conta_facturas, conta_bancos, conta_movimientos, conta_cobros, conta_prestamos, conta_prestamo_pagos, conta_nominas, conta_presentaciones, conta_pasos CASCADE`));
await db.execute(sql`UPDATE conta_ajustes SET datos = '{}', codigo_hash = NULL, secretos = '{}'`); await db.execute(sql`DELETE FROM frenos`);
for (const u of Object.values(USUARIOS)) await db.execute(sql`INSERT INTO users (id) VALUES (${u.id}) ON CONFLICT DO NOTHING`);

// ── The door ──
for (const r of ['/estado', '/facturas', '/movimientos', '/prestamos', '/impuestos', '/libros', '/facturas/x/archivo', '/drive/clave', '/loquesea']) es(`sin código, ${r}`, (await ir('admin', 'GET', r)).s, 401);
const acceso0 = (await ir('nadie', 'GET', '/acceso')).j; es('la puerta sin cuenta', acceso0, { admin: false, hayCodigo: false, dentro: false, listo: true });
for (const q of ['nadie', 'otra']) { es(`${q} no crea el código`, (await ir(q, 'PUT', '/codigo', { codigo: '99' })).s, q === 'nadie' ? 401 : 403); es(`${q} no entra si no hay código`, (await ir(q, 'POST', '/entrar', { codigo: '99' })).s, 409); }
ok('la administración crea el código', await ir('admin', 'PUT', '/codigo', { codigo: '47' })); ok('y está dentro', await ir('admin', 'GET', '/estado'));
es('código malo', (await ir('nadie', 'POST', '/entrar', { codigo: '46' })).s, 403); es('y no entra', (await ir('nadie', 'GET', '/estado')).s, 401);
for (const q of ['nadie', 'socia', 'otra']) { ok(`${q} entra solo con el código`, await ir(q, 'POST', '/entrar', { codigo: '47' })); ok(`${q} está dentro`, await ir(q, 'GET', '/estado')); }
for (const q of ['nadie', 'socia']) for (const [m, r, c] of [['PUT', '/ajustes', { serie: 'X' }], ['PUT', '/drive', { url: '' }], ['GET', '/drive/clave', undefined], ['DELETE', '/certificado', undefined]] as const) es(`${q} no toca ${r}`, (await ir(q, m, r, c)).s, 403);
es('nadie no cambia el código', (await ir('nadie', 'PUT', '/codigo', { codigo: '55' })).s, 401);
es('un pase inventado no vale', (await fetch(`${base}/estado`, { headers: { cookie: `conta_pase=${Buffer.from(JSON.stringify({ c: Date.now() + 1e9 })).toString('base64url')}.${'a'.repeat(43)}` } })).status, 401);
// Guessing. Fifty addresses at once, then one after another: the shared count stops them all.
await db.execute(sql`DELETE FROM frenos`); const desde = (i: number) => ({ 'cf-connecting-ip': `10.0.0.${i}` });
const rafaga = await Promise.all(Array.from({ length: 50 }, (_, i) => ir('ladron', 'POST', '/entrar', { codigo: `x${i}` }, desde(i)))); es('una ráfaga prueba pocos', rafaga.filter(r => r.s === 403).length <= 9, true);
let probados = 0; for (let i = 60; i < 100; i++) if ((await ir('ladron', 'POST', '/entrar', { codigo: `y${i}` }, desde(i))).s === 403) probados++; es('y de uno en uno tampoco', probados <= 9, true);
es('ni el bueno entra mientras dura el freno', (await ir('ladron', 'POST', '/entrar', { codigo: '47' }, desde(200))).s, 429); ok('la administración no se queda fuera', await ir('admin', 'POST', '/entrar', { codigo: '47' }));
await db.execute(sql`UPDATE frenos SET hasta = now() - interval '1 second' WHERE clave LIKE 'contabilidad-codigo-todos:%'`); ok('pasada la espera, entra', await ir('nadie', 'POST', '/entrar', { codigo: '47' }, desde(201)));
es('acertar no borra la cuenta común', (await db.execute(sql`SELECT fallos FROM frenos WHERE clave LIKE 'contabilidad-codigo-todos:%'`)).rows[0]?.fallos as number >= 9, true);
await db.execute(sql`DELETE FROM frenos`);

// ── Settings and issuing ──
const cli = { nombre: 'Cliente Uno SL', nif: 'B12345674', direccion: 'Calle 1, Madrid', pais: 'ES' }, fe = { contraparte: cli, fecha: '2026-11-03', regimen: 'interior', cuenta: '705', lineas: [{ concepto: 'Instalación', cantidad: 2, precio: 50000, iva: 21 }] };
const b1 = ok('borrador', await ir('socia', 'POST', '/facturas/emitidas', fe)).factura;
es('sin datos de la asociación no se emite', (await ir('socia', 'POST', `/facturas/${b1.id}/emitir`)).s, 400);
ok('ajustes', await ir('admin', 'PUT', '/ajustes', { entidad: { nombre: 'Asociación Prueba', nif: 'G88040563', direccion: 'Calle 2, Madrid', iban: 'ES00 1111', email: 'x@x.org' }, serie: 'L{AA}-', inicio: '2026-10-01' }));
es('el IBAN no queda a la vista en la base', JSON.stringify((await db.execute(sql`SELECT datos, secretos FROM conta_ajustes`)).rows).includes('ES001111'), false);
es('modo real sin certificado', (await ir('admin', 'PUT', '/ajustes', { verifactu: 'real' })).s, 400);
const pdfB = await ir('socia', 'GET', `/facturas/${b1.id}/archivo`); es('pdf de borrador', [pdfB.s, pdfB.j.subarray(0, 4).toString()], [200, '%PDF']);
const e1 = ok('emitir', await ir('socia', 'POST', `/facturas/${b1.id}/emitir`)).factura; es('número y total', [e1.numero, e1.total, e1.estado], ['L26-0001', 121000, 'registrada']);
es('no se emite dos veces', (await ir('socia', 'POST', `/facturas/${b1.id}/emitir`)).s, 409); es('no se borra', (await ir('socia', 'DELETE', `/facturas/${b1.id}`)).s, 400);
let fijo = ''; try { await db.execute(sql`UPDATE conta_facturas SET total = 1 WHERE id = ${b1.id}`); } catch (e: any) { fijo = e.cause?.message || e.message; } es('la base no deja cambiarla', /no se puede cambiar/.test(fijo), true);
fijo = ''; try { await db.execute(sql`DELETE FROM conta_apuntes`); } catch (e: any) { fijo = e.cause?.message || e.message; } es('ni tocar los libros', /no se cambia ni se borra/.test(fijo), true);
const varias = await Promise.all([1, 2, 3, 4].map(async i => { const b = (await ir('socia', 'POST', '/facturas/emitidas', { ...fe, fecha: '2026-11-10', lineas: [{ concepto: `n${i}`, cantidad: 1, precio: 1000 * i, iva: 21 }] })).j.factura; return (await ir('socia', 'POST', `/facturas/${b.id}/emitir`)).j.factura; }));
es('cuatro a la vez: números seguidos', varias.map(f => f.numero).sort(), ['L26-0002', 'L26-0003', 'L26-0004', 'L26-0005']);
const todas = ((await ir('socia', 'GET', '/facturas?anio=2026')).j.facturas as any[]).sort((a, b) => a.vf.n - b.vf.n); es('cadena de huellas', todas.every((f, i) => !i || f.vf.previa.huella === todas[i - 1].vf.huella), true);
const atras = (await ir('socia', 'POST', '/facturas/emitidas', { ...fe, fecha: '2026-11-05' })).j.factura; es('fecha anterior a la última', (await ir('socia', 'POST', `/facturas/${atras.id}/emitir`)).s, 400); ok('borrar borrador', await ir('socia', 'DELETE', `/facturas/${atras.id}`));
const rb = ok('rectificar', await ir('socia', 'POST', `/facturas/${varias[0].id}/rectificar`, { motivo: 'Error' })).factura, r1 = ok('emitir rectificativa', await ir('socia', 'POST', `/facturas/${rb.id}/emitir`)).factura; es('rectificativa', [r1.numero, r1.total + varias[0].total, r1.vf.tipo], ['R-L26-0001', 0, 'R1']);

es('original y rectificativa quedan saldadas', ((await ir('socia', 'GET', '/facturas?anio=2026')).j.facturas as any[]).filter(f => [r1.id, varias[0].id].includes(f.id)).map(f => f.total - f.pagado), [0, 0]);
const vieja = (await ir('socia', 'POST', '/facturas/emitidas', { ...fe, fecha: '2026-09-05' })).j.factura; es('antes de empezar los libros no se emite', (await ir('socia', 'POST', `/facturas/${vieja.id}/emitir`)).s, 400);

// ── Received ──
const pro = { nombre: 'Estudio Dos', nif: '12345678Z', pais: 'ES' };
const f1 = ok('recibida con retención', await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-11-04', numero: 'A-1', concepto: 'Planos', regimen: 'interior', cuenta: '623', desglose: [{ tipo: 21, base: 30000, cuota: 6300 }], retencion: 4500, retencion_tipo: 'profesional', deducible: 100 })).factura; es('a pagar', f1.total, 31800);
es('repetida', (await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-11-04', numero: 'A-1', regimen: 'interior', cuenta: '623', desglose: [{ tipo: 21, base: 30000, cuota: 6300 }] })).s, 409);
es('IVA que no corresponde', (await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-11-04', regimen: 'interior', cuenta: '623', desglose: [{ tipo: 21, base: 30000, cuota: 3000 }] })).s, 400);
const f2 = ok('compra a la UE', await ir('socia', 'POST', '/facturas/recibidas', { contraparte: { nombre: 'Hetzner Online GmbH', nif: 'DE812871812', pais: 'DE' }, fecha: '2026-10-02', numero: '082', concepto: 'Servidor', regimen: 'intracomunitaria', cuenta: '629', desglose: [{ tipo: 0, base: 5752, cuota: 0 }] })).factura;
const f3 = ok('se equivoca', await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-11-04', numero: 'A-9', regimen: 'interior', cuenta: '623', desglose: [{ tipo: 21, base: 100, cuota: 21 }] })).factura; ok('y la anula', await ir('socia', 'DELETE', `/facturas/${f3.id}`));
const doc = await ir('socia', 'POST', '/leer?type=application/pdf', Buffer.from('%PDF-1.4 x')); es('sin IA se guarda el archivo y lo dice', [doc.s, /^\/uploads\/privado\//.test(doc.j.archivo), !!doc.j.error], [200, true, true]);
es('un adjunto de fuera no entra', (await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-11-04', numero: 'A-8', regimen: 'interior', cuenta: '623', desglose: [{ tipo: 21, base: 100, cuota: 21 }], archivo: '/uploads/privado/../../etc/passwd' })).s, 400);

// ── Bank ──
const mv = (fecha: string, concepto: string, importe: number, saldo: number) => ({ fecha, concepto, importe, saldo }), ext = [mv('2026-10-03', 'Hetzner Online Gm', -5752, 94248), mv('2026-11-06', 'TRANSF Cliente Uno', 121000, 215248), mv('2026-11-07', 'COMISION MANTENIMIENTO', -1000, 214248), mv('2026-11-08', 'TRANSF ESTUDIO DOS', -31800, 182448), mv('2026-11-20', 'DEVOLUCION PRESTAMO', -18554, 163894), mv('2026-11-21', 'BIZUM', 500, 164394)];
es('extracto', ok('importar', await ir('socia', 'POST', '/movimientos/importar', { iban4: '1234', movimientos: ext })), { nuevos: 6, repetidos: 0, anteriores: 0 });
es('el mismo otra vez, al revés y con uno más', ok('importar 2', await ir('socia', 'POST', '/movimientos/importar', { iban4: '1234', movimientos: [mv('2026-09-30', 'DE ANTES', -1, 100000), ...ext, mv('2026-11-22', 'OTRO', -100, 164294)].reverse() })), { nuevos: 1, repetidos: 6, anteriores: 1 });
es('cuadrar solo', ok('solo', await ir('socia', 'POST', '/movimientos/solo', {})), { hechos: 4, quedan: 3 });
const pend = (await ir('socia', 'GET', '/movimientos?anio=2026')).j.movimientos.filter((m: any) => m.estado === 'pendiente'), busca = (t: string) => pend.find((m: any) => m.concepto.includes(t));

// ── Loans ──
const pr = ok('préstamo antiguo', await ir('socia', 'POST', '/prestamos', { sentido: 'recibido', nombre: 'Persona Tres', privado: { nif: '12345678Z', iban: 'ES99 7777' }, principal: 50000, amortizado: 36433, interes: 4, inicio: '2021-07-16', meses: 48, cada: 12 })).prestamo; es('pendiente', pr.pendiente, 13567);
es('su cuenta, cifrada', JSON.stringify((await db.execute(sql`SELECT * FROM conta_prestamos`)).rows).includes('7777'), false);
es('el pago no suma el movimiento', (await ir('socia', 'POST', `/movimientos/${busca('DEVOLUCION').id}/cuadrar`, { prestamo: { id: pr.id, capital: 13567, interes: 6157, retencion: 0 } })).s, 400);
ok('liquidación', await ir('socia', 'POST', `/movimientos/${busca('DEVOLUCION').id}/cuadrar`, { prestamo: { id: pr.id, capital: 13567, interes: 6157, retencion: 1170 } }));
const p2 = (await ir('socia', 'GET', '/prestamos')).j.prestamos[0]; es('saldado', [p2.pendiente, p2.pagos.length], [0, 1]); es('recibo', (await ir('socia', 'GET', `/prestamos/${pr.id}/pagos/${p2.pagos[0].id}/recibo`)).j.subarray(0, 4).toString(), '%PDF');
ok('préstamo nuevo', await ir('socia', 'POST', '/prestamos', { sentido: 'recibido', nombre: 'Socio', vinculado: true, principal: 1000000, interes: 0, inicio: '2026-12-01', meses: 12, cada: 12 }));
es('importar no repite', ok('importar préstamos', await ir('socia', 'POST', '/prestamos/importar', { prestamos: [{ nombre: 'Socio', principal: 1000000, inicio: '2026-12-01' }, { nombre: 'Nueva', principal: 100, inicio: '2020-01-01' }] })), { nuevos: 1, repetidos: 1 });
ok('nómina', await ir('socia', 'POST', '/nominas', { fecha: '2026-11-30', trabajador: 'Emp', nif: '12345678Z', bruto: 200000, irpf: 10000, ss_trabajador: 12960, ss_empresa: 63000 }));

// ── Taxes ──
const imp = ok('impuestos', await ir('socia', 'GET', '/impuestos?anio=2026')), de = (m: string, p: string) => imp.vencimientos.find((v: any) => v.modelo === m && v.periodo === p), cas = (m: string, p: string, c: string) => de(m, p)?.calculo.casillas.find((x: any) => x.n === c)?.valor;
// Sales 1000+10+20+30+40 at 21 % less the corrective one; purchases 300 at 21 % and the EU one in and out.
const netaBase = 100000 + 10000, rectBase = r1.base; es('303 4T', [cas('303', '4T', '07'), cas('303', '4T', '14'), cas('303', '4T', '29'), cas('303', '4T', '11'), cas('303', '4T', '71')], [netaBase, rectBase, 6300, 1208, 23100 + r1.iva - 6300]);
es('111 4T', [cas('111', '4T', '03'), cas('111', '4T', '09'), de('111', '4T').calculo.resultado], [10000, 4500, 14500]); es('123 4T', de('123', '4T').calculo.resultado, 1170); es('349 aparece solo', cas('349', '4T', '02'), 5752); es('193', de('193', '0A').calculo.filas[0].NIF, '12345678Z');
const lib = ok('libros', await ir('socia', 'GET', '/libros?anio=2026')); es('suma cero', lib.cuentas.reduce((s: number, c: any) => s + c.saldo, 0), 0); es('banco = extracto', cta(lib, '572'), -5752 + 121000 - 1000 - 31800 - 18554);
es('IVA de los libros = 303', -cta(lib, '477') - cta(lib, '472'), cas('303', '4T', '71')); es('retenciones = 111 + 123', -cta(lib, '4751'), 14500 + 1170); es('clientes', cta(lib, '430'), todas.reduce((s, f) => s + f.total, 0) + r1.total - 121000);
// The fourth quarter has not ended on the day this runs, unless it is later than 2026.
const cierre = await ir('socia', 'POST', '/presentaciones', { modelo: '303', ejercicio: 2026, periodo: '4T', presentada_el: new Date().toISOString().slice(0, 10) });
es('un trimestre sin terminar no se cierra', cierre.s, new Date() < new Date('2027-01-01') ? 400 : 200);
ok('cerrar el 3T presentado por la asesoría', await ir('socia', 'POST', '/presentaciones', { modelo: '303', ejercicio: 2026, periodo: '3T', resultado: -5000, por: 'asesoria', presentada_el: '2026-10-19' }));
es('arrastra a compensar', (await ir('socia', 'GET', '/impuestos?anio=2026')).j.vencimientos.find((v: any) => v.modelo === '303' && v.periodo === '4T').calculo.casillas.find((x: any) => x.n === '78').valor, 5000);
const tarde = ok('factura de un trimestre ya presentado', await ir('socia', 'POST', '/facturas/recibidas', { contraparte: pro, fecha: '2026-09-15', numero: 'T-1', regimen: 'interior', cuenta: '629', desglose: [{ tipo: 21, base: 1000, cuota: 210 }] })); es('va al abierto', [tarde.factura.fecha_iva, tarde.avisos.length], ['2026-10-01', 1]);

// ── Undo ──
const cob = (await ir('socia', 'GET', '/movimientos?anio=2026')).j.movimientos.find((m: any) => m.concepto.includes('ESTUDIO')); ok('deshacer', await ir('socia', 'POST', `/movimientos/${cob.id}/deshacer`)); es('la factura vuelve a estar sin pagar', (await ir('socia', 'GET', '/facturas?anio=2026')).j.facturas.find((f: any) => f.id === f1.id).pagado, 0);
ok('pago parcial', await ir('socia', 'POST', `/movimientos/${busca('OTRO').id}/cuadrar`, { facturas: [f1.id] })); es('pagado en parte', (await ir('socia', 'GET', '/facturas?anio=2026')).j.facturas.find((f: any) => f.id === f1.id).pagado, 100);
es('asiento que no cuadra', (await ir('socia', 'POST', '/asientos', { fecha: '2026-12-01', concepto: 'x', apuntes: [{ cuenta: '570', debe: 100 }, { cuenta: '100', haber: 99 }] })).s, 400); ok('apertura', await ir('socia', 'POST', '/asientos', { fecha: '2026-10-01', concepto: 'Apertura', origen: 'apertura', apuntes: [{ cuenta: '572', debe: 100000 }, { cuenta: '5210001', nombre: 'Otro', haber: 100000 }] }));
es('dos aperturas no', (await ir('socia', 'POST', '/asientos', { fecha: '2026-10-01', concepto: 'Apertura', origen: 'apertura', apuntes: [{ cuenta: '572', debe: 1 }, { cuenta: '100', haber: 1 }] })).s, 409);
const fin = (await ir('socia', 'GET', '/libros?anio=2026')).j; es('al final también suma cero', fin.cuentas.reduce((s: number, c: any) => s + c.saldo, 0), 0);
ok('paso hecho', await ir('socia', 'PUT', '/pasos/datos', { hecho: true })); es('paso guardado', !!ok('estado', await ir('socia', 'GET', '/estado')).pasos[0].hecho_at, true);
const nadie = ok('borrador sin cuenta', await ir('nadie', 'POST', '/facturas/emitidas', { ...fe, fecha: '2026-12-10' })).factura; ok('emitir sin cuenta', await ir('nadie', 'POST', `/facturas/${nadie.id}/emitir`));
ok('paso sin cuenta', await ir('nadie', 'PUT', '/pasos/datos', { hecho: true })); for (const r of ['/facturas?anio=2026', '/movimientos?anio=2026', '/prestamos', '/impuestos?anio=2026', '/libros?anio=2026']) ok(`sin cuenta, ${r}`, await ir('nadie', 'GET', r));
ok('cambiar código', await ir('admin', 'PUT', '/codigo', { codigo: '48' })); es('cierra los pases de antes', (await ir('socia', 'GET', '/estado')).s, 401);

console.log(mal ? `\n${mal} de ${n} comprobaciones fallan.` : `${n} comprobaciones, todas bien.`);
srv.close(); process.exit(mal ? 1 : 0);

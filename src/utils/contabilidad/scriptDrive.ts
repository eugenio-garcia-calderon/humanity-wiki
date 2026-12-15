// The script that connects contabilidad with Google Drive. Ajustes shows it with the folder and the key already in, to
// be pasted at script.google.com by whoever owns the folder. It creates what is missing with the names the association
// already uses: «2027 › 1er trimestre › Facturas Emitidas / Facturas Recibidas / …».
export const scriptDrive = (carpeta: string, clave: string) => `// Contabilidad de humanity.wiki <-> Google Drive
const CARPETA = ${JSON.stringify(carpeta)}; // la carpeta «Contabilidad»
const CLAVE = ${JSON.stringify(clave)};   // no la compartas

function doPost(e) {
  let r;
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.clave !== CLAVE) throw new Error('clave incorrecta');
    if (p.accion === 'probar') r = { ok: true, carpeta: DriveApp.getFolderById(CARPETA).getName() };
    else if (p.accion === 'guardar') {
      const f = donde(p).createFile(Utilities.newBlob(Utilities.base64Decode(p.base64), p.tipo, p.nombre));
      r = { id: f.getId(), url: f.getUrl() };
    } else if (p.accion === 'listar') {
      r = { archivos: [] };
      const l = donde(p).getFiles();
      while (l.hasNext() && r.archivos.length < 300) {
        const f = l.next();
        r.archivos.push({ id: f.getId(), nombre: f.getName(), tipo: f.getMimeType(), url: f.getUrl(), peso: f.getSize() });
      }
    } else if (p.accion === 'leer') {
      const f = DriveApp.getFileById(p.id);
      if (!dentro(f)) throw new Error('ese archivo no está en la carpeta de contabilidad');
      r = { nombre: f.getName(), tipo: f.getMimeType(), url: f.getUrl(), base64: Utilities.base64Encode(f.getBlob().getBytes()) };
    } else throw new Error('no sé hacer eso');
  } catch (x) { r = { error: String(x.message || x) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function donde(p) {
  const anio = sub(DriveApp.getFolderById(CARPETA), n => n.trim() === String(p.anio), String(p.anio));
  const t = sub(anio, n => new RegExp('^\\\\s*' + p.trimestre + '\\\\D').test(n), ['1er', '2º', '3er', '4º'][p.trimestre - 1] + ' trimestre');
  const clave = p.carpeta.toLowerCase();
  return sub(t, n => n.toLowerCase().indexOf(clave) === 0, p.carpeta);
}
function sub(madre, vale, nombre) {
  const l = madre.getFolders();
  while (l.hasNext()) { const c = l.next(); if (vale(c.getName())) return c; }
  return madre.createFolder(nombre);
}
function dentro(f) {
  let l = f.getParents();
  for (let i = 0; i < 8 && l.hasNext(); i++) { const c = l.next(); if (c.getId() === CARPETA) return true; l = c.getParents(); }
  return false;
}
`;
/** The id inside a Drive folder link, or null. */
export const idCarpeta = (t: string) => /folders\/([\w-]{20,})/.exec(t)?.[1] || (/^[\w-]{20,}$/.test(t.trim()) ? t.trim() : null);

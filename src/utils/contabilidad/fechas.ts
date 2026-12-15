// Dates as «YYYY-MM-DD» text, with no time zone in the way.
export const esFecha = (t: unknown): t is string => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T00:00:00Z`)) && new Date(`${t}T00:00:00Z`).toISOString().slice(0, 10) === t;
/** Today in Spain, whatever the clock of the server says. */
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const anioDe = (f: string) => Number(f.slice(0, 4));
export const trimestreDe = (f: string) => Math.floor((Number(f.slice(5, 7)) - 1) / 3) + 1;
export const rangoTrimestre = (anio: number, t: number): [string, string] => {
  const m = (t - 1) * 3;
  return [iso(anio, m, 1), iso(anio, m + 3, 0)];
};
export const iso = (a: number, mes0: number, d: number) => new Date(Date.UTC(a, mes0, d)).toISOString().slice(0, 10);
export const sumarDias = (f: string, n: number) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export function sumarMeses(f: string, n: number) {
  const [a, m, d] = f.split('-').map(Number);
  const fin = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return iso(a, m - 1 + n, Math.min(d, fin));
}
export const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
/** 15/12/2026 */
export const corta = (f?: string | null) => (f ? f.slice(0, 10).split('-').reverse().join('/') : '');
export const guiones = (f: string) => f.slice(0, 10).split('-').reverse().join('-');
/** The deadlines that fall on a weekend move to Monday (Ley 39/2015, art. 30.5). National holidays are not computed. */
export function habil(f: string) {
  const dia = new Date(`${f}T00:00:00Z`).getUTCDay();
  return dia === 6 ? sumarDias(f, 2) : dia === 0 ? sumarDias(f, 1) : f;
}
/** dd/mm/yyyy, d-m-yy, yyyy-mm-dd, Excel serial number → ISO */
export function leerFecha(v: unknown): string | null {
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000).toISOString().slice(0, 10);
  const t = String(v ?? '').trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t);
  if (m) { const f = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; return esFecha(f) ? f : null; }
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(t);
  if (m) { const f = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return esFecha(f) ? f : null; }
  return null;
}

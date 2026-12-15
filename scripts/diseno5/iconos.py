#!/usr/bin/env python3
"""The sheet of Diseño 5's scale icons, for the icon reviewer (.claude/agents/evaluador-iconos.md).

Eugenio, 2026-12-15: «un icono muy sofisticado y bonito por cada escala. Cúrrate los iconos con un revisor de iconos».
Renders `IconoEscala` (src/components/sitio/disenoCinco/iconosEscala.tsx) through a throwaway Vite page: each icon at
96 px on white and on night purple, at 22 and 18 px, and the menu as it is drawn on the map (one pill active). Writes
`hoja.png` (and `menu.png`, a crop of the menu at real size) into the folder given, then removes the page.

    python3 -I scripts/diseno5/iconos.py /tmp/iconos/ronda1
"""
import os
import pathlib
import signal
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
HTML = RAIZ / 'zz-iconos.html'
TSX = RAIZ / 'src' / 'zz-iconos.tsx'
PUERTO = 5182

PAGINA = """<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Iconos</title></head>
<body class="bg-white"><div id="r"></div><script type="module" src="/src/zz-iconos.tsx"></script></body></html>"""
CODIGO = """import { createRoot } from 'react-dom/client';
import './index.css';
import { IconoEscala } from './components/sitio/disenoCinco/iconosEscala';
import { ESCALAS } from './components/sitio/disenoCinco/escalas';
const M = 'rgb(46 34 92)';
function Hoja() {
  return (
    <div style={{ width: 1400, padding: 32, fontFamily: 'inherit' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 16 }}>
        {ESCALAS.map(e => (
          <div key={e.id} style={{ textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center', height: 140, borderRadius: 20, background: '#fff', border: '1px solid #e5e7eb', color: M }}><IconoEscala escala={e.id} className="h-24 w-24" /></div>
            <div style={{ display: 'grid', placeItems: 'center', height: 140, marginTop: 10, borderRadius: 20, background: M, color: 'rgb(252 228 56)', ['--icono-relleno' as string]: '#fff' }}><IconoEscala escala={e.id} className="h-24 w-24" /></div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, alignItems: 'center', marginTop: 12, color: M }}>
              <IconoEscala escala={e.id} className="h-[22px] w-[22px]" /><IconoEscala escala={e.id} className="h-[18px] w-[18px]" />
              <span style={{ background: M, color: 'rgb(252 228 56)', borderRadius: 6, padding: 3, display: 'inline-flex', ['--icono-relleno' as string]: '#fff' }}><IconoEscala escala={e.id} className="h-[22px] w-[22px]" /></span>
            </div>
            <p style={{ marginTop: 8, fontWeight: 800, fontSize: 14, color: '#0f172a' }}>{e.nombre}</p>
          </div>
        ))}
      </div>
      <div id="menu" style={{ marginTop: 40, padding: 24, background: 'rgb(219 211 235)', borderRadius: 24, display: 'flex', justifyContent: 'center' }}>
        <ol className="flex gap-1.5 rounded-[22px] bg-[rgb(252_251_252)] p-2 shadow-lg">
          {ESCALAS.map(e => {
            const act = e.id === 'aldea';
            return (
              <li key={e.id}><span style={act ? { ['--icono-relleno' as string]: '#fff' } : undefined} className={`flex min-h-[50px] items-center gap-2 rounded-2xl px-4 leading-none ${act ? 'bg-[rgb(46_34_92)] text-white shadow-md' : 'text-[rgb(46_34_92)]'}`}>
                <IconoEscala escala={e.id} className={`h-[22px] w-[22px] shrink-0 -translate-y-px ${act ? 'text-[rgb(252_228_56)]' : ''}`} />
                <span className="text-[17px] font-black">{e.nombre}</span>
              </span></li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
createRoot(document.getElementById('r')!).render(<Hoja />);
"""


def main():
    destino = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/iconos/ronda')
    destino.mkdir(parents=True, exist_ok=True)
    HTML.write_text(PAGINA)
    TSX.write_text(CODIGO)
    vite = subprocess.Popen(['npx', 'vite', '--port', str(PUERTO), '--strictPort', '--host', '127.0.0.1'], cwd=RAIZ,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        time.sleep(6)
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
            pg = b.new_page(viewport={'width': 1464, 'height': 700}, device_scale_factor=2)
            pg.goto(f'http://127.0.0.1:{PUERTO}/zz-iconos.html')
            pg.wait_for_timeout(2500)
            pg.screenshot(path=str(destino / 'hoja.png'), full_page=True)
            pg.locator('#menu').screenshot(path=str(destino / 'menu.png'))
            b.close()
        # The reviewer judges blind: its copy carries no comments (in round 2 one of them told it the previous score).
        codigo = (RAIZ / 'src/components/sitio/disenoCinco/iconosEscala.tsx').read_text()
        (destino / 'iconosEscala.tsx').write_text('\n'.join(l for l in codigo.splitlines() if not l.lstrip().startswith(('//', '/*', '*'))) + '\n')
        print(f'Hoja en {destino}')
    finally:
        os.killpg(vite.pid, signal.SIGTERM)
        HTML.unlink(missing_ok=True)
        TSX.unlink(missing_ok=True)


if __name__ == '__main__':
    main()

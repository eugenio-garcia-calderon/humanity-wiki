#!/usr/bin/env python3
"""Screenshots of Diseño 5 for the design evaluator (.claude/agents/evaluador-diseno5.md).

Eugenio, 2026-12-13: «Genera un bot que evalúe la experiencia de usuario y la facilidad y la belleza para que te dé cosas
para mejorar el diseño 5.» The bot only sees pictures; this script makes them, the same set every round, so two rounds
can be compared.

Like luzhumanidad.com, the content sits inside `zoom: 0.9`, so what the map does to undo it is tested too.

It writes a throwaway test page (zz-prueba-d5.html + src/zz-prueba-d5.tsx, never committed) with sample projects, starts
Vite on port 5181, captures the states below at 1440×900 and 390×844, and removes the page again, even on failure.

    python3 -I scripts/diseno5/capturar.py /tmp/diseno5-evaluacion/ronda1
    python3 -I scripts/diseno5/capturar.py /tmp/d5/escalas --escalas    (only the eight maps on a computer, with their cost)

Needs: Python Playwright and a Chrome at /usr/bin/google-chrome (WebGL through SwiftShader). It prints, per state, how
many area labels are visible, whether any overlap and whether any repeats, because the bot cannot measure that.
"""
import os
import pathlib
import signal
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
HTML = RAIZ / 'zz-prueba-d5.html'
TSX = RAIZ / 'src' / 'zz-prueba-d5.tsx'
PUERTO = 5181

PAGINA = """<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diseño 5</title></head>
<body class="bg-white"><div data-cabecera-sitio class="sticky top-0 z-40 mb-4 grid h-[56px] grid-cols-[180px_minmax(0,1fr)_180px] items-center border-b bg-white"><span></span><section data-ranura-barra class="hidden min-w-0 justify-center sm:flex"></section><span></span></div><div style="zoom:0.9"><div id="r" class="mx-auto max-w-[1400px] px-4"></div></div>
<script type="module" src="/src/zz-prueba-d5.tsx"></script></body></html>"""
CODIGO = """import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import PortadaDisenoCinco from './components/sitio/disenoCinco/PortadaDisenoCinco';
const P = (titulo: string, fila: string) => ({ pagina: fila, fila, titulo, url: '#' + fila, descripcion: 'Proyecto de ejemplo para ver la tarjeta.', portada: null, ano: '2025', estado: null, color: null, areas: [], lugar: null });
const portada = { noticias: 0, medios: 0, historia: [], proyectos: [
  P('Calefacción renovable: sol y leña', 'a'), P('Baterías de segunda vida', 'b'), P('Cursos Instaladores Solares', 'c'), P('Aeromóvil', 'd'),
  P('Aptera Coche Solar', 'f'), P('Modelo Urbanístico Orgánico', 'g'), P('Agricultura sintrópica', 'h'),
  P('Plataforma de agregación del conocimiento de la medicina', 'i'), P('Planificador económico de proyectos', 'j'), P('Humanity.wiki', 'l'),
  P('Democracia directa', 'm'), P('La escalera de la consciencia', 'n'), P('Manual de comunicación no violenta', 'o'),
  P('Comunidad Villalbilla', 'p'), P('La pirámide del amor', 't'), P('Fábrica de Casas Ecológicas', 'u'), P('Viviendas Mínimas Viables', 'v'),
  P('Red de Conocimiento Ordenado', 'w'), P('Fairphone', 'fp'), P('Framework', 'fw'),
] };
const personas = [
  { id: 'x1', nombre: 'Mohamed Said', foto: null, areas: ['Energía'], proyectos: [] },
  { id: 'x2', nombre: 'Tomás Bensadón', foto: null, areas: ['Energía'], proyectos: [] },
  { id: 'x3', nombre: 'Amparo Ariza', foto: null, areas: ['Salud'], proyectos: ['i'] },
];
createRoot(document.getElementById('r')!).render(<BrowserRouter><PortadaDisenoCinco portada={portada} personas={personas} enlaceProyecto={p => p.url} enlacePersona={id => '#' + id} logo="/logo-v2.png" marca="Luz & Humanidad" participa="#participa" /></BrowserRouter>);
"""

MEDIR = """(() => {
  const els = [...document.querySelectorAll('.luz5-marcador')].filter(b => b.style.visibility === 'visible');
  const rs = els.map(b => b.getBoundingClientRect()); let solapes = 0;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j]; if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) solapes++; }
  const n = els.map(b => b.textContent);
  return `etiquetas visibles ${els.length} de ${document.querySelectorAll('.luz5-marcador').length} · solapes ${solapes} · repetidas ${n.length - new Set(n).size}`;
})()"""


# WebGL draw calls per frame, counted by wrapping the draw functions before the page loads (2026-12-15: the Russian
# doll puts several copies of a scale inside the next one, and this is what that costs a graphics card).
CONTAR = """(() => {
  window.__llamadas = 0;
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = P[f]; if (!o) continue;
      P[f] = function (...a) { window.__llamadas++; return o.apply(this, a); };
    }
  }
})()"""
COSTE = """new Promise(ok => { const l0 = window.__llamadas; let n = 0; const t0 = performance.now();
  const paso = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(paso); else ok(`${Math.round((window.__llamadas - l0) / Math.max(1, n))} llamadas por fotograma, ${(n / 4).toFixed(1)} fps`); };
  requestAnimationFrame(paso); })"""


def escalas(destino: pathlib.Path):
    destino.mkdir(parents=True, exist_ok=True)
    informe = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg.add_init_script(CONTAR)
        pg.goto(f'http://127.0.0.1:{PUERTO}/zz-prueba-d5.html')
        pg.wait_for_timeout(6000)
        pg.evaluate("document.querySelector('[data-ancla=proyectos]').scrollIntoView()")
        pg.wait_for_timeout(4000)
        for i, e in enumerate(['Individuo', 'Hogar', 'Aldea', 'Pueblo', 'Ciudad', 'País', 'Continente', 'Planeta']):
            pg.locator('nav[aria-label=Escala] button', has_text=e).click(); pg.wait_for_timeout(7000)
            nombre = f'{i:02d}-{e.lower().replace("í", "i")}'
            pg.screenshot(path=str(destino / f'{nombre}.png'), timeout=180000)
            informe.append(f'{nombre}: {pg.evaluate(MEDIR)} · {pg.evaluate(COSTE)}')
            print(informe[-1], flush=True)
        b.close()
    (destino / 'informe.txt').write_text('\n'.join(informe) + '\n')


def capturar(destino: pathlib.Path):
    destino.mkdir(parents=True, exist_ok=True)
    informe = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for ancho, alto, tag, movil in [(1440, 900, 'ordenador', False), (390, 844, 'movil', True)]:
            pg = b.new_page(viewport={'width': ancho, 'height': alto}, device_scale_factor=1, has_touch=movil, is_mobile=movil)
            # A blank page in a capture is either a crash or Vite reloading after optimising a new dependency: say which.
            pg.on('pageerror', lambda e, tag=tag: informe.append(f'{tag}: ERROR EN LA PÁGINA: {e}'))
            pg.goto(f'http://127.0.0.1:{PUERTO}/zz-prueba-d5.html')
            pg.wait_for_timeout(6000)
            pg.screenshot(path=str(destino / f'{tag}-00-al-abrir.png'))
            pg.evaluate("document.querySelector('[data-ancla=proyectos]').scrollIntoView()")
            pg.wait_for_timeout(5000)
            def foto(nombre: str):
                # SwiftShader draws the map at about two frames a second: a screenshot can wait for a slow one.
                pg.screenshot(path=str(destino / f'{tag}-{nombre}.png'), timeout=120000)
                informe.append(f'{tag}-{nombre}: {pg.evaluate(MEDIR)}')
            foto('01-aldea')
            energia = pg.locator('.luz5-marcador[data-area=energia]')
            (energia.tap() if movil else energia.click()); pg.wait_for_timeout(2500)
            foto('02-aldea-energia')
            # Energía is a system in the aldea (2026-12-15, 11:39 and 13:39): its components are named on the map and
            # drawn in a circle in the panel; choosing one on the map opens its sheet under the circle.
            comp = pg.locator('[data-componente=baterias]')
            (comp.tap() if movil else comp.click()); pg.wait_for_timeout(2000)
            foto('02b-sistema-baterias')
            informe.append(f'{tag}-02b: ficha {pg.evaluate("!!document.querySelector(\'[data-ficha=baterias]\')")}')
            if movil:
                pg.screenshot(path=str(destino / f'{tag}-03-panel-completo.png'), full_page=True)
            # The knowledge (2026-12-15): the reader of «Energía en la aldea», its top, its real case and the way back
            # «Aprendizajes» is a call that opens in place (2026-12-15, 11:39)
            # In a system the levels are an element of the circle; elsewhere, a call that opens in place.
            abre = pg.locator('[data-nodo=aprender]').first if pg.locator('[data-nodo=aprender]').count() else pg.locator('[data-desplegable=Aprendizajes]').first
            (abre.tap() if movil else abre.click()); pg.wait_for_timeout(800)
            lee = pg.locator('[data-nivel=esencial]').first
            (lee.tap() if movil else lee.click()); pg.wait_for_timeout(2500)
            pg.screenshot(path=str(destino / f'{tag}-04-lector.png'))
            pg.evaluate("document.querySelector('[id^=s-ejemplo]')?.scrollIntoView()"); pg.wait_for_timeout(800)
            pg.screenshot(path=str(destino / f'{tag}-05-lector-ejemplo.png'))
            pg.evaluate("document.querySelector('[id^=s-para-decidir]')?.scrollIntoView()"); pg.wait_for_timeout(800)
            pg.screenshot(path=str(destino / f'{tag}-06-lector-decidir.png'))
            informe.append(f'{tag}-04-lector: dirección {pg.evaluate("location.search")} · secciones {pg.evaluate("document.querySelectorAll(\'[data-saber] section\').length")} · fuentes {pg.evaluate("document.querySelectorAll(\'[id^=fuente-]\').length")}')
            pg.go_back(); pg.wait_for_timeout(6000)
            foto('07-vuelta-al-mapa')
            # Back on the map the area is still Energía, in its system mode: leave it so the areas are named again.
            pg.keyboard.press('Escape'); pg.wait_for_timeout(2500)
            educa = pg.locator('.luz5-marcador[data-area=educacion]')
            (educa.tap() if movil else educa.click()); pg.wait_for_timeout(2500)
            foto('08-aldea-educacion')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(800)
            pg.evaluate("document.querySelector('[data-ancla=proyectos]').scrollIntoView()"); pg.wait_for_timeout(800)
            for i, e in enumerate(['Individuo', 'Pueblo', 'Ciudad', 'Planeta'] if movil else ['Individuo', 'Hogar', 'Pueblo', 'Ciudad', 'País', 'Continente', 'Planeta']):
                boton = pg.locator('nav[aria-label=Escala] button', has_text=e)
                (boton.tap() if movil else boton.click()); pg.wait_for_timeout(6000)
                foto(f'{10 + i:02d}-{e.lower().replace("í", "i")}')
            pg.close()
        b.close()
    (destino / 'informe.txt').write_text('\n'.join(informe) + '\n')
    print('\n'.join(informe))
    print(f'\nCapturas en {destino}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    destino = pathlib.Path(args[0] if args else '/tmp/diseno5-evaluacion/ronda')
    HTML.write_text(PAGINA)
    TSX.write_text(CODIGO)
    vite = subprocess.Popen(['npx', 'vite', '--port', str(PUERTO), '--strictPort', '--host', '127.0.0.1'], cwd=RAIZ,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    try:
        time.sleep(7)
        (escalas if '--escalas' in sys.argv else capturar)(destino)
    finally:
        os.killpg(vite.pid, signal.SIGTERM)
        HTML.unlink(missing_ok=True)
        TSX.unlink(missing_ok=True)


if __name__ == '__main__':
    main()

# Illustrated covers of «60 días sin electricidad viviendo con energía solar» and «Baterías de segunda vida para
# instalaciones solares» (2026-12-12, Eugenio). Same style as the other project covers
# (scripts/piramides/portadas.py): flat shapes on a light gradient, 1600 × 900, no text.
# Writes two SVGs to /tmp/portadas/; render them to JPG/WebP with a browser (see the changelog entry).
import math, os
W, H = 1600, 900
os.makedirs('/tmp/portadas', exist_ok=True)

def sol(cx, cy, r, color='#f59e0b', rayos=12):
    o = [f'<circle cx="{cx}" cy="{cy}" r="{r*1.9}" fill="{color}" fill-opacity="0.12"/>',
         f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}"/>']
    for k in range(rayos):
        a = 2 * math.pi * k / rayos
        x1, y1 = cx + math.cos(a) * r * 1.25, cy + math.sin(a) * r * 1.25
        x2, y2 = cx + math.cos(a) * r * 1.6, cy + math.sin(a) * r * 1.6
        o.append(f'<path d="M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}" stroke="{color}" stroke-width="8" stroke-linecap="round"/>')
    return ''.join(o)

def panel(x, y, w, h, filas=2, cols=4, inclinado=0):
    o = [f'<g transform="translate({x},{y}) skewX({inclinado})">',
         f'<rect x="-6" y="-6" width="{w+12}" height="{h+12}" rx="6" fill="#cbd5e1"/>',
         f'<rect width="{w}" height="{h}" rx="3" fill="#1e3a8a"/>']
    for i in range(1, cols):
        o.append(f'<path d="M{w*i/cols:.1f},0 L{w*i/cols:.1f},{h}" stroke="#93c5fd" stroke-width="2.5"/>')
    for j in range(1, filas):
        o.append(f'<path d="M0,{h*j/filas:.1f} L{w},{h*j/filas:.1f}" stroke="#93c5fd" stroke-width="2.5"/>')
    o.append(f'<path d="M{w*0.08:.1f},{h*0.18:.1f} L{w*0.4:.1f},{h*0.18:.1f}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round"/>')
    o.append('</g>')
    return ''.join(o)

# ── 60 días: a road through the Andes, a tent, a backpack carrying a small solar panel, under the sun ───────────
def sesenta():
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         '<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/>'
         '<stop offset="0.6" stop-color="#fde7d4"/><stop offset="1" stop-color="#fbcfe8"/></linearGradient></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#cielo)"/>',
         sol(1240, 230, 88)]
    # mountains, far to near
    o.append('<path d="M0,560 L180,380 L320,500 L520,300 L700,480 L860,360 L1060,520 L1260,390 L1460,500 L1600,420 L1600,900 L0,900 Z" fill="#c4b5fd"/>')
    o.append('<path d="M470,350 L520,300 L570,350 L545,345 L520,360 L495,345 Z" fill="#ffffff"/>')
    o.append('<path d="M1220,425 L1260,390 L1300,425 L1280,420 L1260,432 L1240,420 Z" fill="#ffffff"/>')
    o.append('<path d="M0,640 L240,520 L460,610 L720,500 L980,620 L1240,540 L1600,630 L1600,900 L0,900 Z" fill="#8b5cf6" fill-opacity="0.55"/>')
    o.append('<path d="M0,720 C300,660 600,700 900,690 C1200,680 1400,700 1600,690 L1600,900 L0,900 Z" fill="#65a30d"/>')
    # the road, winding into the distance
    o.append('<path d="M640,900 C700,800 860,780 900,720 C930,680 880,650 960,630 L985,632 C920,655 965,685 940,725 C900,790 780,820 760,900 Z" fill="#78716c"/>')
    o.append('<path d="M700,900 C760,820 880,790 915,725 C935,690 910,662 972,632" fill="none" stroke="#fef3c7" stroke-width="6" stroke-dasharray="26 22" stroke-linecap="round"/>')
    # the tent, on the left
    o.append('<path d="M250,790 L400,620 L550,790 Z" fill="#f97316"/>')
    o.append('<path d="M400,620 L355,790 L445,790 Z" fill="#9a3412"/>')
    o.append('<path d="M400,620 L400,600" stroke="#57534e" stroke-width="6" stroke-linecap="round"/>')
    # the backpack, with the 20 W panel strapped to it, on the right of the road
    bx, by = 1150, 640
    o.append(f'<rect x="{bx}" y="{by}" width="150" height="190" rx="34" fill="#0f766e"/>')
    o.append(f'<rect x="{bx+22}" y="{by+96}" width="106" height="68" rx="16" fill="#115e59"/>')
    o.append(f'<path d="M{bx+30},{by} C{bx+30},{by-50} {bx+120},{by-50} {bx+120},{by}" fill="none" stroke="#115e59" stroke-width="12"/>')
    o.append(panel(bx + 10, by + 18, 130, 70, 2, 3))
    # a cable from the panel to a phone charging, with its bolt
    o.append(f'<path d="M{bx+140},{by+60} C{bx+210},{by+70} {bx+200},{by+150} {bx+240},{by+160}" fill="none" stroke="#1f2937" stroke-width="5"/>')
    o.append(f'<rect x="{bx+232}" y="{by+120}" width="54" height="96" rx="10" fill="#1f2937"/>')
    o.append(f'<rect x="{bx+239}" y="{by+130}" width="40" height="70" rx="5" fill="#a7f3d0"/>')
    o.append(f'<path d="M{bx+262},{by+140} L{bx+250},{by+168} L{bx+262},{by+168} L{bx+254},{by+192} L{bx+272},{by+160} L{bx+260},{by+160} Z" fill="#f59e0b"/>')
    # sun rays reaching the panel
    for k in range(3):
        o.append(f'<path d="M{1200+k*30},{330+k*10} L{bx+40+k*35},{by+5}" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="5" stroke-dasharray="10 14" stroke-linecap="round"/>')
    # the hitchhiker by the roadside, arm out towards the road, thumb up
    o.append('<g transform="translate(1040,600)">'
             '<circle cx="0" cy="0" r="26" fill="#f5c9a5"/>'
             '<path d="M-26,-6 C-24,-34 24,-34 26,-6 Z" fill="#7c2d12"/>'
             '<rect x="-30" y="32" width="60" height="96" rx="22" fill="#0e7490"/>'
             '<rect x="-24" y="120" width="20" height="74" rx="8" fill="#334155"/><rect x="4" y="120" width="20" height="74" rx="8" fill="#334155"/>'
             '<path d="M-22,52 L-82,60" stroke="#0e7490" stroke-width="20" stroke-linecap="round"/>'
             '<rect x="-108" y="50" width="26" height="22" rx="8" fill="#f5c9a5"/>'
             '<rect x="-101" y="30" width="10" height="26" rx="5" fill="#f5c9a5"/></g>')
    o.append('</svg>')
    return ''.join(o)

# ── Baterías de segunda vida: a car battery's modules reborn in a home storage case, fed by the sun ─────────────
def baterias():
    VERDE, AZUL = '#16a34a', '#0ea5e9'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecfeff"/>'
         '<stop offset="1" stop-color="#f0fdf4"/></linearGradient>'
         f'<marker id="pv" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{VERDE}"/></marker></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#bg)"/>',
         sol(1400, 150, 62),
         '<path d="M0,780 L1600,780 L1600,900 L0,900 Z" fill="#d9f99d"/>']
    # left: an electric car, its battery pack shown beneath
    o.append('<path d="M120,640 C150,560 230,520 330,520 L470,520 C540,520 590,570 620,630 L650,640 C680,645 690,665 690,690 L690,720 L100,720 L100,680 C100,655 105,645 120,640 Z" fill="#38bdf8"/>')
    o.append('<path d="M210,600 C230,560 270,545 320,545 L400,545 L400,600 Z M420,545 L470,545 C510,545 545,570 565,600 L420,600 Z" fill="#e0f2fe"/>')
    for x in (220, 560):
        o.append(f'<circle cx="{x}" cy="725" r="48" fill="#1f2937"/><circle cx="{x}" cy="725" r="20" fill="#cbd5e1"/>')
    for k in range(6):
        o.append(f'<rect x="{200+k*62}" y="660" width="52" height="34" rx="6" fill="{VERDE}" stroke="#ffffff" stroke-width="3"/>')
    # the recycling loop in the middle: modules travelling from the car to the house
    o.append(f'<path d="M520,470 C620,330 880,300 980,420" fill="none" stroke="{VERDE}" stroke-width="12" stroke-linecap="round" marker-end="url(#pv)"/>')
    for k, (x, y) in enumerate([(640, 360), (760, 320), (880, 345)]):
        o.append(f'<rect x="{x}" y="{y}" width="58" height="38" rx="6" fill="{VERDE}" stroke="#ffffff" stroke-width="3" transform="rotate({-12+k*12} {x+29} {y+19})"/>')
    # right: a house with solar panels and the new storage case on its wall
    hx = 1040
    o.append(f'<path d="M{hx},560 L{hx+230},380 L{hx+460},560 Z" fill="#f97316"/>')
    o.append(f'<rect x="{hx+30}" y="555" width="400" height="225" fill="#fef3c7"/>')
    o.append(f'<rect x="{hx+300}" y="640" width="80" height="140" rx="6" fill="#a16207"/>')
    o.append(f'<rect x="{hx+60}" y="600" width="90" height="70" rx="6" fill="#bae6fd" stroke="#ffffff" stroke-width="5"/>')
    o.append(panel(hx + 150, 440, 150, 70, 2, 4, inclinado=-18))
    # the storage case: a designed shell holding the reused modules, with its electronics on top
    o.append(f'<rect x="{hx+175}" y="600" width="100" height="160" rx="14" fill="#334155"/>')
    for k in range(4):
        o.append(f'<rect x="{hx+188}" y="{648+k*26}" width="74" height="18" rx="4" fill="{VERDE}"/>')
    o.append(f'<rect x="{hx+188}" y="612" width="74" height="26" rx="5" fill="{AZUL}"/>')
    o.append(f'<circle cx="{hx+205}" cy="625" r="5" fill="#ffffff"/><circle cx="{hx+222}" cy="625" r="5" fill="#a7f3d0"/>')
    # a cable from the panels to the case
    o.append(f'<path d="M{hx+300},500 C{hx+340},540 {hx+300},580 {hx+262},604" fill="none" stroke="#1f2937" stroke-width="5"/>')
    o.append('</svg>')
    return ''.join(o)

for nombre, f in (('sesenta-dias', sesenta), ('baterias-segunda-vida', baterias)):
    with open(f'/tmp/portadas/{nombre}.svg', 'w') as fh:
        fh.write(f())
    print('/tmp/portadas/' + nombre + '.svg')

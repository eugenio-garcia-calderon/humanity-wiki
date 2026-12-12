# Illustrated covers of «La pirámide del amor» and «La escalera de la consciencia» (2026-12-12, Eugenio: «añade a
# estos dos proyectos nuevos una portada ilustrada como el resto de proyectos»). Same style as the other project
# covers (scripts/desmantelamientoMilitar/portada.py): flat shapes on a light gradient, 1600 × 900, no text.
# Writes two SVGs to /tmp/portadas/; render them to JPG/WebP with a browser (see the changelog entry).
import math, os
W, H = 1600, 900
os.makedirs('/tmp/portadas', exist_ok=True)

def flecha(d, color, ancho=6, punta=True, guiones=None):
    g = f' stroke-dasharray="{guiones}"' if guiones else ''
    m = f' marker-end="url(#p-{color[1:]})"' if punta else ''
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{ancho}" stroke-linecap="round"{g}{m}/>'

def puntas(colores):
    return ''.join(f'<marker id="p-{c[1:]}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="{c}"/></marker>' for c in colores)

CORAZON = 'M0,16 C-26,-2 -30,-20 -18,-28 C-9,-34 -2,-28 0,-22 C2,-28 9,-34 18,-28 C30,-20 26,-2 0,16 Z'

# ── La pirámide del amor: two pyramids in a mirror, meeting at a heart ──────────────────────────────
def amor():
    # 2026-12-12 22:15: four steps a half (crítica, aceptación, entendimiento, amor), the criticism ones darker.
    CX, CY = 800, 460
    alto, hueco, cintura = 74, 8, 60
    ancho, estrecho = 400, 185
    # rows from the top: four of love for one's neighbour (widest on top), the waist, four of self-love
    ys = []
    y = CY - (8 * alto + 6 * hueco + cintura) / 2
    for fila in range(8):
        ys.append((y, y + alto))
        y += alto + (cintura if fila == 3 else hueco)
    arriba, abajo = ys[0][0], ys[7][1]
    ya, yb = ys[3][1], ys[4][0]
    def hw(y):
        if y <= ya: return estrecho + (ancho - estrecho) * (ya - y) / (ya - arriba)
        return estrecho + (ancho - estrecho) * (y - yb) / (abajo - yb)
    colores = ['#2e1065', '#3b82f6', '#60a5fa', '#5eead4', '#f9a8d4', '#ec4899', '#be185d', '#4c0519']
    TEAL, ORO, ROSA, LILA = '#14b8a6', '#f59e0b', '#f43f5e', '#6366f1'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         '<defs><radialGradient id="bg" cx="50%" cy="52%" r="75%"><stop offset="0" stop-color="#ffffff"/>'
         '<stop offset="0.65" stop-color="#fdf2f8"/><stop offset="1" stop-color="#f3e8ff"/></radialGradient>'
         '<radialGradient id="halo"><stop offset="0" stop-color="#fecdd3" stop-opacity="1"/><stop offset="1" stop-color="#fecdd3" stop-opacity="0"/></radialGradient>'
         + puntas([TEAL, ORO, ROSA, LILA]) + '</defs>',
         f'<rect width="{W}" height="{H}" fill="url(#bg)"/>']
    for (t, b), c in zip(ys, colores):
        a, z = hw(t), hw(b)
        o.append(f'<path d="M{CX-a:.1f},{t} L{CX+a:.1f},{t} L{CX+z:.1f},{b} L{CX-z:.1f},{b} Z" fill="{c}" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>')
        o.append(f'<path d="M{CX-a+18:.1f},{t+12} L{CX+a-18:.1f},{t+12}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round"/>')
    # the heart at the waist
    hy = (ya + yb) / 2
    o.append(f'<circle cx="{CX}" cy="{hy}" r="120" fill="url(#halo)"/>')
    o.append(f'<path d="{CORAZON}" transform="translate({CX},{hy+4}) scale(1.35)" fill="{ROSA}"/>')
    # curved arrows outside: compassion on the left, admiration on the right, each love feeding the other at the centre
    def curva(f1, f2, lado, fuera=110):
        y1 = (ys[f1][0] + ys[f1][1]) / 2; y2 = (ys[f2][0] + ys[f2][1]) / 2
        s = -1 if lado == 'izq' else 1
        x1 = CX + s * (hw(y1) + 26); x2 = CX + s * (hw(y2) + 26)
        return f'M{x1:.1f},{y1} C{x1+s*fuera:.1f},{y1} {x2+s*fuera:.1f},{y2} {x2:.1f},{y2}'
    o.append(flecha(curva(7, 6, 'izq'), TEAL))   # self: criticism → acceptance
    o.append(flecha(curva(6, 5, 'der'), LILA))   # self: acceptance → understanding
    o.append(flecha(curva(5, 4, 'izq'), ORO))    # self: understanding → love
    o.append(flecha(curva(0, 1, 'izq'), TEAL))   # neighbour: criticism → acceptance
    o.append(flecha(curva(1, 2, 'der'), LILA))   # neighbour: acceptance → understanding
    o.append(flecha(curva(2, 3, 'izq'), ORO))    # neighbour: understanding → love
    o.append(flecha(curva(4, 3, 'izq', 80), ROSA, 5))  # self-love → love for one's neighbour
    o.append(flecha(curva(3, 4, 'der', 80), ROSA, 5))  # and back
    # a few sparkles
    for x, y, r in [(470, 200, 9), (1150, 250, 7), (430, 700, 6), (1200, 680, 10), (560, 470, 5), (1040, 460, 5)]:
        o.append(f'<path d="M{x},{y-r*2} L{x+r*0.5},{y-r*0.5} L{x+r*2},{y} L{x+r*0.5},{y+r*0.5} L{x},{y+r*2} L{x-r*0.5},{y+r*0.5} L{x-r*2},{y} L{x-r*0.5},{y-r*0.5} Z" fill="#f9a8d4"/>')
    o.append('</svg>')
    open('/tmp/portadas/piramide-amor.svg', 'w').write('\n'.join(o))

# ── La escalera de la consciencia: fifteen coloured steps, narrowing then widening, with curled arrows ──────
def escalera():
    N, alto, paso = 15, 32, 45
    CX = 840
    top = (H - (N - 1) * paso - alto) / 2 - 10
    def ancho(i):  # i = 0 at the bottom
        return 600 - 300 * i / 7 if i <= 7 else 300 + 420 * (i - 7) / 7
    paradas = [(179, 38, 30), (200, 97, 26), (185, 138, 7), (47, 143, 87), (31, 111, 178), (75, 59, 181), (122, 47, 176)]
    def color(t):
        x = t * (len(paradas) - 1); i = min(len(paradas) - 2, int(x)); u = x - i
        a, b = paradas[i], paradas[i + 1]
        r = [round(a[k] + (b[k] - a[k]) * u) for k in range(3)]
        # lighter, as the other covers
        r = [round(v + (255 - v) * 0.18) for v in r]
        return '#%02x%02x%02x' % tuple(r)
    ORO = '#f59e0b'
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         '<defs><radialGradient id="bg" cx="52%" cy="50%" r="75%"><stop offset="0" stop-color="#ffffff"/>'
         '<stop offset="0.65" stop-color="#eef2ff"/><stop offset="1" stop-color="#ecfdf5"/></radialGradient>'
         '<radialGradient id="sol"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>'
         + puntas([ORO]) + '</defs>',
         f'<rect width="{W}" height="{H}" fill="url(#bg)"/>']
    yc = lambda i: top + (N - 1 - i) * paso
    for i in range(N):
        w = ancho(i); y = yc(i)
        o.append(f'<rect x="{CX-w/2:.1f}" y="{y:.1f}" width="{w:.1f}" height="{alto}" rx="10" fill="{color(i/(N-1))}"/>')
        o.append(f'<rect x="{CX-w/2+14:.1f}" y="{y+7:.1f}" width="{w*0.18:.1f}" height="5" rx="2.5" fill="#ffffff" fill-opacity="0.45"/>')
        o.append(f'<rect x="{CX-w*0.12:.1f}" y="{y+13:.1f}" width="{w*0.24:.1f}" height="7" rx="3.5" fill="#ffffff" fill-opacity="0.8"/>')
    # curled arrows on the left, from each step to the next
    for i in range(N - 1):
        y1 = yc(i) + alto / 2; y2 = yc(i + 1) + alto / 2
        x1 = CX - ancho(i) / 2 - 12; x2 = CX - ancho(i + 1) / 2 - 12
        o.append(flecha(f'M{x1:.1f},{y1:.1f} C{x1-70:.1f},{y1:.1f} {x2-70:.1f},{y2:.1f} {x2:.1f},{y2:.1f}', ORO, 5, guiones='12 9'))
    # the four stages on the right
    for (d, h), c in [((0, 3), '#f97316'), ((4, 4), '#eab308'), ((5, 6), '#22c55e'), ((7, 12), '#6366f1')]:
        o.append(f'<rect x="1300" y="{yc(h)-4:.1f}" width="10" height="{yc(d)-yc(h)+alto+8:.1f}" rx="5" fill="{c}" fill-opacity="0.75"/>')
    # the foundations below
    for k in range(5):
        w = 230 - k * 28
        o.append(f'<rect x="{CX-w/2}" y="{yc(0)+alto+24+k*14}" width="{w}" height="6" rx="3" fill="#94a3b8" fill-opacity="{0.55-k*0.07:.2f}"/>')
    # a sun above the top step
    sy = yc(N - 1) - 46
    o.append(f'<circle cx="{CX}" cy="{sy}" r="70" fill="url(#sol)"/>')
    o.append(f'<circle cx="{CX}" cy="{sy}" r="16" fill="#fbbf24"/>')
    o.append('</svg>')
    open('/tmp/portadas/escalera-consciencia.svg', 'w').write('\n'.join(o))

amor()
escalera()
print('ok')

# Illustrated cover of «El mapa de la psique de Jung» (2026-12-18, Eugenio). Same flat style as the other project
# covers (scripts/piramides/portadas.py): flat shapes on a light gradient, 1600 × 900, no text.
# The psyche as concentric spheres, day above and night below, a golden mandala in the centre.
# Writes /tmp/portadas/mapa-jung.svg; render it to JPG/WebP with a browser (see the changelog entry).
import math, os
W, H = 1600, 900
os.makedirs('/tmp/portadas', exist_ok=True)
CX, CY = 800, 470

def anillo(r0, r1, color, op=1):
    return (f'<path d="M{CX-r1},{CY} a{r1},{r1} 0 1 0 {2*r1},0 a{r1},{r1} 0 1 0 {-2*r1},0 Z '
            f'M{CX-r0},{CY} a{r0},{r0} 0 1 0 {2*r0},0 a{r0},{r0} 0 1 0 {-2*r0},0 Z" fill="{color}" fill-opacity="{op}" fill-rule="evenodd"/>')

def punto(a, r, color, rad=22):
    x, y = CX + r * math.cos(math.radians(a)), CY + r * math.sin(math.radians(a))
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rad*1.9:.1f}" fill="{color}" fill-opacity="0.22"/>'
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rad}" fill="#ffffff" stroke="{color}" stroke-width="5"/>'
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rad*0.45:.1f}" fill="{color}"/>')

o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
     '<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7e6"/>'
     '<stop offset="0.5" stop-color="#f5f3ff"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient>'
     '<linearGradient id="luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>'
     '<stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#1e1b4b" stop-opacity="0.35"/></linearGradient>'
     '<radialGradient id="oro"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient></defs>',
     f'<rect width="{W}" height="{H}" fill="url(#bg)"/>']
# sun rays above, waves below
for k in range(13):
    a = math.radians(-180 + 15 * (k + 0.5))
    o.append(f'<path d="M{CX+420*math.cos(a):.1f},{CY+420*math.sin(a):.1f} L{CX+500*math.cos(a):.1f},{CY+500*math.sin(a):.1f}" stroke="#f59e0b" stroke-opacity="0.5" stroke-width="6" stroke-linecap="round"/>')
for k in range(3):
    y = 830 + k * 24
    o.append(f'<path d="M0,{y} C300,{y-22} 500,{y+22} 800,{y} S1300,{y-22} 1600,{y}" fill="none" stroke="#6366f1" stroke-opacity="{0.45-k*0.12:.2f}" stroke-width="5"/>')
# the spheres, from the rim to the core
o.append(anillo(345, 385, '#cbd5e1'))
o.append(anillo(270, 345, '#fcd34d'))
o.append(anillo(195, 270, '#a78bfa'))
o.append(anillo(150, 195, '#f9a8d4'))
o.append(anillo(55, 150, '#3730a3'))
o.append(f'<circle cx="{CX}" cy="{CY}" r="385" fill="url(#luz)"/>')
o.append(f'<circle cx="{CX}" cy="{CY}" r="402" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round"/>')
# stars in the deep
for a, r in [(200, 105), (245, 120), (-70, 110), (-40, 125), (115, 115), (140, 100), (20, 100), (60, 120)]:
    x, y = CX + r * math.cos(math.radians(a)), CY + r * math.sin(math.radians(a))
    s = 9
    o.append(f'<path d="M{x},{y-s} L{x+s*0.28},{y-s*0.28} L{x+s},{y} L{x+s*0.28},{y+s*0.28} L{x},{y+s} L{x-s*0.28},{y+s*0.28} L{x-s},{y} L{x-s*0.28},{y-s*0.28} Z" fill="#e0e7ff"/>')
# the mandala of the Self
o.append(f'<circle cx="{CX}" cy="{CY}" r="120" fill="url(#oro)"/>')
o.append(f'<circle cx="{CX}" cy="{CY}" r="50" fill="#1e1b4b" stroke="#fbbf24" stroke-width="4"/>')
for rot in (0, 45):
    o.append(f'<rect x="{CX-32}" y="{CY-32}" width="64" height="64" fill="none" stroke="#fbbf24" stroke-width="4" transform="rotate({rot} {CX} {CY})"/>')
o.append(f'<circle cx="{CX}" cy="{CY}" r="13" fill="#fef3c7"/>')
# the figures: persona, ego, shadow, complexes, anima, archetypes
o.append(punto(-120, 365, '#64748b'))
o.append(punto(-90, 307, '#f59e0b', 26))
o.append(punto(-146, 232, '#7c3aed'))
o.append(punto(-34, 232, '#c026d3'))
o.append(punto(90, 172, '#db2777'))
o.append(punto(180, 102, '#4f46e5', 20))
o.append('</svg>')
open('/tmp/portadas/mapa-jung.svg', 'w').write('\n'.join(o))
print('ok')

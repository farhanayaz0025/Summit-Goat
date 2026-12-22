#!/usr/bin/env python3
"""Generates the original Summit Goat SVG artwork. Every shape is drawn here from scratch."""
import os, math, random

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
INK = '#27304a'
os.makedirs(OUT_DIR, exist_ok=True)


def save(name, svg):
    with open(os.path.join(OUT_DIR, name), 'w') as f:
        f.write(svg)


def svg_wrap(w, h, body, defs='', extra=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"{extra}>'
            f'{"<defs>" + defs + "</defs>" if defs else ""}{body}</svg>\n')


class Layer:
    """Outline-first drawing: every part's ink goes down first, then every fill,
    so overlapping parts merge into one clean silhouette."""

    def __init__(self):
        self.o, self.f = [], []

    def stroke(self, d, width, color, ink=True, opacity=1):
        if ink:
            self.o.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{width + 6}" stroke-linecap="round" stroke-linejoin="round"/>')
        op = f' stroke-opacity="{opacity}"' if opacity != 1 else ''
        self.f.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"{op}/>')

    def ellipse(self, cx, cy, rx, ry, color, rot=0, ink=True):
        t = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        if ink:
            self.o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"{t} fill="{INK}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')
        self.f.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"{t} fill="{color}"/>')

    def shape(self, d, color, ink=True):
        if ink:
            self.o.append(f'<path d="{d}" fill="{INK}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')
        self.f.append(f'<path d="{d}" fill="{color}"/>')

    def add(self, s):
        self.f.append(s)

    def out(self):
        return ''.join(self.o) + ''.join(self.f)


def bez(p0, p1, p2, p3, t):
    mt = 1 - t
    x = mt**3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t**3 * p3[0]
    y = mt**3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t**3 * p3[1]
    dx = 3 * mt * mt * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
    dy = 3 * mt * mt * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
    return x, y, dx, dy


def cubic(P):
    return f'M{P[0][0]} {P[0][1]} C{P[1][0]} {P[1][1]} {P[2][0]} {P[2][1]} {P[3][0]} {P[3][1]}'


# ----------------------------------------------------------------------------- GOAT
def head_parts(L, eye='open', body='#ffffff', shade='#dce5f1', mouth='closed', blush=True):
    far_h = [(125, 41), (124, 20), (108, 8), (94, 15)]
    near_h = [(119, 42), (112, 22), (94, 14), (82, 27)]
    L.stroke(cubic(far_h), 8, '#d4bb7e')
    L.stroke(cubic(near_h), 9.5, '#eddba6')
    L.ellipse(106, 49, 11, 5, body, rot=28)
    L.ellipse(128, 52, 17, 14, body, rot=-12)
    L.stroke('M135 55 L146 61', 14, body)
    L.shape('M126 64 Q122 79 131 88 Q136 77 137 64 Z', body)
    # detail layer (drawn after every fill)
    for P in (near_h, far_h):
        for t in (0.34, 0.52, 0.7):
            x, y, dx, dy = bez(*P, t)
            n = math.hypot(dx, dy) or 1
            nx, ny = -dy / n, dx / n
            L.add(f'<path d="M{x - nx * 4.6:.1f} {y - ny * 4.6:.1f} L{x + nx * 4.6:.1f} {y + ny * 4.6:.1f}" stroke="#a88a48" stroke-width="1.6" stroke-linecap="round" fill="none"/>')
    L.add('<ellipse cx="106" cy="49" rx="6.5" ry="2.4" fill="#f4b3c0" transform="rotate(28 106 49)"/>')
    L.add(f'<path d="M122 58 Q127 62 134 60" stroke="{shade}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    if blush:
        L.add('<ellipse cx="126" cy="58" rx="4.2" ry="2.5" fill="#ffb9c6" opacity=".55"/>')
    L.add('<ellipse cx="149.4" cy="60.6" rx="4.6" ry="3.6" fill="#3a4360" transform="rotate(24 149.4 60.6)"/>')
    L.add('<ellipse cx="150.6" cy="59.4" rx="1.4" ry="1" fill="#ffffff" opacity=".7"/>')
    if mouth == 'closed':
        L.add('<path d="M138 65 Q144 68 149 65" stroke="#27304a" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
    elif mouth == 'open':
        L.add('<path d="M137 65 Q144 76 151 65 Z" fill="#6b2c3e" stroke="#27304a" stroke-width="1.6" stroke-linejoin="round"/>')
        L.add('<ellipse cx="144" cy="71" rx="3.4" ry="2.2" fill="#ff8da1"/>')
    elif mouth == 'tongue':
        L.add('<path d="M138 65 Q144 68 149 65" stroke="#27304a" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
        L.add('<path d="M141 66 Q142 76 146.5 75 Q148 70 147 66 Z" fill="#ff8da1" stroke="#27304a" stroke-width="1.2" stroke-linejoin="round"/>')
    ex, ey = 133, 49
    if eye == 'open':
        L.add(f'<circle cx="{ex}" cy="{ey}" r="3.8" fill="#1b2232"/><circle cx="{ex + 1.2}" cy="{ey - 1.3}" r="1.3" fill="#fff"/>')
        L.add(f'<path d="M127 43 Q133 40 138 44" stroke="#27304a" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
    elif eye == 'wide':
        L.add(f'<circle cx="{ex}" cy="{ey}" r="5.4" fill="#fff" stroke="#27304a" stroke-width="1.6"/><circle cx="{ex + 1}" cy="{ey}" r="2.6" fill="#1b2232"/>')
        L.add(f'<path d="M126 41 Q133 36 139 41" stroke="#27304a" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
    elif eye == 'x':
        L.add(f'<path d="M{ex - 3.6} {ey - 3.6} L{ex + 3.6} {ey + 3.6} M{ex + 3.6} {ey - 3.6} L{ex - 3.6} {ey + 3.6}" stroke="#1b2232" stroke-width="2.4" stroke-linecap="round"/>')
    elif eye == 'swirl':
        L.add(f'<circle cx="{ex}" cy="{ey}" r="5" fill="#fff" stroke="#27304a" stroke-width="1.4"/>'
              f'<path d="M{ex} {ey} m0 0 a1.3 1.3 0 1 1 1.6 1.6 a2.6 2.6 0 1 1 -3.2 -3 a4 4 0 1 1 3.6 4.8" stroke="#2f7d2a" stroke-width="1.3" fill="none" stroke-linecap="round"/>')
    elif eye == 'closed':
        L.add(f'<path d="M{ex - 4} {ey} Q{ex} {ey + 4} {ex + 4} {ey}" stroke="#1b2232" stroke-width="2.2" fill="none" stroke-linecap="round"/>')


def goat(pose):
    cfg = {
        'idle': dict(rot=0, rl=[(48, 108), (44, 128), (47, 141)], rf=[(60, 110), (60, 129), (60, 141)],
                     fl=[(100, 108), (103, 126), (103, 141)], ff=[(90, 110), (88, 126), (88, 141)], eye='open', mouth='closed'),
        'jump': dict(rot=-15, rl=[(46, 108), (28, 118), (13, 121)], rf=[(57, 110), (40, 125), (27, 131)],
                     fl=[(100, 108), (115, 116), (126, 108)], ff=[(90, 110), (104, 123), (113, 114)], eye='open', mouth='open'),
        'fall': dict(rot=13, rl=[(48, 108), (38, 127), (30, 139)], rf=[(58, 110), (52, 130), (46, 142)],
                     fl=[(100, 108), (115, 121), (125, 129)], ff=[(90, 110), (104, 124), (113, 134)], eye='wide', mouth='open'),
        'hurt': dict(rot=-7, rl=[(48, 108), (38, 127), (34, 141)], rf=[(58, 110), (52, 129), (50, 141)],
                     fl=[(100, 108), (109, 126), (114, 141)], ff=[(90, 110), (98, 128), (102, 141)], eye='x', mouth='tongue'),
        'poison': dict(rot=5, rl=[(48, 108), (40, 127), (36, 141)], rf=[(58, 110), (54, 129), (52, 141)],
                       fl=[(100, 108), (106, 126), (109, 141)], ff=[(90, 110), (96, 128), (98, 141)], eye='swirl', mouth='tongue'),
        'dead': dict(rot=0, rl=[(48, 108), (38, 127), (34, 141)], rf=[(58, 110), (52, 129), (50, 141)],
                     fl=[(100, 108), (109, 126), (114, 141)], ff=[(90, 110), (98, 128), (102, 141)], eye='x', mouth='tongue'),
    }[pose]
    if pose == 'poison':
        body, shade, shade2 = '#eaf7df', '#c4e2ac', '#a9cd8f'
    else:
        body, shade, shade2 = '#fbfdff', '#dbe4f0', '#c3cfe0'
    L = Layer()
    hoof = '#3a4360'

    def leg(pts, w, color):
        d = f'M{pts[0][0]} {pts[0][1]} L{pts[1][0]} {pts[1][1]} L{pts[2][0]} {pts[2][1]}'
        L.stroke(d, w, color)
        (x1, y1), (x2, y2) = pts[1], pts[2]
        hx, hy = x1 + 0.6 * (x2 - x1), y1 + 0.6 * (y2 - y1)
        L.add(f'<path d="M{hx:.1f} {hy:.1f} L{x2} {y2}" stroke="{hoof}" stroke-width="{w - 0.5}" stroke-linecap="round" fill="none"/>')

    leg(cfg['ff'], 10, shade2)
    leg(cfg['rf'], 10.5, shade2)
    # torso, tail
    L.shape('M37 90 Q23 82 27 68 Q37 74 43 85 Z', body)
    L.ellipse(74, 98, 42, 25, body)
    L.add('<clipPath id="tc"><ellipse cx="74" cy="98" rx="42" ry="25"/></clipPath>')
    L.add(f'<ellipse cx="74" cy="119" rx="48" ry="15" fill="{shade}" clip-path="url(#tc)"/>')
    L.add('<ellipse cx="62" cy="84" rx="26" ry="7" fill="#fff" opacity=".9" clip-path="url(#tc)"/>')
    L.add(f'<path d="M44 90 Q38 102 48 115" stroke="{shade2}" stroke-width="2" fill="none" stroke-linecap="round"/>')
    L.add(f'<path d="M104 94 l7 4 l-4 3 l7 4" stroke="{shade2}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    leg(cfg['rl'], 11, body)
    leg(cfg['fl'], 11, body)
    # neck merges into torso
    L.stroke('M98 90 L122 60', 25, body)
    head_parts(L, cfg['eye'], body, shade, cfg['mouth'])
    extra = ''
    if pose == 'poison':
        extra = ('<ellipse cx="118" cy="32" rx="2.6" ry="3.6" fill="#7fd34a" stroke="#3f8f22" stroke-width="1"/>'
                 '<ellipse cx="150" cy="42" rx="2.2" ry="3.2" fill="#7fd34a" stroke="#3f8f22" stroke-width="1"/>'
                 '<ellipse cx="94" cy="72" rx="3" ry="2.6" fill="#7fd34a" opacity=".85"/>')
    if pose in ('hurt', 'dead'):
        star = lambda cx, cy, r, c: (f'<path d="M{cx} {cy - r} L{cx + r * .3} {cy - r * .3} L{cx + r} {cy} L{cx + r * .3} {cy + r * .3} '
                                      f'L{cx} {cy + r} L{cx - r * .3} {cy + r * .3} L{cx - r} {cy} L{cx - r * .3} {cy - r * .3} Z" fill="{c}" stroke="#c88a00" stroke-width="1"/>')
        extra = star(104, 28, 7, '#ffd93b') + star(142, 26, 5.5, '#ffe36e') + star(120, 16, 4, '#fff1a8')
    g = f'<g transform="rotate({cfg["rot"]} 74 98)">{L.out()}</g>{extra}'
    return svg_wrap(160, 160, g)


# ----------------------------------------------------------------------------- LEOPARD
def leopard(frame):
    L = Layer()
    gold, shade, belly = '#f1b44c', '#d98f2d', '#fbe3a4'
    spot = '#5a3716'

    def leg(pts, w, color):
        d = 'M' + ' L'.join(f'{x} {y}' for x, y in pts)
        L.stroke(d, w, color)

    step = frame == 2
    leg([(124, 80), (126, 93), (134, 99)] if not step else [(124, 80), (120, 92), (126, 99)], 12, shade)       # far front
    leg([(64, 80), (62, 93), (70, 99)] if not step else [(64, 80), (68, 92), (76, 99)], 12, shade)             # far rear
    # tail
    tail = 'M36 62 C10 62 6 32 26 22 C34 18 43 24 39 33' if not step else 'M36 62 C14 58 10 44 22 34 C30 27 41 32 40 41'
    L.stroke(tail, 9, gold)
    L.ellipse(98, 66, 56, 23, gold)
    L.ellipse(56, 68, 26, 25, gold)
    L.ellipse(136, 64, 24, 23, gold)
    L.add('<clipPath id="lc"><ellipse cx="98" cy="66" rx="56" ry="23"/><ellipse cx="56" cy="68" rx="26" ry="25"/><ellipse cx="136" cy="64" rx="24" ry="23"/></clipPath>')
    L.add(f'<ellipse cx="98" cy="90" rx="70" ry="16" fill="{belly}" clip-path="url(#lc)"/>')
    L.add('<ellipse cx="96" cy="48" rx="46" ry="6" fill="#ffd786" opacity=".7" clip-path="url(#lc)"/>')
    # near legs
    leg([(46, 82), (40, 93), (48, 100)] if not step else [(46, 82), (50, 93), (58, 100)], 13, gold)
    leg([(140, 80), (148, 92), (158, 99)] if not step else [(140, 80), (142, 93), (150, 100)], 13, gold)
    # paws
    for px, py in ([(48, 100), (158, 99)] if not step else [(58, 100), (150, 100)]):
        L.add(f'<ellipse cx="{px}" cy="{py}" rx="8" ry="4.2" fill="#e8a23c"/>')
    # head
    L.ellipse(155, 36, 7, 7.5, gold)
    L.ellipse(173, 33, 7, 7.5, gold)
    L.ellipse(166, 50, 21, 18, gold)
    L.ellipse(183, 58, 13, 9.5, belly)
    L.add('<ellipse cx="155" cy="37" rx="3.4" ry="4" fill="#e58a96"/><ellipse cx="173" cy="34" rx="3.4" ry="4" fill="#e58a96"/>')
    # rosettes
    def rosette(cx, cy, r):
        L.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{r * .85}" fill="#e39a35" stroke="{spot}" stroke-width="2.3"/>')
        L.add(f'<circle cx="{cx}" cy="{cy}" r="{r * .3}" fill="{spot}"/>')
    for cx, cy, r in [(40, 58, 5), (60, 52, 5.5), (80, 50, 5), (100, 49, 5.5), (118, 52, 5), (136, 50, 5), (52, 74, 4.5),
                      (72, 70, 5), (92, 68, 4.6), (112, 70, 5), (130, 72, 4.4), (146, 60, 4.2)]:
        rosette(cx, cy, r)
    for cx, cy in [(158, 40), (168, 38), (175, 44), (160, 52), (150, 48), (46, 86), (64, 90), (130, 90), (150, 86), (22, 30), (30, 48)]:
        L.add(f'<circle cx="{cx}" cy="{cy}" r="2" fill="{spot}"/>')
    # face
    L.add('<ellipse cx="170" cy="46" rx="5.2" ry="3.8" fill="#e8f45c" stroke="#27304a" stroke-width="1.3" transform="rotate(8 170 46)"/>')
    L.add('<ellipse cx="171" cy="46" rx="1.3" ry="3.2" fill="#1b2232"/>')
    L.add('<path d="M160 38 L177 44" stroke="#27304a" stroke-width="2.8" stroke-linecap="round"/>')
    L.add('<path d="M191 53 L197 55 L192 59 Z" fill="#d97a8a" stroke="#27304a" stroke-width="1.4" stroke-linejoin="round"/>')
    if step:
        L.add('<path d="M175 64 Q184 80 197 64 Z" fill="#c93a52" stroke="#27304a" stroke-width="1.8" stroke-linejoin="round"/>')
        L.add('<path d="M179 64 l2.4 7 l2.8 -7 Z M190 64 l2 6 l2.8 -6 Z" fill="#fff" stroke="#27304a" stroke-width="1" stroke-linejoin="round"/>')
    else:
        L.add('<path d="M176 64 Q186 69 196 63" stroke="#27304a" stroke-width="2.2" fill="none" stroke-linecap="round"/>')
        L.add('<path d="M181 64 l2 5 l2.4 -5 Z" fill="#fff" stroke="#27304a" stroke-width="1" stroke-linejoin="round"/>')
    L.add('<path d="M184 58 L200 52 M184 61 L201 60" stroke="#27304a" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>')
    return svg_wrap(210, 112, L.out())


# ----------------------------------------------------------------------------- SCORPION
def scorpion(frame):
    L = Layer()
    body, shade, hi = '#d2592b', '#a3401d', '#f28d4c'
    up = frame == 1
    # legs
    for i, x in enumerate((30, 44, 58, 72)):
        sway = 3 if (i + frame) % 2 else -3
        L.stroke(f'M{x} 68 L{x + sway - 6} 78 L{x + sway - 9} 86', 3.6, '#8f3418')
    # tail: chain of segments curling over the back
    P = [(20, 60), (-4, 40), (22, 4), (60, 14)] if up else [(20, 60), (-2, 44), (20, 12), (52, 22)]
    pts = []
    for k in range(8):
        x, y, _, _ = bez(*P, k / 7)
        pts.append((x, y))
    for k, (x, y) in enumerate(pts):
        r = 7.6 - k * 0.45
        L.ellipse(round(x, 1), round(y, 1), round(r, 1), round(r * 0.95, 1), body)
    tx, ty = pts[-1]
    L.shape(f'M{tx - 4:.1f} {ty - 2:.1f} Q{tx + 10:.1f} {ty - 3:.1f} {tx + 15:.1f} {ty + 10:.1f} Q{tx + 6:.1f} {ty + 4:.1f} {tx - 4:.1f} {ty + 6:.1f} Z', '#3a2418')
    L.add(f'<ellipse cx="{tx + 15:.1f}" cy="{ty + 16:.1f}" rx="2.6" ry="3.6" fill="#8be34a" stroke="#3f8f22" stroke-width="1"/>')
    # body plates
    for cx, cy, rx, ry in [(26, 62, 9, 7), (40, 63, 12, 8.5), (56, 63, 14, 10), (76, 60, 17, 11.5)]:
        L.ellipse(cx, cy, rx, ry, body)
    for cx, cy, rx, ry in [(40, 59, 9, 3), (56, 58, 10, 3.4), (76, 55, 12, 3.6)]:
        L.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{hi}" opacity=".8"/>')
    for x in (33, 47, 64):
        L.add(f'<path d="M{x} 54 Q{x + 2} 63 {x} 72" stroke="{shade}" stroke-width="1.8" fill="none" stroke-linecap="round"/>')
    # claws
    L.stroke('M88 58 L100 50', 6, body)
    if up:
        L.ellipse(110, 40, 10, 6.4, body, rot=-30)
        L.ellipse(113, 56, 10, 6, body, rot=25)
    else:
        L.ellipse(112, 46, 11, 7, body, rot=-5)
        L.ellipse(112, 53, 10, 5, shade, rot=5)
    L.add('<circle cx="84" cy="53" r="2.4" fill="#1b2232"/><circle cx="90" cy="55" r="2" fill="#1b2232"/>')
    L.add('<circle cx="84.7" cy="52.2" r=".8" fill="#fff"/>')
    return svg_wrap(130, 92, L.out())


# ----------------------------------------------------------------------------- EAGLE
def eagle(frame):
    L = Layer()
    brown, dark, light = '#6d4528', '#4a2f19', '#93653a'
    cream = '#fbf8ee'
    up = frame == 1
    if up:
        wing = ('M112 76 C126 52 134 30 130 6 L122 15 L120 3 L110 16 L106 6 L97 21 L91 12 L85 29 L76 25 L75 46 '
                'C71 58 64 68 62 80 Z')
        far = ('M100 74 C108 56 112 38 106 18 L99 24 L98 12 L90 26 L86 18 L81 34 L74 32 L74 50 C70 60 64 68 62 78 Z')
        bands = ['M112 76 C108 56 104 40 100 22', 'M100 78 C96 58 92 42 88 28', 'M88 80 C84 64 80 52 77 40']
    else:
        wing = ('M112 92 C126 116 134 128 130 146 L122 138 L120 148 L110 136 L106 146 L97 132 L91 140 L85 124 L76 128 '
                'L75 106 C71 98 64 90 62 84 Z')
        far = ('M100 92 C108 108 112 120 106 134 L99 128 L98 140 L90 126 L86 134 L81 118 L74 120 L74 104 C70 98 64 90 62 86 Z')
        bands = ['M112 90 C108 108 104 122 100 134', 'M100 88 C96 106 92 120 88 128', 'M88 86 C84 100 80 112 77 120']
    # far wing, tail, legs first
    L.shape(far, dark)
    L.shape('M64 82 L18 70 Q10 84 18 99 L62 92 Z', cream)
    L.stroke('M94 100 L92 119', 6, '#f2b72d')
    L.stroke('M108 100 L113 116', 6, '#f2b72d')
    L.ellipse(98, 84, 43, 20, brown, rot=-7)
    L.stroke('M126 80 L141 66', 22, cream)
    L.ellipse(147, 62, 17, 15, cream)
    # beak
    L.shape('M158 57 Q176 54 174 71 Q170 66 163 68 Q160 64 158 62 Z', '#f6c336')
    L.shape(wing, brown)
    # details
    L.add('<ellipse cx="96" cy="92" rx="30" ry="9" fill="#8b5d36" opacity=".65" transform="rotate(-7 98 84)"/>')
    for d in bands:
        L.add(f'<path d="{d}" stroke="{dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>')
    L.add(f'<path d="M20 78 L58 84 M19 86 L58 88 M22 94 L58 92" stroke="#d9d2bb" stroke-width="1.8" stroke-linecap="round"/>')
    for x, y in ((92, 119), (113, 116)):
        L.add(f'<path d="M{x - 5} {y + 3} Q{x} {y + 8} {x + 5} {y + 3}" stroke="#4a3a14" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
    L.add('<ellipse cx="153" cy="58" rx="3.6" ry="3" fill="#ffe15a" stroke="#27304a" stroke-width="1.2"/><circle cx="154" cy="58" r="1.5" fill="#1b2232"/>')
    L.add('<path d="M146 51 L160 57" stroke="#27304a" stroke-width="2.6" stroke-linecap="round"/>')
    L.add('<path d="M166 64 Q171 63 172 68" stroke="#b78a10" stroke-width="1.4" fill="none" stroke-linecap="round"/>')
    return svg_wrap(190, 150, L.out())


# ----------------------------------------------------------------------------- BLOCKS
ROCK = ('M2 12 L148 12 L148 24 L139 37 L127 45 L117 59 L105 53 L95 69 L81 57 L69 65 L57 51 L41 47 L25 37 L11 29 L2 24 Z')
EDGE = 'stroke="#1b2644" stroke-opacity=".6" stroke-width="2.2" stroke-linejoin="round"'


def block(style):
    d = ''
    body = ''
    if style == 'grass':
        body += f'<path d="{ROCK}" fill="#8a91a3" {EDGE}/>'
        body += '<path d="M148 24 L139 37 L127 45 L117 59 L105 53 L113 40 L131 31 Z" fill="#6c7487"/>'
        body += '<path d="M2 24 L11 29 L25 37 L41 47 L36 36 L18 26 Z" fill="#a4abba"/>'
        body += '<clipPath id="sc"><rect x="0" y="0" width="150" height="33"/></clipPath>'
        body += f'<path d="{ROCK}" fill="#a2703f" clip-path="url(#sc)"/>'
        body += '<path d="M0 11 L150 11 L150 20 Q142 27 134 21 Q126 29 116 22 Q106 28 96 21 Q86 30 76 22 Q66 29 56 21 Q46 28 36 21 Q26 29 16 22 Q8 26 0 21 Z" fill="#6fcf4b" stroke="#2f7d2a" stroke-opacity=".7" stroke-width="2" stroke-linejoin="round"/>'
        body += '<path d="M2 11 L148 11 L148 15 L2 15 Z" fill="#a4eb6e"/>'
        body += '<path d="M12 11 L15 3 L18 11 Z M22 11 L24 5 L27 11 Z M124 11 L127 4 L130 11 Z M134 11 L136 6 L139 11 Z" fill="#59b83a"/>'
        body += '<circle cx="104" cy="7" r="2.6" fill="#ffd84a"/><circle cx="104" cy="7" r="1" fill="#e9a800"/><circle cx="47" cy="8" r="2.3" fill="#ff93b6"/><circle cx="47" cy="8" r=".9" fill="#fff"/>'
    elif style == 'rock':
        body += f'<path d="{ROCK}" fill="#7d8598" {EDGE}/>'
        body += '<path d="M148 24 L139 37 L127 45 L117 59 L105 53 L113 40 L131 31 Z" fill="#5d6579"/>'
        body += '<path d="M2 24 L11 29 L25 37 L41 47 L36 36 L18 26 Z" fill="#9aa2b3"/>'
        body += '<path d="M60 20 L66 34 L62 44 M96 20 L90 32 L98 46" stroke="#454d62" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        body += '<path d="M0 11 L150 11 L150 21 Q140 26 130 21 Q120 27 108 22 Q96 28 84 22 Q70 27 58 22 Q44 27 32 21 Q18 26 8 22 L0 21 Z" fill="#c7cdd9" stroke="#6d7587" stroke-opacity=".8" stroke-width="2" stroke-linejoin="round"/>'
        body += '<path d="M2 11 L148 11 L148 15 L2 15 Z" fill="#e9edf4"/>'
        body += '<path d="M20 11 L24 6 L30 11 Z M118 11 L121 7 L127 11 Z" fill="#aab2c2"/>'
    elif style == 'snow':
        body += f'<path d="{ROCK}" fill="#727a92" {EDGE}/>'
        body += '<path d="M148 24 L139 37 L127 45 L117 59 L105 53 L113 40 L131 31 Z" fill="#555d75"/>'
        body += '<path d="M2 24 L11 29 L25 37 L41 47 L36 36 L18 26 Z" fill="#8e96ad"/>'
        body += '<path d="M30 30 L33 43 L36 30 Z M70 30 L73 41 L76 30 Z M112 31 L115 44 L118 31 Z" fill="#e8f2ff"/>'
        body += '<path d="M0 11 L150 11 L150 24 Q142 33 133 25 Q126 36 116 26 Q108 31 98 24 Q88 36 78 26 Q68 33 58 25 Q48 35 38 26 Q28 31 18 24 Q8 32 0 24 Z" fill="#f7fbff" stroke="#8aa6cc" stroke-opacity=".8" stroke-width="2" stroke-linejoin="round"/>'
        body += '<path d="M6 22 Q14 28 22 23 M62 24 Q70 30 78 25 M104 23 Q112 29 120 24" stroke="#cfe0f4" stroke-width="3" fill="none" stroke-linecap="round"/>'
        body += '<path d="M10 11 Q18 4 30 11 Z M92 11 Q100 3 112 11 Z" fill="#fff"/>'
    elif style == 'ice':
        d += ('<linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f6ff"/>'
              '<stop offset=".35" stop-color="#8fdcff"/><stop offset="1" stop-color="#4aa9dc"/></linearGradient>')
        body += f'<path d="{ROCK}" fill="url(#ig)" stroke="#1f5fa0" stroke-opacity=".7" stroke-width="2.2" stroke-linejoin="round"/>'
        body += '<path d="M148 24 L139 37 L127 45 L117 59 L105 53 L113 40 L131 31 Z" fill="#3d93c9" opacity=".85"/>'
        body += '<path d="M2 24 L11 29 L25 37 L41 47 L36 36 L18 26 Z" fill="#b8ecff" opacity=".8"/>'
        body += '<path d="M0 11 L150 11 L150 19 Q140 24 130 19 Q120 25 108 20 Q96 26 84 20 Q70 25 58 20 Q44 25 32 19 Q18 24 8 20 L0 19 Z" fill="#eefbff" stroke="#6cb8e4" stroke-opacity=".9" stroke-width="2" stroke-linejoin="round"/>'
        body += '<path d="M24 28 L40 48 M60 24 L72 46 M104 26 L94 52 M126 30 L118 44" stroke="#ffffff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>'
        body += '<path d="M14 15 L40 15" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>'
        body += '<path d="M104 5 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 Z M30 6 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 Z" fill="#fff" opacity=".9"/>'
    return svg_wrap(150, 72, body, defs=d)


def block_crack():
    body = ('<path d="M72 12 L66 22 L74 30 L64 42 L70 54" stroke="#16203c" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>'
            '<path d="M74 30 L88 36 L94 48" stroke="#16203c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>'
            '<path d="M30 12 L36 22 L28 30" stroke="#16203c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>'
            '<path d="M118 12 L112 24 L120 33" stroke="#16203c" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>'
            '<path d="M60 12 L64 16 L58 18 Z M96 12 L100 17 L93 18 Z" fill="#16203c" opacity=".6"/>')
    return svg_wrap(150, 72, body)


# ----------------------------------------------------------------------------- SUMMIT
def summit():
    d = ('<linearGradient id="pk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3f7ff"/><stop offset="1" stop-color="#c3d0e6"/></linearGradient>'
         '<linearGradient id="fl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a4a"/><stop offset="1" stop-color="#d93a3a"/></linearGradient>')
    b = ''
    b += '<path d="M40 198 L126 26 L214 198 Z" fill="url(#pk)" stroke="#1b2644" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"/>'
    b += '<path d="M126 26 L214 198 L126 198 Z" fill="#a9b9d4" opacity=".75"/>'
    b += '<path d="M126 26 L96 88 L108 82 L118 100 L127 84 L137 102 L147 84 L158 94 L164 88 Z" fill="#ffffff" stroke="#8aa6cc" stroke-opacity=".7" stroke-width="1.6" stroke-linejoin="round"/>'
    b += '<path d="M126 26 L127 84 M96 120 L112 150 M150 118 L170 160" stroke="#8ea3c4" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>'
    plat = 'M6 196 L254 196 L254 212 L244 224 L222 242 L198 258 L174 248 L152 272 L128 252 L104 264 L82 242 L54 234 L28 222 L12 212 Z'
    b += f'<path d="{plat}" fill="#6c7590" stroke="#1b2644" stroke-opacity=".6" stroke-width="2.4" stroke-linejoin="round"/>'
    b += '<path d="M254 212 L244 224 L222 242 L198 258 L174 248 L196 226 L236 214 Z" fill="#4f5873"/>'
    b += '<path d="M6 212 L12 212 L28 222 L54 234 L82 242 L62 224 L34 214 Z" fill="#8791ab"/>'
    b += '<path d="M4 196 L256 196 L256 214 Q244 224 232 215 Q220 228 206 216 Q192 226 178 215 Q164 230 150 216 Q136 226 122 215 Q108 230 94 216 Q80 226 66 215 Q52 228 38 216 Q22 226 12 216 Q6 220 4 214 Z" fill="#f7fbff" stroke="#8aa6cc" stroke-opacity=".8" stroke-width="2" stroke-linejoin="round"/>'
    b += '<path d="M30 218 L33 232 L36 218 Z M120 220 L123 234 L126 220 Z M200 220 L203 232 L206 220 Z" fill="#e8f2ff"/>'
    b += '<rect x="183" y="112" width="4" height="86" rx="1.6" fill="#5a4630" stroke="#1b2644" stroke-opacity=".5" stroke-width="1"/>'
    b += '<circle cx="185" cy="111" r="4.4" fill="#ffd34d" stroke="#b78a10" stroke-width="1.2"/>'
    b += '<path d="M187 118 Q204 111 220 119 Q234 127 248 119 L248 150 Q234 158 220 150 Q204 142 187 149 Z" fill="url(#fl)" stroke="#8e1f24" stroke-width="1.6" stroke-linejoin="round"/>'
    b += '<path d="M210 143 L220 126 L230 143 Z M217 134 L220 129 L223 134 Z" fill="#fff" opacity=".95"/>'
    return svg_wrap(260, 280, b, defs=d)


# ----------------------------------------------------------------------------- BACKGROUND LAYERS
def mountains(name, W, H, peaks, base_y, tone, snow=True, forest=False, seed=1):
    rnd = random.Random(seed)
    b = ''
    all_p = []
    for (cx, hw, top) in peaks:
        all_p += [(cx, hw, top), (cx - W, hw, top), (cx + W, hw, top)]
    all_p.sort(key=lambda p: p[2], reverse=True)   # lowest first (back), tallest last? draw smaller ones first
    all_p.sort(key=lambda p: -p[1])
    for cx, hw, top in all_p:
        lx, rx = cx - hw, cx + hw
        jig = rnd.uniform(-hw * .1, hw * .1)
        ax = cx + jig
        b += f'<path d="M{lx} {base_y + 4} L{ax} {top} L{rx} {base_y + 4} Z" fill="{tone[1]}"/>'
        b += f'<path d="M{lx} {base_y + 4} L{ax} {top} L{ax + (rx - ax) * .22} {base_y + 4} Z" fill="{tone[0]}"/>'
        b += f'<path d="M{ax} {top} L{ax + (rx - ax) * .55} {base_y * .72 + top * .28} L{ax + (rx - ax) * .22} {base_y + 4} Z" fill="{tone[2]}" opacity=".55"/>'
        if snow:
            sh = (base_y - top) * 0.3
            f = sh / (base_y - top)
            sl = ax - (ax - lx) * f
            sr = ax + (rx - ax) * f
            zig = ''
            n = 5
            for k in range(n + 1):
                t = k / n
                x = sr - (sr - sl) * t
                y = top + sh + (6 if k % 2 else -4) + rnd.uniform(-3, 3)
                zig += f' L{x:.1f} {y:.1f}'
            b += f'<path d="M{ax} {top} L{sr:.1f} {top + sh:.1f}{zig} L{sl:.1f} {top + sh:.1f} Z" fill="#ffffff"/>'
    b += f'<rect x="0" y="{base_y}" width="{W}" height="{H - base_y}" fill="{tone[1]}"/>'
    if forest:
        x = 0
        while x < W:
            h = rnd.uniform(30, 54)
            w_ = h * .5
            y0 = base_y + 6
            b += f'<path d="M{x} {y0} L{x + w_ / 2} {y0 - h} L{x + w_} {y0} Z" fill="{tone[2]}"/>'
            x += rnd.uniform(9, 16)
        b += f'<rect x="0" y="{base_y + 4}" width="{W}" height="{H - base_y - 4}" fill="{tone[2]}"/>'
    return svg_wrap(W, H, b)


def cloud(variant):
    if variant == 'a':
        parts = [(60, 74, 44, 28), (110, 58, 46, 36), (156, 70, 42, 30), (92, 82, 70, 24), (146, 84, 60, 22)]
        W, H = 220, 120
    else:
        parts = [(46, 66, 32, 22), (84, 52, 38, 30), (128, 60, 34, 26), (162, 70, 28, 20), (100, 76, 66, 20)]
        W, H = 200, 110
    shade = ''.join(f'<ellipse cx="{x}" cy="{y + 6}" rx="{rx}" ry="{ry}" fill="#dfe8f6"/>' for x, y, rx, ry in parts)
    main = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#ffffff"/>' for x, y, rx, ry in parts)
    return svg_wrap(W, H, shade + main)


def warn_icon():
    b = ('<path d="M32 6 L60 54 Q62 58 57 58 L7 58 Q2 58 4 54 Z" fill="#ff7a2f" stroke="#27304a" stroke-width="4" stroke-linejoin="round"/>'
         '<path d="M32 18 L52 52 L12 52 Z" fill="#ffb02e" opacity=".55"/>'
         '<rect x="29" y="24" width="6" height="18" rx="3" fill="#27304a"/><circle cx="32" cy="48" r="3.6" fill="#27304a"/>')
    return svg_wrap(64, 64, b)


def logo():
    L = Layer()
    head_parts(L, 'open', '#ffffff', '#dce5f1', 'closed')
    L.stroke('M96 90 L124 56', 28, '#ffffff')
    head_svg = L.out()
    body = ''
    body += '<circle cx="260" cy="96" r="84" fill="#1d3a73"/>'
    body += '<circle cx="260" cy="96" r="84" fill="none" stroke="#f2e2b0" stroke-width="5"/>'
    body += '<clipPath id="em"><circle cx="260" cy="96" r="82"/></clipPath><g clip-path="url(#em)">'
    body += '<path d="M178 150 L232 62 L252 92 L270 58 L342 150 Z" fill="#8fb0e0"/>'
    body += '<path d="M232 62 L214 92 L226 88 L234 100 L244 84 L252 92 L242 74 Z" fill="#fff"/>'
    body += '<path d="M270 58 L254 86 L266 82 L274 96 L284 80 L294 88 L282 70 Z" fill="#fff"/>'
    body += '<g transform="translate(90 20) scale(1.45)">' + head_svg + '</g>'
    body += '</g>'
    body += ('<text x="260" y="208" text-anchor="middle" font-family="\'Big Shoulders Display\', \'Arial Narrow\', Impact, sans-serif" '
             'font-weight="900" font-size="56" letter-spacing="3" fill="#f7fbff" stroke="#27304a" stroke-width="9" stroke-linejoin="round" '
             'paint-order="stroke" textLength="440" lengthAdjust="spacingAndGlyphs">SUMMIT GOAT</text>')
    return svg_wrap(520, 224, body)


def favicon():
    L = Layer()
    head_parts(L, 'open', '#ffffff', '#dce5f1', 'closed', blush=False)
    L.stroke('M96 90 L124 56', 28, '#ffffff')
    body = ('<rect width="64" height="64" rx="14" fill="#1d3a73"/>'
            '<path d="M4 60 L22 30 L30 42 L40 22 L60 60 Z" fill="#6f95d6"/>'
            '<g transform="translate(-40.5 1.6) scale(.62)">' + L.out() + '</g>')
    return svg_wrap(64, 64, body)


if __name__ == '__main__':
    for p in ('idle', 'jump', 'fall', 'hurt', 'poison', 'dead'):
        save(f'goat_{p}.svg', goat(p))
    save('leopard_1.svg', leopard(1)); save('leopard_2.svg', leopard(2))
    save('scorpion_1.svg', scorpion(1)); save('scorpion_2.svg', scorpion(2))
    save('eagle_1.svg', eagle(1)); save('eagle_2.svg', eagle(2))
    for s in ('grass', 'rock', 'snow', 'ice'):
        save(f'block_{s}.svg', block(s))
    save('block_crack.svg', block_crack())
    save('summit.svg', summit())
    save('mountains_far.svg', mountains('far', 1080, 340, [(90, 110, 150), (300, 150, 70), (560, 120, 120), (790, 160, 60), (990, 100, 130)],
                                         300, ('#f4f7fd', '#dfe6f3', '#b9c6dc'), True, False, 3))
    save('mountains_near.svg', mountains('near', 1080, 300, [(160, 150, 110), (420, 130, 150), (700, 170, 90), (930, 110, 140)],
                                          240, ('#e9eef6', '#c9d4e4', '#93a6a0'), True, True, 7))
    save('cloud_a.svg', cloud('a')); save('cloud_b.svg', cloud('b'))
    save('warn.svg', warn_icon())
    save('logo.svg', logo())
    save('favicon.svg', favicon())
    print('ok', len(os.listdir(OUT_DIR)), 'files')

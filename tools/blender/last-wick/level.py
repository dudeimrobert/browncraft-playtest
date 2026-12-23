"""Last Wick Refuge. Every dimension that touches play matches assets/last-wick.js."""
from wicklib import *
Y = .9  # refuge floor
FLUES = [-5, -3.5, -2, 3, 4.5, 6]
BRICK = [0x6e4a3c, 0x7d5644, 0x92664e, 0x5d4036, 0x87583f, 0x8a6e58, 0x6b5a50, 0x9c7552]
KRAFT, KRAFTD, WOOD, WOODD, CHAR = 0xb08a5f, 0x7f6042, 0x7a5c44, 0x54402f, 0x2b2422
IRON, BRASS, ASH, CREAM, WAX = 0x5b5d5a, 0xc8934a, 0xb7aa9c, 0xeadcc0, 0xf0dfb8
SAGE, RUST, CLAY, SOOT = 0x8a9678, 0x9c4f2c, 0xb08360, 0x3b302c
clamp = lambda v, a=0, b=1: max(a, min(b, v))
def soot(v):      # heat stains climb from every flue, and sit under the caps
    k = 1.0
    if v[2] < -2.4:
        for x in FLUES:
            dx = v[0] - x; dy = v[1] - .72; k *= 1 - .62 * math.exp(-(dx * dx) / .5 - (max(0, dy) / 1.7) ** 2 - (max(0, -dy) / .5) ** 2)
    return np.array([k, k ** 1.12, k ** 1.2])
def scorch(v):
    k = 1.0
    for x in FLUES: k *= 1 - .55 * math.exp(-((v[0] - x) / .42) ** 2) * clamp(1 - (v[2] + 3) / 5.4)
    return np.array([k, k, k])

def bricks(o, x0, x1, z, y0, y1, holes=(), cw=.98, rh=.42, depth=.5, bow=0.0, tint=BRICK):
    """Laid courses with leaning, chipped and missing bricks. Faces +z."""
    row = 0; y = y0
    while y < y1 - .1:
        x = x0 - (R.uniform(.35, .6) if row % 2 else 0); h = rh * R.uniform(.94, 1.04)
        while x < x1 - .06:
            w = cw * R.uniform(.72, 1.12); l, r = max(x, x0), min(x + w - .045, x1); c = (l + r) / 2; cy = y + h / 2; x += w
            if r - l < .12: continue
            if any((c - hx) ** 2 + (cy - hy) ** 2 < hr * hr for hx, hy, hr in holes): continue
            proud = R.choice([0, 0, 0, .02, .05, -.03]); lean = R.uniform(-.018, .018)
            o.add(rbox(r - l, h - .04, depth, .035, .012, drop=((2, -1),)), R.choice(tint), (c, cy, z - depth / 2 + proud + bow * math.sin((c - x0) / (x1 - x0) * math.pi)), (0, 0, lean), vary=.11, shade=soot)
        y += h; row += 1
def rivets(o, pts, r=.035, tint=BRASS, axis='z'):
    for p in pts: o.add(lathe([(r, 0), (r * .8, r * .55), (r * .3, r * .8)], 6), tint, p, (math.pi / 2, 0, 0) if axis == 'z' else (0, 0, -math.pi / 2) if axis == 'x' else (0, 0, 0))
def lantern(o, g, x, y, z, s=1.0, glass=False):
    """Brass cup, drip pan and bent wire cage. The flame itself is placed by the game."""
    o.add(lathe([(.05, -.1), (.19, -.07), (.24, .0), (.225, .035), (.1, .02), (.09, .06), (.05, .07)], 12), BRASS, (x, y, z), scale=s)
    for i in range(4):
        a = TAU * i / 4 + .4; o.add(tube([(math.cos(a) * .2, .0, math.sin(a) * .2), (math.cos(a) * .27, .35, math.sin(a) * .27), (math.cos(a) * .2, .72, math.sin(a) * .2), (0, .92, 0)], .013, 4), IRON, (x, y, z), scale=s)
    o.add(lathe([(.17, .86), (.09, .97), (.02, 1.02)], 8, False), IRON, (x, y, z), scale=s); o.add(torus(.05, .012, 8, 4), IRON, (x, y + 1.07 * s, z), scale=s)
def shroom(o, x, y, z, h, r, tint=0x7d3020, stem=0xa8917a, lean=.12, seed=0, gill=True):
    gill = gill and r > .7; seg = 16 if r > .7 else 11
    a = R.random() * TAU; top = np.array([math.cos(a) * lean * h, h, math.sin(a) * lean * h]); b = np.array([x, y, z])
    o.add(tube([(0, -.05 * h, 0), (top * .35 + np.array([0, .02, 0])), top * .75, top], [r * .3, r * .2, r * .17, r * .2], 8, False), stem, b, vary=.1)
    prof = [(r * .16, -.02 * r), (r * .8, -.1 * r), (r * .99, -.13 * r), (r * 1.02, -.02 * r), (r * .9, .26 * r), (r * .6, .5 * r), (r * .25, .62 * r), (r * .02, .65 * r)]
    t = srgb(tint); prof = [(p, q + (.05 * r * math.sin(k * 2.2 + seed) if 0 < k < 7 else 0)) for k, (p, q) in enumerate(prof)]; o.add(lathe(prof, seg, True, .06, seed=seed), t, b + top, (math.sin(a) * lean * .8, 0, -math.cos(a) * lean * .8), vary=.12, shade=lambda v: np.ones(3) * (.42 + .78 * clamp((v[1] - (b + top)[1] + .12 * r) / (.6 * r))))
    if gill:
        for i in range(14): g = TAU * i / 14; o.add(rbox(r * .66, r * .06, .012, .002), 0xc98a4e, b + top + np.array([math.cos(g) * r * .5, -.105 * r, math.sin(g) * r * .5]), (0, -g, 0))
    for i in range(7 if r > .7 else 3): g = R.random() * TAU; q = R.uniform(.25, .8); o.add(lathe([(r * .1, 0), (r * .07, r * .035), (.001, r * .04)], 6), (srgb(tint) * 1.5 + .02), b + top + np.array([math.cos(g) * r * q, r * (.64 - .46 * q ** 2.4), math.sin(g) * r * q]))
def rope(o, a, b, r=.018, sag=.1, tint=0x9a7c55, n=8):
    a, b = np.array(a, float), np.array(b, float); o.add(tube([a + (b - a) * t + np.array([0, -4 * sag * t * (1 - t), 0]) for t in np.linspace(0, 1, n + 1)], r, 5), tint)
def chain(o, a, b, link=.11):
    a, b = np.array(a, float), np.array(b, float); n = max(1, int(np.linalg.norm(b - a) / link / 1.25))
    for i in range(n): o.add(torus(link * .5, link * .13, 8, 4), IRON, a + (b - a) * (i + .5) / n, (0, (i % 2) * math.pi / 2, 0))

def ground():
    C = '01 Ground'
    rects = {'Landing': (-21, -12, 4, 15, 0), 'Yard': (-19, -6, -5, 4, 0), 'LaneA': (-6, -1, -3, 3, 0), 'Lee': (-1, 2, -3, 3, 0), 'LaneB': (2, 7, -3, 3, 0), 'Refuge': (10, 20, -9, 4, Y), 'Road': (-12, 19, 9, 13, 0)}
    # Torn strata. Each layer is a separate sheet with its own edge, like stacked board.
    st = Obj('Strata_layers', 'M_card', C, uv=.55)
    for i, (n, (a, b, c, d, y)) in enumerate(rects.items()):
        top = -.05 - i * .004
        for k in range(8):
            h = .4 + (k % 3) * .11; g = [.03, .1, .06, .2, .14, .32, .24, .42][k]
            st.add(slab(torn(a, b, c, d, .42, .1 + .03 * k, g, .5, i * 3 + k), h, .012), R.choice([0x80543f, 0x6b4637, 0x926649, 0x5a3b31, 0xa1744f]), (0, y + top, 0), shade=lambda v, y=y: np.ones(3) * clamp(1.05 + (v[1] - y) * .17, .35, 1)); top -= h * .86
    steps = [(7, 10)]
    for i in range(6):   # broad treads up to the refuge. The walk line follows their mean height
        x = 7 + i * .5; st.add(slab(torn(x, 10.1, -3, 3, .35, .05, .02, .16, i), .5, .01), [0xa87a56, 0x966a4a][i % 2], (0, Y * (x + .25 - 7) / 3 - .012, 0))
    for i in range(6): z = 9 - i * .84; st.add(slab(torn(15, 19, 3.9, z, .35, .05, .02, .16, i + 9), .5, .01), [0xa07352, 0x8d6447][i % 2], (0, Y * (9 - z + .42) / 5 - .012, 0))
    base = Obj('Ground_bed', 'M_ground', C, uv=.33)
    for n, (a, b, c, d, y) in rects.items(): base.add(slab(torn(a, b, c, d, .5, .05, -.02, .45), .1), 0x5b4a41 if 'Lane' not in n else 0x2a211f, (0, y - .034 + (.004 if n == 'Road' else 0), 0), vary=0)
    # Yard and landing pavers: hand cut, no two alike, with ash packed between.
    pv = Obj('Pavers_yard', 'M_brick', C, uv=.8)
    def pave(a, b, c, d, y, tints, w=1.25, dd=.82, skip=.05, sh=None, o=pv):
        z = c + .06; row = 0
        while z < d - .12:
            h = dd * R.uniform(.82, 1.1); x = a + .06 - (R.uniform(.2, .7) if row % 2 else 0)
            while x < b - .1:
                q = w * R.uniform(.62, 1.2); l, r = max(x, a + .05), min(x + q - .06, b - .05); x += q
                if r - l < .16 or R.random() < skip: continue
                hh = min(h - .06, d - .05 - z)
                if hh < .12: continue
                o.add(rbox(r - l, .09, hh, .022, .012, drop=((1, -1),)), R.choice(tints), ((l + r) / 2, y - .036 + R.uniform(-.006, .008), z + hh / 2), (R.uniform(-.006, .006), R.uniform(-.02, .02), R.uniform(-.006, .006)), vary=.1, shade=sh)
            z += h; row += 1
    heat = lambda v: np.ones(3) * (1 - .4 * math.exp(-((v[0] + 6) / 1.6) ** 2)) * (1 - .25 * math.exp(-((v[2] + 4.6) / .8) ** 2))
    pave(-19, -6, -5, 4, 0, [0x8a6e5c, 0x7b6252, 0x967a66, 0x6f594b], sh=heat); pave(-21, -12, 4.02, 15, 0, [0x7d6a5d, 0x6d5c51, 0x887467], 1.4, 1.0, .09)
    pave(-1, 2, -3, 3, 0, [0xb28460, 0xa07352, 0xbd9270], .95, .7, .02, scorch)
    # The refuge is boarded. Warm, swept, mended.
    dk = Obj('Deck_refuge', 'M_wood', C, uv=.5); x = 10.02; i = 0
    while x < 19.95:
        w = min(R.uniform(.36, .5), 19.98 - x); z = -8.98 - (R.uniform(0, 1.6))
        while z < 3.95:
            L = R.uniform(2.3, 4.4); a, b = max(z, -8.98), min(z + L - .035, 3.97); z += L
            if b - a < .2: continue
            dk.add(rbox(w - .03, .08, b - a, .014, .006, drop=((1, -1),)), R.choice([0xb79468, 0xa88559, 0xc3a176, 0x9b7a52, 0xb48f66]), (x + w / 2, Y - .036 + R.uniform(-.004, .005), (a + b) / 2), (0, 0, R.uniform(-.008, .008)), vary=.09, uvr=True)
            for e in (a + .12, b - .12): dk.add(lathe([(.02, 0), (.012, .01)], 5), 0x43362d, (x + w / 2 + R.uniform(-.05, .05), Y + .004, e))
        x += w
    for (px, pz, pw, pd, t) in [(12.4, -1.4, 1.5, 1.05, KRAFT), (17.9, -.6, 1.2, 1.5, SAGE), (14.2, 1.9, 1.7, .8, 0x9d6b48)]:   # nailed patches
        dk.add(slab(torn(-pw / 2, pw / 2, -pd / 2, pd / 2, .3, .04, 0, .06), .02), t, (px, Y + .02, pz), (0, R.uniform(-.2, .2), 0)); rivets(dk, [(px + sx * pw * .4, Y + .02, pz + sz * pd * .38) for sx in (-1, 1) for sz in (-1, 1)], .022, 0x4a3c31, 'y')
    # Lanes are cast plates. Grooves run with the blast so danger reads without colour.
    pl = Obj('Lane_plates', 'M_iron', C, uv=.6)
    for a, b in ((-6, -1), (2, 7)):
        for i in range(4):
            for k in range(3):
                x = a + (i + .5) * 1.25; z = -2 + k * 2; pl.add(rbox(1.19, .09, 1.94, .03, .008, drop=((1, -1),)), R.choice([0x4d4643, 0x443e3c, 0x57504b]), (x, -.036 + R.uniform(-.004, .004), z), shade=scorch, vary=.08)
                for g in range(4): pl.add(rbox(.055, .016, 1.5, .006), 0x2c2726, (x - .42 + g * .28, .012, z), shade=scorch)
                rivets(pl, [(x + sx * .52, .008, z + sz * .87) for sx in (-1, 1) for sz in (-1, 1)], .03, 0x75675c, 'y')
        for x in (a - .03, b + .03): pl.add(rbox(.14, .05, 5.9, .015, .006), 0x7a6047, (x, .005, 0))
    ck = Obj('Chalk_marks', 'M_plain', C, ao=False)
    def stroke(a, b, w=.08):
        n = max(2, int(math.dist(a, b) / .17)); y = lambda x, z: .021 if x < 7 else .021 + Y * clamp((x - 7) / 3)
        for i in range(n):
            if R.random() < .07: continue
            p = [a[k] + (b[k] - a[k]) * (i + .5) / n + R.uniform(-.012, .012) for k in (0, 1)]; L = math.dist(a, b) / n * R.uniform(.8, 1.08); ang = -math.atan2(b[1] - a[1], b[0] - a[0])
            ck.add(slab([(-L / 2, -w * R.uniform(.3, .55)), (L / 2, -w * R.uniform(.3, .55)), (L / 2, w * R.uniform(.3, .55)), (-L / 2, w * R.uniform(.3, .55))], .008), CREAM, (p[0], y(*p) + .012, p[1]), (0, ang, 0), vary=.14)
    for x in (-6.18, -.82, 1.82, 7.2):
        for i in range(6): stroke((x, -2.75 + i * .98), (x, -2.2 + i * .98))
    for i, z in enumerate((-4, -3.1, -2.1)):   # where the tray used to sit, three times over
        x = -9.05 - i * .12; w = .05 + i * .012
        for a, b in (((x - .5, z - .3), (x + .5, z - .3)), ((x + .5, z - .3), (x + .5, z + .3)), ((x + .5, z + .3), (x - .5, z + .3)), ((x - .5, z + .3), (x - .5, z - .3))): stroke(a, b, w)
    # The cinder road: two worn ruts, sleepers, and a cart rail nobody has used in years.
    rd = Obj('Road_sleepers', 'M_wood', C, uv=.6); rl = Obj('Road_rails', 'M_iron', C)
    for i in range(34):
        x = -11.4 + i * .9
        if x < 18.8 and R.random() > .08: rd.add(rbox(.26, .06, 2.5 + R.uniform(-.25, .25), .02, .015, drop=((1, -1),)), R.choice([0x5d4a3c, 0x6b5644, 0x50402f]), (x, .002, 11 + R.uniform(-.08, .08)), (0, R.uniform(-.05, .05), 0), uvr=True, vary=.14)
    for z in (10.2, 11.8):
        for i in range(10): rl.add(rbox(2.98, .045, .075, .012, .004), 0x7a5a48, (-10.3 + i * 3.02, .03, z + R.uniform(-.015, .015)), (0, R.uniform(-.006, .006), 0), vary=.12)
    gr = Obj('Loose_cinders', 'M_brick', C)
    spots = [(-21, -12, 4, 15, 0, 60), (-19, -6.5, -4.4, 4, 0, 46), (-12, 19, 9, 13, 0, 110), (10.3, 19.7, -6, 3.8, Y, 16)]
    for a, b, c, d, y, n in spots:
        for _ in range(n):
            x, z = R.uniform(a + .2, b - .2), R.uniform(c + .2, d - .2)
            if R.random() < .7: z = c + .35 + abs(R.gauss(0, .3)) if R.random() < .5 else d - .35 - abs(R.gauss(0, .3))
            s = R.uniform(.03, .1); gr.add(blob(s, s * .5, s * R.uniform(.7, 1.2), .3, _, 1), R.choice([0x4b3c35, 0x6b5247, 0x86685a, 0x3a2f2b]), (x, y + s * .22, clamp(z, c + .1, d - .1)))

def furnace():
    C = '02 Furnace wall'; w = Obj('Wall_bricks', 'M_brick', C); ir = Obj('Wall_iron', 'M_iron', C); cp = Obj('Wall_caps', 'M_card', C, uv=.7); wd = Obj('Wall_timber', 'M_wood', C)
    bk = Obj('Wall_backing', 'M_brick', C, uv=.5); bk.add(rbox(13.4, 3.4, 1.2, .1), 0x35251f, (-12.75, 1.55, -5.72)); bk.add(rbox(14.6, 3.9, 1.4, .1), 0x35251f, (.75, 1.75, -4.42), shade=soot)
    bricks(w, -19.4, -6.62, -4.55, -.05, 3.15, [(-11, .95, .9), (-16.3, 2.35, .42)], bow=.0)
    bricks(w, -6.0, 8.02, -3.2, -.05, 3.6, [(x, .72, .68) for x in FLUES] + [(.5, 1.0, 1.0)])
    bricks(w, 7.98, 8.1, -3.2, -.05, 3.6)
    for z0, z1, x, sgn in ((-5.3, -3.25, -6.36, 1), (-4.6, -3.25, 8.1, 1)):   # return faces
        o = Obj(f'Wall_return_{int(x)}', 'M_brick', C); y = -.05; row = 0
        while y < 3.5:
            z = z0 + (0 if row % 2 else -.3)
            while z < z1: q = R.uniform(.6, .95); l, r = max(z, z0), min(z + q - .04, z1); z += q; r - l > .1 and o.add(rbox(.5, .38, r - l, .035, .012), R.choice(BRICK), (x - .2, y + .2, (l + r) / 2), vary=.1)
            y += .42; row += 1
    # Arches. Wedge stones lean on each other around every mouth.
    ar = Obj('Flue_arches', 'M_brick', C)
    for x in FLUES:
        for i in range(11):
            a = TAU * i / 11 + .28; ar.add(rbox(.36, .27, .42, .04, .012), R.choice([0x9a6248, 0x87523c, 0xa56d4f]), (x + math.cos(a) * .66, .72 + math.sin(a) * .66, -3.22 + R.uniform(-.015, .03)), (0, 0, a + math.pi / 2), vary=.1, shade=lambda v: soot(v) ** .6)
        ir.add(lathe([(.47, -.42), (.47, .1), (.53, .14), (.53, .2), (.44, .2), (.42, -.42)], 20, False), 0x625852, (x, .72, -3.12), (math.pi / 2, 0, 0)); rivets(ir, [(x + math.cos(a) * .485, .72 + math.sin(a) * .485, -2.92) for a in np.arange(8) * TAU / 8 + .2], .03)
        ir.add(lathe([(0, 0), (.44, 0)], 20, False), 0x120c0a, (x, .72, -3.42), (math.pi / 2, 0, 0), vary=0)
        for s in (-1, 1): ir.add(tube([(x + s * .2, .3, -3.02), (x + s * .2, 1.14, -3.02)], .022, 5), 0x4a403b)
    # Buttresses, straps, coping boards.
    for x, z, h in ((-19.1, -4.35, 3.3), (-14.0, -4.4, 3.3), (-6.36, -3.05, 3.7), (7.72, -2.98, 3.75)):
        for i in range(int(h / .46)): t = 1 - i * .035; w.add(rbox(.78 * t, .43, .62 * t, .045, .015), R.choice(BRICK), (x + R.uniform(-.015, .015), .2 + i * .455, z - .12), (0, R.uniform(-.03, .03), 0), vary=.1)
        cp.add(rbox(1.0, .16, .92, .03, .02), KRAFTD, (x, .2 + int(h / .46) * .455, z - .12), (0, R.uniform(-.05, .05), 0))
    for a, b, z, y in ((-18.6, -14.5, -4.47, 2.62), (-13.6, -6.9, -4.47, 2.62), (-5.8, 7.2, -3.1, 3.12)):
        ir.add(rbox(b - a, .13, .05, .012, .004), 0x5f4a3e, ((a + b) / 2, y, z)); rivets(ir, [(a + .3 + i * .62, y, z + .025) for i in range(int((b - a - .4) / .62) + 1)], .032)
    x = -19.6
    while x < 8.3:
        L = R.uniform(1.0, 1.7); lo = x < -6.7; cp.add(rbox(L - .05, .2, 1.55 if lo else 1.75, .04, .03), R.choice([KRAFTD, 0x8d6b48, 0x6e533b, 0x9a7650]), (x + L / 2, (3.3 if lo else 3.74) + R.uniform(-.02, .05), -5.05 if lo else -3.86), (R.uniform(-.02, .02), R.uniform(-.03, .03), R.uniform(-.03, .03)), vary=.1)
        if R.random() < .3: cp.add(blob(.2, .14, .2, .25, x), R.choice(BRICK), (x + L / 2, 3.52 if lo else 3.95, -4.6 if lo else -3.4))
        x += L
    # One header pipe ties the vent to all six mouths. Follow it and the vent looks like the answer.
    pi = Obj('Header_pipe', 'M_iron', C); y = 1.98
    pi.add(tube([(-10.2, 1.7, -4.3), (-9.9, 1.98, -4.28), (-7.4, y, -4.28), (-6.95, y + .05, -4.1), (-6.9, y + .1, -3.0), (-6.5, y + .1, -2.72)], .13, 10), 0x7d5a45); pi.add(tube([(-6.5, y + .1, -2.72), (7.2, y + .1, -2.96), (7.45, y + .1, -3.2)], .13, 10), 0x7d5a45)
    for x in FLUES:
        z = -2.74 - (x + 6.5) * .0172; pi.add(tube([(x, y + .1, z), (x, y - .25, z), (x, 1.36, -2.96)], .075, 8), 0x8b6650); pi.add(cyl(.12, .08, 10), BRASS, (x, 1.5, -2.9)); pi.add(torus(.18, .035, 14, 6), 0x9b7049, (x, y + .1, z), (0, math.pi / 2, 0))
    for x in (-9, -7.9, -4.25, -.95, 1.95, 5.25): z = -4.28 if x < -7 else -2.74 - (x + 6.5) * .0172; pi.add(torus(.17, .03, 12, 5), IRON, (x, y + (.1 if x > -7 else 0), z), (0, math.pi / 2, 0)); pi.add(rbox(.07, .09, .5, .01), IRON, (x, y + (.24 if x > -7 else .14), z - .22))
    # A crack where the wall has failed, stuffed with rag and clay.
    w.add(blob(.3, .22, .12, .25, 5), CLAY, (-16.35, 2.42, -4.6)); w.add(blob(.2, .16, .12, .3, 6), 0xa3846a, (-16.05, 2.2, -4.58)); Obj('Wall_crack_glow', 'M_glow', C, ao=False).add(slab([(-.3, 0), (-.05, .05), (.32, .02), (.1, -.05)], .02), 0xb8420f, (-16.3, 2.4, -4.78), (math.pi / 2, 0, .3))
    # Draught lamps on forged brackets.
    lm = Obj('Draught_lamps', 'M_iron', C)
    for i in range(4):
        x = -17.5 + i * 1.4; lm.add(tube([(x, 1.05, -4.5), (x, 1.02, -4.25), (x, 1.15, -4.02), (x, 1.38, -3.95)], .035, 7), IRON); lm.add(tube([(x, 1.6, -4.5), (x, 1.42, -4.3), (x, 1.2, -4.1)], .022, 5), IRON); lm.add(rbox(.2, .75, .04, .012), 0x4b4a47, (x, 1.32, -4.5)); rivets(lm, [(x, 1.05, -4.47), (x, 1.6, -4.47)], .028)
        lm.add(lathe([(.04, -.08), (.17, -.06), (.23, 0), (.215, .03), (.09, .02), (.075, .06), (.04, .065)], 12), BRASS, (x, 1.44, -3.95)); lm.add(lathe([(.045, 0), (.05, .05), (.02, .07)], 6), WAX, (x, 1.46, -3.95))
        lm.add(rbox(.42, .42, .02, .02, .01), 0x9b7a4d, (x, 1.98, -4.46), (0, 0, math.pi / 4))
    for x, y, z in ((-6.45, 1.85, -2.62), (.5, 2.72, -2.3), (8.1, 2.25, -2.62)): lantern(lm, None, x, y, z); lm.add(tube([(x, y + 1.13, z), (x, y + 1.34, z - .08), (x, y + 1.3, z - .5), (x, y + 1.0, z - .75)], .03, 6), IRON)
    # Tools and keeper's clutter hung along the yard wall.
    for i, x in enumerate((-9.75, -9.35, -8.95)):
        wd.add(tube([(x, 2.3, -4.42), (x + .02, 1.2, -4.38)], .03, 6), WOOD); ir.add([rbox(.26, .3, .05, .02), lathe([(.02, 0), (.16, .05), (.17, .22)], 8), rbox(.36, .09, .09, .02)][i], 0x6a625c, (x + .02, 1.02, -4.38))
    wd.add(rbox(1.5, .1, .06, .02, .01), WOODD, (-9.35, 2.34, -4.46))
    rope(wd, (-18.8, 2.95, -4.3), (-14.3, 2.95, -4.3), .016, .22)
    cl = Obj('Drying_cloths', 'M_card', C, uv=1.4)
    for x, cw, h, t in ((-18.0, .55, .7, 0x9c8a72), (-17.1, .42, .5, SAGE), (-16.1, .62, .8, 0xa9805f), (-15.2, .4, .55, CREAM)):
        yt = 2.95 - 4 * .22 * ((x + 18.8) / 4.5) * (1 - (x + 18.8) / 4.5); cl.add(sheet(lambda u, v, cw=cw, h=h, x=x: ((u - .5) * cw * (1 - .12 * v), -v * h + .03 * math.sin(u * 9), .05 * math.sin(u * 8 + x) * v), 8, 5, .012), t, (x, yt, -4.28))

def lee():
    C = '03 Lee stone'; o = Obj('Lee_stone', 'M_brick', C)
    # Hewn blocks stacked by someone who meant to come back.
    for x, y, w, h, d, t in ((.5, .42, 2.05, .86, .92, 0x8c5f49), (.42, 1.2, 1.85, .74, .82, 0x9c6d52), (.6, 1.86, 1.6, .62, .74, 0x7d5341), (.46, 2.36, 1.35, .42, .66, 0x93654c)): o.add(blob(w * .56, h * .62, d * .62, .1, y * 3, 3), t, (x, y, -2.72), (0, R.uniform(-.06, .06), R.uniform(-.03, .03)), shade=lambda v: np.ones(3) * clamp(.72 + v[1] * .16, .6, 1.06))
    cp = Obj('Lee_cap', 'M_card', C); cp.add(rbox(1.95, .15, 1.06, .04, .03), KRAFTD, (.5, 2.63, -2.72), (0, .05, .02)); cp.add(rbox(1.5, .1, .85, .03, .03), KRAFT, (.46, 2.74, -2.72), (0, -.08, -.02))
    b = Obj('Lee_bench', 'M_wood', C); b.add(rbox(1.5, .09, .32, .025, .012), WOOD, (.5, .5, -2.22)); [b.add(blob(.2, .26, .15, .16, x), 0x87614c, (x, .22, -2.24)) for x in (-.05, 1.05)]
    c = Obj('Lee_marks', 'M_plain', C, ao=False)   # waiting marks, cut one breath at a time
    for g in range(3):
        for i in range(5): h = R.uniform(.16, .26); c.add(rbox(.024, h, .03, .006, .004), CREAM, (-.02 + g * .42 + i * .068, 1.32 - g * .05, -2.19 - g * .005), (0, 0, R.uniform(-.1, .1) if i < 4 else 0))
        c.add(rbox(.3, .022, .03, .006, .004), CREAM, (.1 + g * .42, 1.32 - g * .05, -2.18), (0, 0, .45)) if g < 2 else None
    k = Obj('Lee_cup', 'M_plain', C); k.add(lathe([(.06, 0), (.075, .02), (.085, .16), (.07, .16), (.06, .03)], 10), CREAM, (1.02, .545, -2.22)); k.add(torus(.045, .012, 10, 5), CREAM, (1.12, .635, -2.22))

def kilns():
    C = '04 Kilns and the long pipe'; w = Obj('Kiln_bricks', 'M_brick', C, uv=.6); ir = Obj('Kiln_iron', 'M_iron', C, uv=.6); cd = Obj('Kiln_card', 'M_card', C)
    def shape(s, t): return s * (1.0 - .1 * t) if t < .38 else s * (.962 - .62 * ((t - .38) / .62) ** 1.25)
    for x, z, s, H in ((-15.4, -11.4, 3.3, 8.2), (-5.5, -12.6, 4.5, 11.5), (5.6, -11.6, 3.7, 9.0)):
        n = int(s * 8); y = -3.2; row = 0; tot = H + 3.2
        w.add(lathe([(shape(s, k / 8) * .965, -3.2 + tot * k / 8) for k in range(9)], 24, True), 0x2f211c, (x, 0, z))
        while y < H:
            h = .62; r = shape(s, (y + 3.2) / tot); m = max(9, int(n * r / s))
            for i in range(m):
                a = TAU * (i + (row % 2) * .5) / m
                if math.sin(a) < -.35: continue
                L = TAU * r / m
                if x == -5.5 and abs(y + .3 - 5.2) < 2.05 and abs(math.cos(a) * r) < 2.05 and math.sin(a) > 0: continue
                w.add(rbox(L - .05, h - .05, .3, .05, .02, drop=((2, -1), (1, -1))), R.choice(BRICK), (x + math.cos(a) * r, y + h / 2, z + math.sin(a) * r), (0, math.pi / 2 - a, 0), vary=.13, shade=lambda v: np.ones(3) * clamp(.62 + v[1] * .06, .4, 1))
            y += h; row += 1
        for t in (.3, .52, .72): r = shape(s, t) + .2; ir.add(lathe([(r, -.11), (r + .05, -.09), (r + .05, .09), (r, .11)], 30, False), 0x6d4c3b, (x, -3.2 + tot * t, z)); rivets(ir, [(x + math.cos(a) * (r + .05), -3.2 + tot * t, z + math.sin(a) * (r + .05)) for a in np.linspace(.3, 2.84, 11)], .07)
        r = shape(s, 1); cd.add(lathe([(r + .1, H - .1), (r + .3, H + .15), (r + .22, H + .4), (r, H + .5), (r * .93, H + 1.8), (r * .98, H + 1.95), (r * 1.12, H + 2.1), (r * .8, H + 2.1)], 14, False, .02), SOOT, (x, 0, z))
        for i in range(12):   # rungs
            yy = -1 + i * .62; rr = shape(s, (yy + 3.2) / tot) + .22; a = 1.0; px, pz = x + math.cos(a) * rr, z + math.sin(a) * rr; ir.add(tube([(px - .24, yy, pz - .06), (px - .24, yy, pz + .12), (px + .24, yy, pz + .02), (px + .24, yy, pz - .16)], .03, 5), 0x7b6555)
    # The big throat, seen over the wall.
    for i in range(20):
        a = TAU * i / 20; w.add(rbox(.66, .52, 1.6, .07, .03), R.choice([0x9a6248, 0x7e4b38, 0xa56d4f]), (-5.5 + math.cos(a) * 2.12, 5.3 + math.sin(a) * 2.12, -8.1), (0, 0, a + math.pi / 2), vary=.12)
    ir.add(lathe([(1.86, 0), (1.86, 1.0), (1.96, 1.05), (1.96, 1.14), (1.78, 1.14), (1.76, 0)], 30, False), 0x4a3730, (-5.5, 5.3, -8.35), (math.pi / 2, 0, 0))
    for k, (rr, t) in enumerate(((1.8, 0x4a0f05), (1.5, 0xa02a08), (1.12, 0xe2600f), (.68, 0xffb545))):
        pts = [(math.cos(a) * rr * (1 if k == 0 else 1 + .17 * math.sin(i * 2.5 + k)), math.sin(a) * rr * (1 if k == 0 else 1 + .15 * math.cos(i * 1.7 + k * 2))) for i, a in enumerate(np.arange(26) * TAU / 26)]
        t0 = Obj(f'throat_{k}', 'M_glow', C, (-5.5, 5.3 - k * .13, -8.15 + k * .16), True, False); t0.add(slab(pts, .03), t, t0.pivot, (math.pi / 2, 0, 0), vary=0)
    # The long pipe. It leaves the big kiln and does not stop anywhere in sight.
    P = [(-4.2, 4.2, -15.4), (3, 4.7, -17), (12, 5.2, -18.2), (22, 5.8, -20.5), (34, 6.6, -25), (48, 7.4, -33), (62, 8, -43)]; ir.add(tube(P, 1.35, 18), 0x5d4539, vary=0, shade=lambda v: np.ones(3) * clamp(.55 + (v[1] - 3.4) * .16, .4, 1.05))
    for i in range(len(P) - 1):
        a, b = np.array(P[i]), np.array(P[i + 1]); L = np.linalg.norm(b - a); yaw = math.atan2(-(b - a)[2], (b - a)[0])
        for k in range(int(L / 2.6)): p = a + (b - a) * (k + .5) / int(L / 2.6); ir.add(torus(1.42, .11, 22, 5), 0x7a5a47, p, (0, yaw + math.pi / 2, 0))
        if i > 0:
            for s in (-1, 1): cd.add(rbox(.34, a[1] + 4.2, .34, .05, .04), WOODD, (a[0] + s * .8, (a[1] - 1.2 - 3.6) / 2 - .2, a[2]), (0, 0, s * .1))
            cd.add(rbox(2.9, .28, .5, .05, .03), WOOD, (a[0], a[1] - 1.5, a[2]))
    # Its casting mark: a ring, and one line leaving it. Raised metal, never explained here.
    for x, y, z, s, ry in ((10.4, 5.5, -16.55, 1.0, .13), (27.5, 6.4, -20.9, 1.15, .3)):
        ir.add(torus(.5, .085, 22, 6), BRASS, (x, y, z), (0, ry, 0), s); ir.add(rbox(1.15, .15, .12, .03), BRASS, (x + .98 * s * math.cos(ry), y, z - .98 * s * math.sin(ry)), (0, ry, 0), s)
    # Dead kilns on the horizon. Shapes only.
    far = Obj('Far_kilns', 'M_card', C, ao=False, uv=.25)
    for x, z, s, H in ((-44, -34, 5, 13), (-33, -40, 6.5, 17), (-24, -31, 4, 10), (-13, -38, 5.5, 14), (13, -36, 5, 12), (24, -42, 7, 18), (40, -50, 6, 14), (-54, -24, 4.5, 11), (60, -30, 5, 12)):
        far.add(lathe([(s * 2.1, -3.9), (s * 1.45, -3.0), (s * 1.12, -1.6)] + [(shape(s, k / 9), -4 + (H + 4) * k / 9) for k in range(2, 10)] + [(s * .4, H + .4), (s * .3, H + 2.4)], 12, False, .03), R.choice([0x3a2925, 0x44302a, 0x33241f]), (x, 0, z))

def vent():
    C = '05 Hearth vent'; o = Obj('Vent_frame', 'M_iron', C); X, Zf = -11, -4.45
    for x, y, w, h in ((X, 1.9, 2.05, .3), (X, .16, 2.05, .34), (X - .88, 1.02, .3, 1.6), (X + .88, 1.02, .3, 1.6)): o.add(rbox(w, h, .46, .05, .01), 0x55524e, (x, y, Zf), vary=.05)
    rivets(o, [(X + s * .88, .35 + i * .33, Zf + .23) for s in (-1, 1) for i in range(5)] + [(X - .6 + i * .3, 1.9, Zf + .23) for i in range(5)], .045)
    o.add(rbox(1.55, 1.3, .06, .02), 0x1a1210, (X, 1.18, Zf - .1), vary=0); o.add(rbox(2.3, .14, .72, .04, .02), 0x6a4f40, (X, 2.1, Zf + .06))
    for s in (-1, 1): o.add(tube([(X + s * 1.0, .02, Zf + .1), (X + s * 1.06, 1.0, Zf + .02), (X + s * 1.0, 2.0, Zf + .1)], .05, 6), 0x6a4f40)
    # Cast plate with the mark.
    o.add(rbox(.84, .5, .07, .03), BRASS, (X, 2.46, -4.36), (-.08, 0, .015)); o.add(torus(.13, .026, 20, 6), 0x3a2b22, (X - .1, 2.46, -4.315)); o.add(rbox(.3, .042, .035, .008), 0x3a2b22, (X + .16, 2.46, -4.315)); rivets(o, [(X + sx * .36, 2.46 + sy * .19, -4.32) for sx in (-1, 1) for sy in (-1, 1)], .028, 0x7b5a34)
    g = Obj('vent_glow', 'M_glow', C, (X, 1.18, -4.33), True, False); g.add(rbox(1.44, 1.06, .02, .005), 0xff9a3c, g.pivot, vary=0)
    for i in range(4):
        s = Obj(f'slat_{i}', 'M_iron', C, (X, .8 + i * .25, -4.24), True, False); s.add(rbox(1.46, .28, .045, .015, .003), 0x6b6560, s.pivot); s.add(tube([(-.78, 0, 0), (.78, 0, 0)], .022, 6), BRASS, s.pivot)
    wh = Obj('vent_wheel', 'M_iron', C, (X, .42, -4.05), True, False); wh.add(torus(.36, .042, 24, 7), BRASS, wh.pivot); wh.add(cyl(.09, .14, 10), 0x7b5a34, wh.pivot + np.array([0, 0, -.06]), (math.pi / 2, 0, 0))
    for i in range(5): a = TAU * i / 5; wh.add(tube([(0, 0, 0), (math.cos(a) * .2, math.sin(a) * .2, .02), (math.cos(a) * .35, math.sin(a) * .35, 0)], .026, 6), BRASS, wh.pivot)
    for i in range(7): a = .3 + i * .17; wh.add(torus(.05, .017, 8, 5), CREAM, wh.pivot + np.array([math.cos(a) * .36, math.sin(a) * .36, 0]), (math.pi / 2, 0, 0) if i % 2 else (math.pi / 2, .4, 0))   # rag-wrapped grip
    o.add(cyl(.07, .3, 10), 0x4a4643, (X, .42, -4.32), (math.pi / 2, 0, 0)); o.add(rbox(.6, .1, .5, .03), 0x4a4643, (X, .05, -4.2))

def tray():
    C = '06 Spore tray'; l = Obj('Tray_ledge', 'M_brick', C); [l.add(rbox(.5, .33, .52, .04, .015), R.choice(BRICK), (-7.9 + i * .5, .17 + k * .34, -4.3), vary=.1) for i in range(3) for k in range(2)]; Obj('Tray_ledge_plate', 'M_iron', C).add(rbox(1.66, .07, .68, .02, .01), 0x5b4a42, (-7.4, .72, -4.24))
    t = Obj('tray', 'M_card', C, (-7.4, .79, -4.22), True, False); p = t.pivot
    t.add(rbox(1.0, .06, .62, .015, .006), CLAY, p + np.array([0, .03, 0]))
    for x, z, w, d in ((0, .3, 1.08, .06), (0, -.3, 1.08, .06), (.51, 0, .06, .6), (-.51, 0, .06, .6)): t.add(rbox(w, .19, d, .018, .008), 0xa87a52, p + np.array([x, .1, z]))
    for s in (-1, 1): t.add(tube([(s * .54, .1, -.13), (s * .64, .16, -.1), (s * .64, .16, .1), (s * .54, .1, .13)], .02, 6), 0x9a7c55, p)
    t.add(slab(torn(-.47, .47, -.26, .26, .12, .008, 0, .05), .04), 0x4c3b31, p + np.array([0, .125, 0]))
    for i in range(6): t.add(blob(.12, .055, .11, .22, i, 2), ASH, p + np.array([-.31 + (i % 3) * .31, .135, -.13 if i < 3 else .13]))
    for i in range(6):
        c = Obj(f'cap_{i}', 'M_plain', C, p + np.array([-.31 + (i % 3) * .31, .17, -.13 if i < 3 else .13]), True, False); h = [.2, .15, .24, .17, .21, .14][i]; r = [.105, .08, .115, .09, .1, .075][i]
        c.add(tube([(0, 0, 0), (.01, h * .5, .008), (0, h, 0)], [.028, .02, .022], 7, False), 0xe9dcc4, c.pivot); c.add(lathe([(.01, -.01), (r * .85, -.02), (r, 0), (r * .85, r * .45), (r * .45, r * .72), (.004, r * .8)], 12, True, .03, seed=i), 0xf7edd8, c.pivot + np.array([0, h, 0]), vary=.03)

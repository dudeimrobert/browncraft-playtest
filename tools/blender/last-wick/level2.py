from level import *
def refuge():
    C = '07 Refuge'; wd = Obj('Hut_timber', 'M_wood', C); w = Obj('Hut_backwall', 'M_brick', C); rf = Obj('Hut_roof', 'M_card', C, (15.1, Y + 3, -8), True, uv=.8); ir = Obj('Hut_iron', 'M_iron', C)
    w.add(rbox(10.4, 2.75, .5, .05), 0x3b2a23, (15.1, Y + 1.35, -9.62))
    y0 = Y - .03; lit = lambda v: np.ones(3) * (1 + .22 * math.exp(-((v[0] - 15.5) / 1.6) ** 2))
    row = 0; y = y0
    while y < Y + 2.6:
        x = 9.95 - (.5 if row % 2 else 0)
        while x < 20.2:
            q = R.uniform(.7, 1.15); a, b = max(x, 9.95), min(x + q - .045, 20.2); x += q
            if b - a > .12 and not abs((a + b) / 2 - 15.5) < .95 - (.3 if y > Y + 1.4 else 0): w.add(rbox(b - a, .37, .4, .035, .012, drop=((2, -1),)), R.choice([0xa5785a, 0xb48866, 0x95694f, 0xbd9270]), ((a + b) / 2, y + .2, -9.33 + R.choice([0, 0, .02, .04])), vary=.1, shade=lit)
        y += .41; row += 1
    # Posts, braces, rafters. Bent timber, pegged and lashed.
    for x, z, h in ((10.12, -6.75, 2.62), (17.2, -6.72, 2.7), (20.02, -6.75, 2.62), (10.12, -9.05, 3.35), (20.02, -9.05, 3.35)):
        k = R.uniform(-.05, .05); wd.add(tube([(x, Y - .05, z), (x + k, Y + h * .5, z + k), (x, Y + h, z)], [.13, .105, .115], 9), WOOD, vary=.08); w.add(blob(.26, .16, .26, .15, x), 0x87614c, (x, Y + .06, z))
        if z > -7:
            for s in ((-1, 1) if x == 17.2 else (1,) if x < 15 else (-1,)): wd.add(tube([(x, Y + h - .75, z), (x + s * .35, Y + h - .3, z), (x + s * .75, Y + h - .02, z)], .06, 7), WOODD)
            for i in range(4): wd.add(torus(.135, .02, 12, 5), 0xa98a62, (x, Y + h - .2 + i * .04, z), (math.pi / 2, R.random(), 0))
    wd.add(tube([(9.7, Y + 2.66, -6.75), (12.5, Y + 2.72, -6.73), (15, Y + 2.76, -6.73), (17.6, Y + 2.71, -6.74), (20.5, Y + 2.64, -6.75)], .105, 9), WOOD)
    for i in range(7): x = 10.2 + i * 1.62; wd.add(tube([(x, Y + 3.36, -9.4), (x, Y + 3.08, -8.0), (x + .02, Y + 2.78, -6.3)], .06, 7), WOODD)
    # Roof sheets: real flutes, overlapped, patched, weighted down with stones.
    cols = [KRAFT, KRAFTD, 0xa57f56, SAGE, 0x94704c, KRAFT, 0x8a6746, 0xa57f56, 0x9c5b3d, KRAFTD]
    for i in range(10): L = 3.35 + R.uniform(-.15, .3); rf.add(corrugated(1.2, L, 6, .034), cols[i], (10.1 + i * 1.115, Y + 3.17 + (i % 2) * .045, -7.95 + (L - 3.35) / 2), (.205, R.uniform(-.02, .02), R.uniform(-.012, .012)), vary=.05)
    for x, z, a, b, t in ((12.3, -7.2, .9, .8, 0xb9a079), (17.2, -8.1, 1.0, .7, RUST), (14.1, -8.4, .7, .7, SAGE)): yy = Y + 3.28 - (z + 7.95) * .208; rf.add(slab(torn(-a / 2, a / 2, -b / 2, b / 2, .2, .03, 0, .05), .025), t, (x, yy, z), (.205, R.uniform(-.2, .2), 0)); rivets(rf, [(x + sx * a * .4, yy + .015 - sz * b * .4 * .208, z + sz * b * .4) for sx in (-1, 1) for sz in (-1, 1)], .024, 0x4a3c31, 'y')
    for x, z in ((10.9, -6.75), (13.3, -6.9), (16.1, -6.7), (18.6, -6.85), (19.7, -8.6)): s = R.uniform(.14, .2); rf.add(blob(s, s * .7, s, .2, x), R.choice(BRICK), (x, Y + 3.33 - (z + 7.95) * .208, z))
    rope(wd, (10.0, Y + 3.13, -6.5), (20.2, Y + 3.13, -6.5), .022, .05, n=14)
    # Hearth: arched mouth, iron crane, kettle, mantel, stack.
    h = Obj('Hearth_bricks', 'M_brick', C); warm = lambda v: np.ones(3) * clamp(1.15 - .5 * math.exp(-(((v[0] - 15.5) / .8) ** 2 + ((v[1] - Y - 1.5) / .5) ** 2)), .5, 1.15)
    for i in range(13): a = math.pi * i / 12; h.add(rbox(.37, .29, 1.05, .045, .015), R.choice([0xb06f4f, 0x9a5f45, 0xc07f5c]), (15.5 + math.cos(a) * 1.02, Y + .78 + math.sin(a) * .94, -8.32), (0, 0, a + math.pi / 2), vary=.1, shade=warm)
    for s in (-1, 1):
        for k in range(2): h.add(rbox(.56, .37, 1.05, .05, .015), R.choice([0xa3674b, 0x92583f]), (15.5 + s * 1.05, Y + .2 + k * .39, -8.32), vary=.1)
    for i in range(5): h.add(rbox(.62, .13, 1.62, .03, .012), R.choice([0x9d6f55, 0x86604b, 0xac7d60]), (14.26 + i * .62, Y + .065, -8.1), vary=.08)
    h.add(rbox(1.7, 1.7, .1, .03), 0x211512, (15.5, Y + .85, -8.72), vary=0)
    y = Y + 1.95; k = 0
    while y < Y + 3.9: ww = 1.7 - k * .11; [h.add(rbox(ww / 3 - .04, .34, .8 - k * .03, .04, .012), R.choice(BRICK), (15.5 + (i - 1) * ww / 3, y, -8.72), vary=.12) for i in range(3)]; y += .37; k += 1
    rf.add(lathe([(.36, 0), (.44, .1), (.38, .22), (.34, 1.3), (.42, 1.42), (.33, 1.5)], 14, False, .02), SOOT, (15.5, Y + 3.75, -8.72)); wd.add(rbox(2.7, .13, .5, .03, .015), WOODD, (15.5, Y + 1.94, -8.02))
    ir.add(tube([(14.55, Y + .15, -8.0), (14.55, Y + 1.35, -8.0), (14.75, Y + 1.52, -7.96), (15.45, Y + 1.5, -7.92)], .032, 7), IRON); chain(ir, (15.4, Y + 1.49, -7.92), (15.4, Y + 1.12, -7.92), .08)
    ir.add(lathe([(.02, 0), (.17, .02), (.25, .12), (.255, .22), (.18, .34), (.1, .37), (.1, .4), (.03, .43), (.03, .47), (.0, .48)], 16), 0x4a4a48, (15.4, Y + .66, -7.92)); ir.add(torus(.2, .018, 12, 5, math.pi), IRON, (15.4, Y + .92, -7.92)); ir.add(tube([(.22, .16, 0), (.36, .25, 0), (.4, .34, 0)], [.05, .035, .028], 7), 0x4a4a48, (15.4, Y + .66, -7.92))
    for i in range(6): a = i * 1.05; h.add(tube([(math.cos(a) * .5, 0, math.sin(a) * .22), (math.cos(a) * .1, .2, 0)], [.07, .05], 6), CHAR, (15.5, Y + .17, -8.15))
    for i in range(16): h.add(blob(.07, .05, .07, .3, i, 1), R.choice([ASH, CHAR, 0x6b2a14]), (15.5 + R.uniform(-.6, .6), Y + .16, -8.1 + R.uniform(-.25, .25)))
    pl = Obj('Hut_crockery', 'M_plain', C)
    for i, (x, r, hh, t) in enumerate(((14.45, .1, .22, CLAY), (14.72, .07, .13, CREAM), (15.05, .13, .16, SAGE), (16.05, .08, .26, RUST), (16.35, .11, .15, CREAM), (16.6, .06, .18, CLAY))): pl.add(lathe([(r * .7, 0), (r, hh * .3), (r * .95, hh * .7), (r * .6, hh * .9), (r * .7, hh), (r * .5, hh), (r * .5, hh * .5)], 12), t, (x, Y + 2.0, -7.98))
    # Nursery shelf. The gap on the top board is waiting for one more tray.
    for y, d in ((.62, .86), (1.24, .8)): wd.add(rbox(2.55, .08, d, .02, .012), WOOD, (11.5, Y + y, -8.45))
    for x in (10.32, 12.68):
        for z in (-8.12, -8.82): wd.add(tube([(x, Y, z), (x, Y + 1.72, z)], .05, 6), WOODD)
    wd.add(rbox(2.6, .08, .07, .02, .01), WOODD, (11.5, Y + 1.72, -8.12)); rf.add(corrugated(2.75, .9, 9, .02), SAGE, (11.5, Y + 1.8, -8.42), (.12, 0, 0)); nt = Obj('Nursery_trays', 'M_card', C); nc = Obj('Nursery_caps', 'M_plain', C)
    for x, y in ((10.88, 1.28), (12.12, .66), (10.88, .66)):
        b = np.array([x, Y + y, -8.36]); nt.add(rbox(1.0, .06, .6, .015), CLAY, b + (0, .03, 0)); [nt.add(rbox(ww, .17, d, .016, .008), 0xa87a52, b + (px, .09, pz)) for px, pz, ww, d in ((0, .29, 1.05, .055), (0, -.29, 1.05, .055), (.5, 0, .055, .58), (-.5, 0, .055, .58))]; nt.add(slab(torn(-.46, .46, -.25, .25, .12, .01, 0, .05), .04), 0x5a463a, b + (0, .13, 0))
        for i in range(9):
            q = b + (R.uniform(-.38, .38), .12, R.uniform(-.19, .19)); hh = R.uniform(.1, .27); r = R.uniform(.045, .1); nc.add(tube([(0, 0, 0), (.01, hh * .6, 0), (R.uniform(-.02, .02), hh, 0)], [.02, .015, .017], 6, False), 0xe9dcc4, q); nc.add(lathe([(.005, -.01), (r, 0), (r * .82, r * .5), (r * .4, r * .75), (.003, r * .82)], 10, True, .03), 0xf7edd8 if R.random() < .8 else 0xe3b98a, q + (0, hh, 0))
    # Wick maker's corner: dipping rack, wax vat, half-made candles.
    ir.add(lathe([(.3, 0), (.36, .04), (.38, .5), (.42, .53), (.42, .57), (.34, .57), (.33, .1)], 18), 0x6b5548, (10.75, Y + .16, -5.2)); [ir.add(rbox(.09, .18, .09, .015), IRON, (10.75 + math.cos(a) * .27, Y + .09, -5.2 + math.sin(a) * .27)) for a in (0, 2.1, 4.2)]; pl.add(lathe([(.0, 0), (.33, 0)], 18, False), WAX, (10.75, Y + .66, -5.2))
    for i in range(9): a = R.random() * TAU; pl.add(tube([(math.cos(a) * .41, .57, math.sin(a) * .41), (math.cos(a) * .425, .57 - R.uniform(.1, .32), math.sin(a) * .425)], [.022, .03], 6), WAX, (10.75, Y + .16, -5.2))
    for z in (-6.05, -4.45): wd.add(tube([(10.42, Y, z), (10.6, Y + 1.5, z), (10.9, Y + 1.55, z), (11.08, Y, z)], .04, 6), WOOD)
    wd.add(tube([(10.75, Y + 1.56, -6.2), (10.75, Y + 1.56, -4.3)], .035, 7), WOODD)
    for i in range(9): z = -6.0 + i * .19; L = .3 + .025 * i; r = .014 + i * .0042; pl.add(tube([(0, 0, 0), (0, -.1, 0)], .007, 4), 0x9a7c55, (10.75, Y + 1.54, z)); pl.add(tube([(0, -.08, 0), (0, -.08 - L * .5, 0), (0, -.08 - L, 0)], [r * .7, r, r * 1.15], 8), WAX, (10.75, Y + 1.54, z))
    for i in range(9): z = -5.0 + (i - 4) * .001; wd.add(tube([(10.62 + i * .03, Y + .02, -4.62), (10.6 + i * .035, Y + .3, -4.6)], .008, 4), 0xb79b70)
    for i, x in enumerate((12.95, 13.35, 13.0, 18.1)):   # bundles of raw wick drying under the eave
        z = -6.72; y = Y + 2.55; pl.add(tube([(x, y + .2, z), (x, y, z)], .008, 4), 0x9a7c55) if i != 2 else None
        if i != 2: [pl.add(tube([(0, 0, 0), (math.cos(a) * .05, -.25, math.sin(a) * .05), (math.cos(a) * .085, -.52, math.sin(a) * .085)], .012, 4), 0xdcc79c, (x, y, z)) for a in np.arange(9) * TAU / 9]; pl.add(torus(.04, .014, 8, 4), RUST, (x, y - .06, z), (math.pi / 2, 0, 0))
    # Jar of spent wick ends. Someone was counting.
    pl.add(lathe([(.14, 0), (.19, .05), (.2, .25), (.16, .33), (.17, .37), (.14, .37), (.14, .1)], 14), CLAY, (13.2, Y + .02, -8.0)); [pl.add(tube([(0, 0, 0), (R.uniform(-.09, .09), .24, R.uniform(-.07, .07))], .014, 5), CREAM, (13.2 + R.uniform(-.06, .06), Y + .24, -8.0 + R.uniform(-.06, .06))) for _ in range(12)]
    # The empty chair, still turned toward the fire.
    ch = Obj('Keeper_chair', 'M_wood', C); cx, cz = 14.35, -6.6; M = lambda x, y, z: (cx + x * .8 + z * .6, Y + y, cz + z * .8 - x * .6)
    for x, z, h1 in ((-.27, -.25, .45), (.27, -.25, .45), (-.27, .25, 1.15), (.27, .25, 1.15)): ch.add(tube([M(x, 0, z), M(x, .45, z), M(x * 1.05, h1, z * (1.25 if h1 > 1 else 1))], .035, 7), WOOD)
    for i in range(5): ch.add(rbox(.62, .04, .105, .012, .006), 0x9b7853, M(0, .47, -.24 + i * .12), (0, math.atan2(.6, .8), 0))
    for yy in (.68, .86, 1.04): ch.add(tube([M(-.28, yy, .28), M(0, yy + .02, .34), M(.28, yy, .28)], .03, 6), 0x9b7853)
    bl = Obj('Hut_cloth', 'M_card', C, uv=1.8); bl.add(sheet(lambda u, v: M((u - .5) * .6, 1.13 - .72 * abs(v - .42) * 1.7 + .015 * math.sin(u * 14), .3 + (.09 if v > .42 else -.09) + .02 * math.sin(u * 11 + v * 5)), 9, 9, .018), 0xa1543a)
    for i in range(3): bl.add(sheet(lambda u, v, i=i: M((u - .5) * .605, 1.137 - .72 * abs(.2 + i * .28 + v * .07 - .42) * 1.7 + .015 * math.sin(u * 14), .3 + (.098 if .2 + i * .28 + v * .07 > .42 else -.098)), 9, 1, .01), CREAM)
    # Bedrolls for anyone still out, a shelf of cups, one glove on a nail.
    for i, (x, t) in enumerate(((18.05, 0x7f8c74), (18.75, 0xa06a48), (19.42, 0x8f7d9a))):
        bl.add(lathe([(.0, 0), (.21, 0), (.24, .06), (.24, 1.24), (.21, 1.3), (.0, 1.3)], 14, True, .03, seed=i), t, (x, Y + .23, -8.95), (math.pi / 2, 0, 0)); bl.add(torus(.245, .02, 14, 5), CREAM, (x, Y + .23, -8.65)); bl.add(torus(.245, .02, 14, 5), CREAM, (x, Y + .23, -7.95))
        sp = [(math.cos(a) * (.02 + a * .011), math.sin(a) * (.02 + a * .011), 0) for a in np.arange(0, 17, .6)]; bl.add(tube(sp, .012, 4), 0x4b3c31, (x, Y + .23, -7.635))
    wd.add(rbox(2.3, .07, .34, .02, .01), WOOD, (18.5, Y + 1.45, -8.95)); [wd.add(tube([(x, Y + 1.12, -9.1), (x, Y + 1.42, -8.85)], .03, 5), WOODD) for x in (17.6, 19.4)]
    for i in range(6): x = 17.6 + i * .36; t = [CREAM, CREAM, CLAY, CREAM, SAGE, CREAM][i]; pl.add(lathe([(.06, 0), (.08, .02), (.09, .17), (.075, .17), (.065, .03)], 12), t, (x, Y + 1.485, -8.92)); pl.add(torus(.045, .012, 10, 5), t, (x + .1, Y + 1.58, -8.92))
    ir.add(tube([(17.3, Y + 1.72, -9.12), (17.3, Y + 1.74, -8.98)], .016, 5), IRON); gl = [(-.06, 0), (-.075, -.2), (-.12, -.28), (-.09, -.33), (-.05, -.29), (-.05, -.46), (-.02, -.46), (-.015, -.33), (.005, -.49), (.035, -.48), (.03, -.32), (.06, -.45), (.085, -.43), (.075, -.2), (.06, 0)]; bl.add(slab([(a, -b) for a, b in gl], .05, bottom=True), 0x6d4630, (17.3, Y + 1.76, -9.02), (math.pi / 2, 0, .06)); bl.add(rbox(.16, .06, .07, .015), CREAM, (17.3, Y + 1.74, -9.02))
    for i in range(6): a = i / 5; x = 16.9 + .0; ir.add(tube([(0, 0, 0), (0, -.24, 0)], .01, 4), 0xa9a49a, (19.3, Y + 2.5, -6.75 + (i - 2.5) * .1)); ir.add(blob(.05, .075, .014, .02, i, 2, False), 0xb9b2a4, (19.3, Y + 2.2, -6.75 + (i - 2.5) * .1), (0, .5 + i * .3, 0))   # spoon chime
    # Broom, bucket, bellows and boots. The small stuff that makes it a home.
    wd.add(tube([(16.95, Y + .1, -8.85), (16.85, Y + 1.7, -9.05)], .028, 6), WOOD); [wd.add(tube([(16.96, Y + .32, -8.83), (16.98 + math.cos(a) * .12, Y + .01, -8.8 + math.sin(a) * .1)], .013, 4), 0xc2a26c) for a in np.arange(12) * TAU / 12]
    for x in (14.0, 14.22): bl.add(tube([(0, 0, .13), (0, .06, .05), (0, .1, -.05)], [.055, .075, .07], 8), 0x5b4334, (x, Y + .14, -7.45)); bl.add(tube([(0, .08, -.05), (0, .34, -.06)], [.075, .085], 9), 0x5b4334, (x, Y + .14, -7.45)); bl.add(rbox(.13, .035, .34, .012), CHAR, (x, Y + .15, -7.42))
    wd.add(lathe([(.17, 0), (.2, .02), (.24, .34), (.22, .34), (.18, .05)], 12, False), 0x8d6b4b, (17.0, Y + .02, -7.6)); ir.add(torus(.225, .014, 14, 5), IRON, (17.0, Y + .1 + .1, -7.6), (math.pi / 2, 0, 0)); ir.add(torus(.24, .014, 12, 5, math.pi), IRON, (17.0, Y + .36, -7.6), (.5, .4, 0))
    # Peat stack and split wood on the south edge.
    for r in range(4):
        for i in range(6 - r): wd.add(tube([(0, 0, -.42), (0, 0, .42)], R.uniform(.1, .13), 7, True, False), R.choice([WOOD, WOODD, 0x8d6a4c]), (11.75 + i * .27 + r * .135, Y + .13 + r * .215, 3.45), (0, R.uniform(-.05, .05), R.random()), vary=.13)
    for x in (11.5, 13.35): wd.add(tube([(x, Y, 3.45), (x + (.05 if x > 12 else -.05), Y + 1.0, 3.45)], .045, 6), WOODD)
    # Rails, mended with rope.
    for a, b in (((10.1, 3.86), (14.85, 3.86)), ((20.03, -4.2), (20.03, 3.86))):
        n = 5; P = [np.array([a[0] + (b[0] - a[0]) * i / (n - 1), 0, a[1] + (b[1] - a[1]) * i / (n - 1)]) for i in range(n)]
        for p in P: hh = .92 + R.uniform(-.06, .08); wd.add(tube([(p[0], Y - .3, p[2]), (p[0] + R.uniform(-.03, .03), Y + hh, p[2])], [.075, .06], 7), WOOD, vary=.1); wd.add(lathe([(.07, 0), (.085, .03), (.05, .09)], 7, False), WOODD, (p[0], Y + hh - .01, p[2]))
        for i in range(n - 1):
            for yy in (.42, .76): q, s = P[i], P[i + 1]; wd.add(tube([(q[0], Y + yy + R.uniform(-.03, .03), q[2]), ((q[0] + s[0]) / 2, Y + yy + R.uniform(-.05, .02), (q[2] + s[2]) / 2), (s[0], Y + yy + R.uniform(-.03, .03), s[2])], .036, 6), 0x8b6a4c, vary=.1)
            for j in range(3): wd.add(torus(.072, .014, 9, 4), 0xb79b70, (P[i][0], Y + .74 + j * .028, P[i][2]), (math.pi / 2, 0, 0))

def tally():
    """The tally is not writing. It is spent wick ends on nails, one per surge, with a gap for every good breath."""
    C = '08 Hearth tally'; p = Obj('Tally_post', 'M_wood', C); p.add(tube([(19.6, Y - .05, -5.5), (19.58, Y + 1.1, -5.5), (19.6, Y + 2.35, -5.5)], [.11, .085, .08], 8), WOODD); p.add(blob(.28, .16, .28, .15, 3), 0x7b6152, (19.6, Y + .06, -5.5)); p.add(tube([(19.6, Y + 2.2, -5.5), (19.2, Y + 2.24, -5.5)], .04, 6), WOODD)
    b = Obj('tally_board', 'M_wood', C, (19.36, Y + 1.5, -5.5), True); o = b.pivot
    for i in range(5): b.add(rbox(.07, .255, 1.62 + R.uniform(-.06, .06), .02, .008), R.choice([0x9b7652, 0x8a6747, 0xa9835b]), o + (0, -.52 + i * .262, R.uniform(-.02, .02)), (R.uniform(-.012, .012), 0, 0), uvr=True)
    for z in (-.6, .6): b.add(rbox(.05, 1.36, .12, .015, .006), WOODD, o + (.055, 0, z))
    b.add(tube([(0, .66, -.6), (.0, .82, -.05), (0, .82, .05), (0, .66, .6)], .018, 5), 0xb79b70, o)
    s = Obj('tally_stubs', 'M_plain', C, tuple(o), True, False)
    for r in range(4):
        for i in range(8):
            if r < 3 and i % 3 == 2: continue        # the older rows breathe
            y = .44 - r * .3; z = -.62 + i * .177; s.add(tube([(-.03, 0, 0), (-.085, .015, 0)], .009, 4), 0x3b3430, o + (0, y, z)); L = R.uniform(.1, .19); s.add(tube([(-.075, .01, 0), (-.08, -L * .5, R.uniform(-.01, .01)), (-.075, -L, 0)], [.026, .03, .022], 7), WAX if R.random() < .7 else 0xd9b98a, o + (0, y, z)); s.add(tube([(-.075, -L, 0), (-.075, -L - .04, .008)], .008, 4), CHAR, o + (0, y, z))
    k = Obj('tally_cover', 'M_card', C, tuple(o), True, False, uv=1.4); k.add(sheet(lambda u, v: (.075 + .025 * math.sin(v * 9 + u * 3), .6 - u * 1.12, (v - .5) * 1.3), 8, 8, .012), 0x9c8a72, o); [k.add(rbox(.02, .1, .1, .01), RUST, o + (.1, .56, z)) for z in (-.55, .55)]

def road():
    C = '09 Last wick and road'; wd = Obj('Road_posts', 'M_wood', C); ir = Obj('Road_iron', 'M_iron', C); rk = Obj('Road_footings', 'M_brick', C); pl = Obj('Last_wick_stand', 'M_iron', C)
    x, z = 18.55, 2.65; rk.add(blob(.36, .22, .36, .12, 2), 0x93654c, (x, Y + .08, z)); pl.add(tube([(x, Y, z), (x + .03, Y + .75, z), (x, Y + 1.46, z)], [.085, .06, .07], 9), 0x6a4f40)
    for i in range(3): a = i * TAU / 3 + .5; pl.add(tube([(x + math.cos(a) * .3, Y + .1, z + math.sin(a) * .3), (x + math.cos(a) * .1, Y + .5, z + math.sin(a) * .1), (x, Y + .62, z)], .025, 5), IRON)
    pl.add(lathe([(.06, -.14), (.24, -.08), (.35, .02), (.36, .07), (.31, .07), (.2, .0), (.13, .02), (.12, .1), (.05, .11)], 18), BRASS, (x, Y + 1.52, z)); wx = Obj('Last_wick_wax', 'M_plain', C); wx.add(lathe([(.17, 0), (.15, .06), (.12, .07), (.115, .15), (.09, .17), (.03, .16)], 14, True, .05), WAX, (x, Y + 1.54, z)); wx.add(tube([(0, .15, 0), (.01, .22, 0)], .014, 5), CHAR, (x, Y + 1.54, z)); [wx.add(tube([(math.cos(a) * .3, .05, math.sin(a) * .3), (math.cos(a) * .36, .02, math.sin(a) * .36), (math.cos(a) * .355, -R.uniform(.08, .22), math.sin(a) * .355)], [.03, .03, .022], 6), WAX, (x, Y + 1.54, z)) for a in (.4, 1.7, 2.6, 4.4, 5.3)]
    # Two storm shutters and the counterweights that drop them.
    for name, px, py, pz, ry in (('shutter_0', 17, Y, 4.32, 0), ('shutter_1', -11.86, 0, 11, math.pi / 2)):
        s = Obj(name, 'M_wood', C, (px, py, pz), True); q = s.pivot; Rm = rot(0, ry, 0)
        for i in range(8): hh = 1.28 + R.uniform(-.08, .1); s.add(rbox(.465, hh, .085, .02, .01), R.choice([0x94704c, 0x7f6042, 0xa57f56, 0x8a6746]), q + Rm @ np.array([-1.72 + i * .49, hh / 2, 0]), (0, ry, R.uniform(-.012, .012)))
        for yy in (.32, .98): s.add(rbox(3.95, .14, .07, .015, .008), WOODD, q + Rm @ np.array([0, yy, .07]), (0, ry, R.uniform(-.01, .01)))
        s.add(rbox(3.6, .12, .05, .015, .006), 0x9d6b48, q + Rm @ np.array([0, .65, .075]), (0, ry, .175))
        for sx in (-1, 1):
            e = q + Rm @ np.array([sx * 2.08, 0, 0]); wd.add(tube([e + (0, -.3, 0), e + (.02, .8, 0), e + (0, 1.82, 0)], [.12, .1, .1], 8), WOOD); rk.add(blob(.27, .2, .27, .15, sx + pz), 0x87614c, e + (0, .05, 0)); ir.add(torus(.13, .035, 16, 6), BRASS, e + (0, 1.7, .14), (0, ry, 0)); rope(wd, e + Rm @ np.array([-sx * .14, 1.62, .1]), e + Rm @ np.array([-sx * .16, 1.2, .08]), .016, 0); chain(ir, e + Rm @ np.array([sx * .14, 1.62, .1]), e + Rm @ np.array([sx * .16, .95, .1]), .09); ir.add(cyl(.12, .3, 10), 0x55504b, e + Rm @ np.array([sx * .16, .66, .1])); ir.add(lathe([(.1, 0), (.13, .04), (.1, .08)], 8, False), WOODD, e + (0, 1.8, 0))
    for i, (x, z) in enumerate(((14.6, 9.25), (8.6, 12.75), (2.6, 9.25), (-3.4, 12.75), (-9.4, 9.25))):   # shepherd-crook lamps
        s = 1 if z < 11 else -1; wd.add(tube([(x, -.2, z - s * .22), (x + .03, .7, z - s * .2), (x, 1.35, z - s * .2)], [.085, .065, .055], 8), WOOD, vary=.1); rk.add(blob(.26, .19, .24, .16, i), R.choice(BRICK), (x, .05, z - s * .22)); ir.add(tube([(x, 1.2, z - s * .2), (x, 1.95, z - s * .24), (x, 2.28, z - s * .1), (x, 2.24, z + s * .06), (x, 2.1, z + s * .02)], .03, 7), IRON); lantern(ir, None, x, 1.28, z, .78); [wd.add(torus(.075, .014, 9, 4), 0xb79b70, (x, 1.18 + j * .03, z - s * .2), (math.pi / 2, 0, 0)) for j in range(4)]; ir.add(tube([(x, 1.22, z - s * .2), (x, 1.2, z)], .028, 6), IRON)

def rim():
    C = '10 Rim and growth'; rk = Obj('Rim_rocks', 'M_card', C, uv=.8); sh = Obj('Ember_caps', 'M_plain', C); fn = Obj('Ash_ferns', 'M_card', C, uv=1.5); wd = Obj('Arrival_clutter', 'M_wood', C); ir = Obj('Arrival_iron', 'M_iron', C); pl = Obj('Arrival_plain', 'M_plain', C)
    dk = lambda v: np.ones(3) * clamp(1.02 + (v[1]) * .16, .32, 1.08)
    for ax, s, e, side, lift in ((-21.7, 4, 15.4, 1, 0), (-19.7, -4.4, 3.4, 1, 0), (15.7, -21, -12, 0, 0), (4.6, -11, -7, 0, 0), (13.75, -11, 19, 0, 0), (8.35, -10, 14.4, 0, 0), (20.85, -8.5, 4, 1, .6), (19.7, 4.8, 13, 1, 0), (3.7, -5.8, 6.6, 0, -.1), (4.65, 10.4, 14.4, 0, .6), (-9.9, 10, 20, 0, .4)):
        j = s
        while j <= e:
            x, z = (ax, j) if side else (j, ax); q = R.uniform(.6, 1.15); rk.add(blob(q * R.uniform(.8, 1.2), q * R.uniform(1.0, 1.5), q * R.uniform(.8, 1.15), .2, j + ax, 2), R.choice([0x835844, 0x6d4838, 0x9a6b50, 0x5b3d32, 0x76594c]), (x + R.uniform(-.2, .2), lift - 1.25 - q * .5 + R.uniform(-.15, .1), z + R.uniform(-.2, .2)), (R.uniform(-.25, .25), R.random() * 3, R.uniform(-.25, .25)), vary=.12, shade=dk)
            if R.random() < .55: q2 = q * .5; rk.add(blob(q2, q2 * .9, q2, .22, j, 2), R.choice([0x9a6b50, 0x8a6250]), (x + R.uniform(-.8, .8), lift - .75 + R.uniform(-.3, .05) - q2, z + (.6 if side == 0 and ax > 0 else 0)), (0, R.random() * 3, 0), shade=dk)
            j += .85 + R.random() * .55
    for i in range(34):   # folded mesas between the kilns
        x = -46 + i * 3.0 + R.uniform(-1, 1); z = -21 - R.random() * 14; h = R.uniform(2.5, 8); w0 = R.uniform(2.2, 4.2); rk.add(blob(w0, h, R.uniform(2, 4), .22, i, 2), R.choice([0x3d2a24, 0x4a322b, 0x33231f]), (x, -3.2, z), (0, R.random() * 3, 0)); rk.add(blob(w0 * 1.5, 1.0, w0 * 1.3, .2, i, 2), 0x33231f, (x, -3.6, z + .8), (0, R.random() * 3, 0))
    for i in range(24): x = -36 + R.random() * 74; z = 18 + R.random() * 13; rk.add(blob(R.uniform(1, 2.8), R.uniform(.8, 2.4), R.uniform(1, 2.6), .22, i, 2), R.choice([0x4a322b, 0x5b3d32, 0x3a2823]), (x, -3.5, z), (0, R.random() * 3, 0))
    # Kraft ember caps in families, never as a hedge.
    for cx, cy, cz, n, big in ((-23.0, -2.2, 1.6, 5, 1.5), (-23.8, -2.4, 9.2, 6, 1.3), (-20.6, -1.8, -7.0, 4, 1.35), (-9.6, -2.6, 6.4, 4, .95), (2.4, -2.7, 6.2, 5, .8), (12.0, -2.6, 6.7, 5, .9), (22.9, -1.7, -1.2, 6, 1.5), (22.6, -2.2, 8.4, 5, 1.2), (-6.4, -2.8, 15.8, 5, 1.05), (7.8, -2.8, 15.9, 5, 1.2), (-14, -2.9, 17.4, 4, 1.1), (24.5, -2, -9, 4, 1.7)):
        for k in range(n): a = R.random() * TAU; d = (0 if k == 0 else R.uniform(.7, 1.6)) * big; r = big * (.95 if k == 0 else R.uniform(.25, .6)); shroom(sh, cx + math.cos(a) * d, cy, cz + math.sin(a) * d, r * R.uniform(1.9, 2.6) + (.4 if k == 0 else 0), r, R.choice([0x94502f, 0xa4683c, 0x7a4630, 0xb8804a, 0x8a3f28]), seed=k)
    for x, y, z, a in ((-13.6, 2.2, -4.42, 0), (-13.8, 1.8, -4.42, 0), (-13.45, 1.6, -4.42, 0), (7.3, 2.75, -2.62, 0), (7.95, 1.2, -2.6, 0), (8.0, .85, -2.6, 0), (9.9, 2.9, -9.0, 0)):   # shelf fungus on warm brick
        r = R.uniform(.16, .28); sh.add(lathe([(r * .9, -.05), (r, 0), (r * .8, .05), (r * .3, .085), (.01, .09)], 12, True, .06, seed=x), R.choice([0xc07a45, 0xa9603a, 0xd39a62]), (x, y, z), (.12, 0, 0))
    for i in range(40):   # curled ash ferns, cut from one sheet each
        side = R.choice([(-21.6, R.uniform(4, 15)), (-19.6, R.uniform(-4, 3.5)), (R.uniform(-20, 19), 15.6 if R.random() < .3 else 13.9), (R.uniform(-5, 6), 3.7), (R.uniform(-11, 14), 8.4), (20.7, R.uniform(-8, 4)), (R.uniform(10.5, 14.5), 4.7)]); x, z = side; y = (.55 if x > 10 and z < 5 else -.3) - .1
        if x < -11 and 9 < z < 13.4 and x > -20: continue
        for k in range(R.randint(3, 5)):
            a = R.random() * TAU; L = R.uniform(.5, .95); w0 = R.uniform(.06, .1); fn.add(sheet(lambda u, v, L=L, w0=w0: ((v - .5) * w0 * 2 * math.sin(min(1, u * 1.15 + .12) * math.pi) ** .6 * (1 + .35 * math.sin(u * 24)), L * math.sin(u * 1.9) * .75, L * (.75 * u - .1 * math.cos(u * 4))), 7, 2, .008), R.choice([ASH, 0x9a8b7a, 0xc7b49c, 0x8e7a69]), (x, y, z), (0, a, 0), vary=.1)
    # Arrival: a tipped cinder cart, crates and a signpost with every board gone but its nails.
    cx, cz = -19.85, 13.7; M = lambda x, y, z: np.array([cx + x * .92 + z * .39, y + .2 + x * .12, cz - x * .39 + z * .92])
    for i in range(5): wd.add(rbox(1.5, .055, .17, .015, .008), R.choice([WOOD, 0x8d6a4c]), M(0, .42, -.36 + i * .18), (0, .4, .12))
    for sz in (-1, 1): wd.add(rbox(1.55, .34, .05, .015, .01), 0x8a6746, M(0, .6, sz * .46), (0, .4, .12)); ir.add(torus(.34, .035, 20, 6), 0x5f4a3e, M(-.25, .16, sz * .58), (0, .4, 0)); [ir.add(tube([(0, 0, 0), (math.cos(a) * .33, math.sin(a) * .33, 0)], .018, 5), WOODD, M(-.25, .16, sz * .58), (0, .4, 0)) for a in np.arange(6) * TAU / 6]; wd.add(tube([M(.7, .42, sz * .3), M(1.5, .3, sz * .26)], .035, 6), WOODD)
    wd.add(rbox(.05, .34, .95, .015, .01), 0x8a6746, M(-.76, .6, 0), (0, .4, .12)); pl.add(blob(.62, .28, .38, .2, 4, 2), ASH, M(-.05, .6, 0), (0, .4, .1)); [pl.add(blob(.12, .07, .12, .25, i, 1), R.choice([ASH, 0x8d7f72]), M(R.uniform(-1, .6), -.16, R.uniform(.55, .95))) for i in range(12)]
    for x, z, s, ry, y in ((-18.35, 3.25, .72, .2, 0), (-18.3, 2.4, .6, -.15, 0), (-18.38, 3.15, .5, .5, .72)):
        for a in range(4): t = ry + a * math.pi / 2; wd.add(rbox(s, s * .92, .05, .012, .006), R.choice([0x94704c, WOOD, 0x8a6746]), (x + math.sin(t) * s / 2, y + s * .5, z + math.cos(t) * s / 2), (0, t, 0)); wd.add(rbox(.08, s, .08, .012), WOODD, (x + math.sin(t + .785) * s * .7, y + s * .5, z + math.cos(t + .785) * s * .7), (0, t, 0))
        wd.add(rbox(s, .05, s, .012, .006), 0x9b7852, (x, y + s * .96, z), (0, ry, 0))
    x, z = -13.0, 14.45; wd.add(tube([(x, -.2, z), (x + .06, 1.1, z), (x, 2.25, z)], [.1, .08, .07], 8), WOOD); ir.add(tube([(x, 1.9, z), (x + .08, 1.9, z + .14)], .012, 4), IRON); ir.add(tube([(x, 1.55, z), (x + .08, 1.54, z + .14)], .012, 4), IRON); wd.add(slab([(-.1, -.12), (.5, -.13), (.78, .0), (.5, .13), (-.1, .12)], .05, bottom=True), KRAFTD, (x + .1, 1.86, z + .1), (math.pi / 2, 0, -1.25)); wd.add(slab([(-.45, -.1), (.35, -.11), (.55, 0), (.35, .11), (-.45, .1)], .05, bottom=True), 0x8a6746, (x + .25, .03, z - .15), (0, .5, 0))
    for x, z in ((-20.4, 5.0), (-11.55, 5.3)): rk.add(blob(.34, .5, .34, .14, x, 2), 0x8a6250, (x, .2, z)); lantern(ir, None, x, .72, z, .8); pl.add(lathe([(.07, 0), (.06, .12), (.02, .14)], 8), WAX, (x, .73, z))
    # Cooled crust plates riding on the ember bed.
    bed = Obj('ember_bed', 'M_embers', C, (0, -3.55, 0), True, False, uv=.05); bed.add((np.array([(-190, 0, -230), (190, 0, -230), (190, 0, 60), (-190, 0, 60)], float), [(0, 3, 2, 1)], False), 0xffffff, bed.pivot, vary=0)
    cr = Obj('Crust_plates', 'M_brick', C, uv=.4)
    for i in range(170):
        x = R.uniform(-34, 34); z = R.uniform(-9, 24)
        if -23 < x < 22 and ((-7 < z < 5 and x > -21) or (3 < z < 15.8 and (x < -10.5 or z > 7.6))) and R.random() < .85: continue
        n = R.randint(5, 8); r = R.uniform(.6, 2.1); pts = [(math.cos(TAU * k / n + R.uniform(-.25, .25)) * r * R.uniform(.7, 1.1), math.sin(TAU * k / n + R.uniform(-.25, .25)) * r * R.uniform(.7, 1.1)) for k in range(n)]; cr.add(slab(pts, .3, .12), R.choice([0x3a2a26, 0x2f2220, 0x483430]), (x, -3.42 + R.uniform(-.08, .14), z), (R.uniform(-.09, .09), R.random() * 6, R.uniform(-.09, .09)), vary=.1)

def fire():
    """Paper flames and smoke. The game clones, bends and scales these."""
    C = '11 Paper fire'
    def tongue(name, L, w, tints, curl, twist, layers=3):
        o = Obj(name, 'M_glow', C, (0, 0, 0), True, False)
        for k in range(layers):
            a0 = math.pi * k / layers
            def f(u, v, a0=a0, k=k):
                wd = w * ((.62 + .5 * math.sin(min(1, u * 1.5) * math.pi * .5)) * (1 - u ** 2.1) ** .8 if L > 2 else 1.25 * math.sin(min(1, u * .94 + .09) * math.pi) ** .75 * (1 - u * .45)) * (1 + (.2 * math.sin(u * 11 + k * 2) * (v - .5) * 2 if L > 2 else 0)); s = (v - .5) * 2 * wd; b = curl * math.sin(u * 5.2 + k * 1.9) * u; cup = .22 * wd * (4 * (v - .5) ** 2)
                a = a0 + twist * u; return (math.cos(a) * s - math.sin(a) * (b + cup), math.sin(a) * s + math.cos(a) * (b + cup), u * L)
            V, F, S = sheet(f, 14, 4, .004); a, b = srgb(tints[0]), srgb(tints[1]); o.add((V, F, S), (1, 1, 1), vary=0, shade=lambda v, a=a, b=b: b + (a - b) * clamp(v[2] / L) ** 1.1)
        return o
    tongue('flue_outer', 5.6, .62, (0xa82806, 0xf26a18), .3, 1.2); tongue('flue_mid', 4.5, .42, (0xf27a1c, 0xffb43c), .22, 1.5); tongue('flue_core', 3.3, .24, (0xffc650, 0xfff0b8), .12, 1.0)
    tongue('wick_outer', .62, .135, (0xe85a18, 0xffa838), .035, .6, 2); tongue('wick_core', .36, .068, (0xffd873, 0xfff6d8), .015, .5, 2)
    for k in range(3):
        s = Obj(f'smoke_{k}', 'M_card', C, (0, 0, 0), True, False, uv=.5); H = 7 + k * 1.2
        for q in range(2): s.add(sheet(lambda u, v, q=q, k=k: (math.cos(u * 7 + q * math.pi + k) * (.35 + u * 1.35) + (v - .5) * .3, u * H, math.sin(u * 7 + q * math.pi + k) * (.35 + u * 1.35) + (v - .5) * (.75 + u * .8)), 34, 2, .02), [0x9b8d88, 0x7f7376][q], shade=lambda v: np.ones(3) * clamp(1.05 - v[1] / H * .5))
def lived_in():
    """Pass 3. What people left when they thought they were coming back."""
    C = '12 Lived in'; wd = Obj('Life_timber', 'M_wood', C); ir = Obj('Life_iron', 'M_iron', C); pl = Obj('Life_plain', 'M_plain', C); cd = Obj('Life_card', 'M_card', C, uv=1.4); bk = Obj('Life_brick', 'M_brick', C)
    # A rag rug, braided in rings, worn through where the chair faced the fire.
    for k in range(9): r = .16 + k * .15; cd.add(lathe([(r + .08, .0), (r + .065, .024), (r + .02, .034), (r - .03, .034), (r - .07, .022), (max(.004, r - .085), .012)], 34, True, .012, seed=k), [RUST, 0xb98d5c, SAGE, 0x8a4a34, CREAM, 0x7f6042, RUST, SAGE, 0xb98d5c][k], (15.75, Y + .004, -5.35), scale=1, vary=.08)
    # South-east corner: barrel, basket of caps, and trays washed and stacked for a season that did not come.
    x, z = 19.45, -2.55; wd.add(lathe([(.33, 0), (.39, .25), (.41, .5), (.39, .75), (.33, 1.0), (.3, 1.0), (.3, .9)], 16, False), 0x8d6b4b, (x, Y, z)); [ir.add(lathe([(rr, -.03), (rr + .012, 0), (rr, .03)], 18, False), IRON, (x, Y + yy, z)) for yy, rr in ((.18, .385), (.5, .415), (.82, .385))]; pl.add(lathe([(0, 0), (.3, 0)], 16, False), 0x46565a, (x, Y + .93, z)); wd.add(tube([(.1, .9, 0), (.3, 1.25, .1)], .02, 5), WOOD, (x, Y, z))
    x, z = 19.45, -1.7
    for k in range(6): r = .24 + .02 * k; cd.add(tube([(math.cos(a) * r, .05 + k * .062, math.sin(a) * r) for a in np.linspace(0, TAU, 17)], .036, 5, False), [0xb79b70, 0xa58659][k % 2], (x, Y, z))
    for i in range(14): a = R.random() * TAU; q = R.uniform(0, .22); pl.add(lathe([(.005, -.01), (.085, 0), (.07, .04), (.03, .062), (.003, .068)], 9, True, .04), R.choice([0xf7edd8, 0xe9d2a8, 0xd9b98a]), (x + math.cos(a) * q, Y + .36 + R.uniform(0, .06), z + math.sin(a) * q), (R.uniform(-.7, .7), 0, R.uniform(-.7, .7)))
    for k in range(4): b = (19.42 + R.uniform(-.04, .04), Y + k * .17, -.85 + R.uniform(-.04, .04)); cd.add(rbox(.64, .05, 1.02, .014), CLAY, (b[0], b[1] + .03, b[2])); [cd.add(rbox(ww, .15, d, .014, .008), 0xa87a52, (b[0] + px, b[1] + .085, b[2] + pz)) for px, pz, ww, d in ((.3, 0, .055, 1.05), (-.3, 0, .055, 1.05), (0, .5, .6, .055), (0, -.5, .6, .055))]
    # Lamp-mender's bench against the yard wall.
    bx, bz = -18.35, -2.5
    for i in range(4): wd.add(rbox(.25, .07, 2.1 + R.uniform(-.06, .06), .02, .01), R.choice([WOOD, 0x8d6a4c, 0x9b7853]), (bx - .38 + i * .26, .84, bz), uvr=True)
    for sx in (-.4, .4):
        for sz in (-.88, .88): wd.add(tube([(bx + sx, -.02, bz + sz), (bx + sx * .9, .82, bz + sz * .92)], [.055, .045], 6), WOODD)
    wd.add(rbox(.8, .05, 1.7, .015, .008), WOODD, (bx, .26, bz)); [bk.add(rbox(.34, .16, .22, .025, .01), R.choice(BRICK), (bx + R.uniform(-.15, .15), .37 + (i // 4) * .165, bz - .55 + (i % 4) * .3), (0, R.uniform(-.2, .2), 0)) for i in range(7)]
    lantern(ir, None, bx + .1, .99, bz - .65, .72); ir.add(torus(.16, .02, 16, 5), BRASS, (bx + .2, .9, bz + .1), (math.pi / 2, 0, 0)); ir.add(lathe([(.05, 0), (.2, .02), (.25, .09), (.23, .1), (.1, .05)], 12), BRASS, (bx - .2, .88, bz + .2)); ir.add(rbox(.07, .07, .2, .015), 0x6a625c, (bx + .25, .92, bz + .6), (0, .5, 0)); wd.add(tube([(0, 0, 0), (.3, 0, .1)], .018, 5), WOOD, (bx + .02, .92, bz + .55)); pl.add(lathe([(.09, 0), (.1, .02), (.095, .2), (.05, .25), (.05, .3), (.035, .3)], 10), 0x7d8f86, (bx - .3, .88, bz + .75)); [pl.add(tube([(0, 0, 0), (0, .2 - i * .03, 0)], .022, 6), WAX, (bx - .32 + i * .1, .88, bz - .25)) for i in range(4)]
    # Stool, water butt and a tin roof scrap leaning by the lamps.
    wd.add(lathe([(.2, 0), (.22, .03), (.21, .07)], 12, False), 0x9b7853, (-17.0, .42, -3.2)); [wd.add(tube([(-17.0 + math.cos(a) * .2, 0, -3.2 + math.sin(a) * .2), (-17.0 + math.cos(a) * .12, .44, -3.2 + math.sin(a) * .12)], .025, 5), WOODD) for a in (0, 2.1, 4.2)]
    # The last cart in. Somebody's crop took hold in the cinders.
    cx, cz = 18.25, 11.0
    for sz in (-1, 1): cd.add(slab([(-.95, -.3), (.95, -.3), (1.12, .42), (-1.12, .42)], .06, bottom=True), 0x6b5548, (cx, .74, cz + sz * .66 + (.06 if sz < 0 else 0)), (-math.pi / 2, 0, 0)); ir.add(rbox(2.2, .08, .1, .02), 0x6a4f40, (cx, 1.15, cz + sz * .68))
    for sx in (-1, 1): ir.add(rbox(.07, .78, 1.32, .02), 0x6b5548, (cx + sx * 1.0, .76, cz), (0, 0, -sx * .2)); ir.add(rbox(.1, .08, 1.42, .02), 0x6a4f40, (cx + sx * 1.08, 1.15, cz))
    ir.add(rbox(1.9, .1, 1.1, .03), 0x4b3c35, (cx, .4, cz)); [ir.add(lathe([(.0, -.05), (.26, -.05), (.3, -.03), (.3, .03), (.22, .05), (.0, .05)], 16, False), 0x5b4a41, (cx + sx * .6, .3, cz + sz * .8), (math.pi / 2, 0, 0)) for sx in (-1, 1) for sz in (-1, 1)]; [rivets(ir, [(cx - .8 + i * .4, .55 + j * .42, cz + .755) for i in range(5) for j in range(2)], .032)]
    bk.add(blob(.98, .3, .56, .22, 8, 3), 0x5a463a, (cx, 1.02, cz)); [bk.add(blob(.1, .07, .1, .3, i, 1), R.choice([ASH, 0x6b5247, 0x3a2f2b]), (cx + R.uniform(-.8, .8), 1.24 + R.uniform(-.06, .03), cz + R.uniform(-.4, .4))) for i in range(18)]
    for i in range(13): p = np.array([cx + R.gauss(.1, .32), 1.22, cz + R.gauss(0, .17)]); h = R.uniform(.14, .42); r = R.uniform(.06, .15); pl.add(tube([(0, 0, 0), (.02, h * .6, 0), (R.uniform(-.05, .05), h, 0)], [.03, .02, .022], 6, False), 0xe9dcc4, p); pl.add(lathe([(.005, -.015), (r, 0), (r * .85, r * .45), (r * .42, r * .72), (.003, r * .8)], 11, True, .04, seed=i), 0xf7edd8, p + (0, h, 0), vary=.04)
    [bk.add(rbox(.3, .16, .22, .03, .02), R.choice(BRICK), (cx - 1.0, .09, cz + s * .8), (0, .3, 0)) for s in (-1, 1)]
    # Patched steam pipe along the refuge step, and wedge props under the deck.
    for x in np.arange(10.6, 19.8, 1.5): wd.add(tube([(x, -1.4, 4.35), (x + .1, Y - .15, 4.08)], [.1, .08], 7), WOODD) if x < 14.9 else None
    # Washing over the road rail and a paper garland that somebody hung for a homecoming.
    A, B = np.array([10.12, Y + 2.35, -6.6]), np.array([8.1, 3.05, -2.9]); rope(wd, A, B, .012, .1)
    for i in range(7): t = (i + .6) / 7.6; p = A + (B - A) * t + np.array([0, -.4 * t * (1 - t), 0]); cd.add(slab([(-.09, 0), (.09, 0), (0, .2)], .012, bottom=True), [RUST, CREAM, SAGE, 0xb98d5c][i % 4], p, (math.pi / 2 + R.uniform(-.2, .2), 1.05, 0))
def everything():
    for f in (ground, furnace, lee, kilns, vent, tray, refuge, tally, road, rim, lived_in, fire): f()

"""Shape library for the Last Wick Refuge kit. Everything is written in game space (x right, y up, z toward camera)."""
import bpy, math, random
import numpy as np
R = random.Random(41)
TAU = math.tau
def srgb(h):
    c = [(h >> s & 255) / 255 for s in (16, 8, 0)]
    return np.array([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z
def noise(p, s=1.0, seed=0.0):
    """Cheap smooth 3D value for shape wobble, roughly -1..1."""
    p = np.asarray(p) * s + seed
    return (np.sin(p[..., 0] * 1.7 + 1.3 * np.sin(p[..., 1] * 1.1 + 2)) + np.sin(p[..., 1] * 2.1 + 1.7 * np.sin(p[..., 2] * 1.3)) + np.sin(p[..., 2] * 1.9 + 1.5 * np.sin(p[..., 0] * .9 + 4))) / 3
def norm(v): return v / max(1e-9, np.linalg.norm(v))

# ---- parts: (verts, faces, smooth)
def rbox(w, h, d, b=.03, j=0.0, drop=()):
    """Chamfered block. j jitters corners so nothing is machine square."""
    b = min(b, w * .45, h * .45, d * .45); H = np.array([w, h, d]) / 2; V = []; idx = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                off = np.array([R.uniform(-j, j) for _ in range(3)])
                for a in range(3):
                    p = H - b; p = p.copy(); p[a] = H[a]
                    idx[(sx, sy, sz, a)] = len(V); V.append(p * (sx, sy, sz) + off)
    F = []
    S = (-1, 1)
    def q(l, n):
        P = [V[i] for i in l]; m = np.cross(P[1] - P[0], P[2] - P[0])
        F.append(tuple(l) if m @ n > 0 else tuple(l[::-1]))
    for a in range(3):
        o1, o2 = [k for k in range(3) if k != a]
        for s in S:
            n = np.zeros(3); n[a] = s
            if (a, s) in drop: continue
            l = []
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                t = [0, 0, 0]; t[a] = s; t[o1] = u; t[o2] = v; l.append(idx[(*t, a)])
            q(l, n)
        for s1 in S:
            for s2 in S:
                n = np.zeros(3); n[o1] = s1; n[o2] = s2
                if (o1, s1) in drop or (o2, s2) in drop: continue
                k = lambda e, ax: idx[(*[e if i == a else (s1 if i == o1 else s2) for i in range(3)], ax)]
                q([k(-1, o1), k(1, o1), k(1, o2), k(-1, o2)], n)
    for sx in S:
        for sy in S:
            for sz in S:
                t = [idx[(sx, sy, sz, a)] for a in range(3)]; q(t, np.array([sx, sy, sz], float))
    return np.array(V), F, False
def lathe(profile, n=16, smooth=True, wob=0.0, arc=TAU, seed=0):
    """profile: (r, y) from bottom to top."""
    V, F = [], []; m = len(profile); closed = abs(arc - TAU) < 1e-6; cols = n if closed else n + 1
    for i in range(cols):
        a = arc * i / n
        for k, (r, y) in enumerate(profile):
            rr = r * (1 + wob * math.sin(a * 3 + k * .9 + seed) + wob * .6 * math.sin(a * 5 - k + seed * 2)); V.append((math.cos(a) * rr, y, math.sin(a) * rr))
    for i in range(n):
        j = (i + 1) % cols
        for k in range(m - 1): F.append((i * m + k, i * m + k + 1, j * m + k + 1, j * m + k))
    if closed and profile[-1][0] > 1e-3: F.append(tuple(i * m + m - 1 for i in range(n))[::-1])
    if closed and profile[0][0] > 1e-3: F.append(tuple(i * m for i in range(n)))
    return np.array(V, float), F, smooth
def cyl(r, h, n=12, r2=None, b=.02):
    r2 = r if r2 is None else r2; b = min(b, r * .4, r2 * .4, h * .4)
    return lathe([(r - b, 0), (r, b), (r2, h - b), (r2 - b, h)], n, False)
def tube(pts, r, n=8, cap=True, smooth=True):
    P = np.array(pts, float); m = len(P); V, F = [], []; up = np.array([.13, 1, .07])
    rs = r if hasattr(r, '__len__') else [r] * m; ref = None
    for i in range(m):
        t = norm(P[min(i + 1, m - 1)] - P[max(i - 1, 0)])
        if ref is None: ref = norm(np.cross(t, up if abs(t @ up) < .95 else np.array([1, 0, .1])))
        ref = norm(ref - t * (ref @ t)); bi = np.cross(t, ref)
        for k in range(n): a = TAU * k / n; V.append(P[i] + (ref * math.cos(a) + bi * math.sin(a)) * rs[i])
    for i in range(m - 1):
        for k in range(n): l = (k + 1) % n; F.append((i * n + k, i * n + l, (i + 1) * n + l, (i + 1) * n + k))
    if cap: F += [tuple(range(n))[::-1], tuple((m - 1) * n + k for k in range(n))]
    return np.array(V), F, smooth
def torus(Rr, r, n=20, m=6, arc=TAU):
    pts = [(math.cos(arc * i / n) * Rr, math.sin(arc * i / n) * Rr, 0) for i in range(n + 1)]
    if abs(arc - TAU) > 1e-6: return tube(pts, r, m)
    V, F = [], []
    for i in range(n):
        a = TAU * i / n
        for k in range(m): b = TAU * k / m; V.append((math.cos(a) * (Rr + r * math.cos(b)), math.sin(a) * (Rr + r * math.cos(b)), r * math.sin(b)))
    for i in range(n):
        for k in range(m): F.append((i * m + k, ((i + 1) % n) * m + k, ((i + 1) % n) * m + (k + 1) % m, i * m + (k + 1) % m))
    return np.array(V), F, True
def slab(outline, h, taper=0.0, bottom=False):
    """Extruded torn outline. outline: (x,z) list, any direction. Top at y=0."""
    O = np.array(outline, float); a = np.sum(O[:, 0] * np.roll(O[:, 1], -1) - np.roll(O[:, 0], -1) * O[:, 1])
    if a > 0: O = O[::-1]
    c = O.mean(0); n = len(O); lo = c + (O - c) * (1 - taper)
    V = [(x, 0, z) for x, z in O] + [(x, -h, z) for x, z in lo]
    F = [tuple(range(n))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    if bottom: F.append(tuple(range(n, 2 * n))[::-1])
    return np.array(V, float), F, False
def torn(x0, x1, z0, z1, step=.32, amp=.09, grow=0.0, r=.35, seed=0):
    """Rounded rectangle outline with a torn edge that only ever grows outward."""
    x0 -= grow; x1 += grow; z0 -= grow; z1 += grow; pts = []
    def edge(a, b):
        L = math.dist(a, b); k = max(1, int(L / step))
        for i in range(k): pts.append((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k))
    c = r * .3
    edge((x0 + r, z0), (x1 - r, z0)); edge((x1 - r, z0), (x1 - c, z0 + c)); edge((x1 - c, z0 + c), (x1, z0 + r)); edge((x1, z0 + r), (x1, z1 - r)); edge((x1, z1 - r), (x1 - c, z1 - c)); edge((x1 - c, z1 - c), (x1 - r, z1))
    edge((x1 - r, z1), (x0 + r, z1)); edge((x0 + r, z1), (x0 + c, z1 - c)); edge((x0 + c, z1 - c), (x0, z1 - r)); edge((x0, z1 - r), (x0, z0 + r)); edge((x0, z0 + r), (x0 + c, z0 + c)); edge((x0 + c, z0 + c), (x0 + r, z0))
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; out = []
    for i, (x, z) in enumerate(pts):
        d = np.array([(x - cx) / (x1 - x0), (z - cz) / (z1 - z0)]); d = d / np.linalg.norm(d)
        a = amp * (.5 + .5 * math.sin(i * 1.9 + seed) * math.sin(i * .63 + seed * 2) + R.uniform(0, .55)); out.append((x + d[0] * a, z + d[1] * a))
    return out
_ico = None
def blob(sx, sy, sz, rough=.18, seed=0, sub=2, facet=True, flat=None):
    """Kraft boulder: folded facets, not smooth stone."""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); V = np.array([v.co[:] for v in bm.verts]); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
    k = 1 + rough * noise(V, 1.7, seed) + rough * .7 * noise(V, 3.7, seed + 9); V = V * k[:, None]
    if facet:
        for i in range(5):
            n = norm(np.array([R.uniform(-1, 1), R.uniform(-.5, 1), R.uniform(-1, 1)])); d = V @ n; o = R.uniform(.6, .85); V = V - np.outer(np.maximum(0, d - o), n) * .92
    V = V * (sx, sy, sz)
    if flat is not None: V[:, 1] = np.minimum(V[:, 1], flat)
    return V, F, not facet
def sheet(fn, nu, nv, thick=.02, smooth=True):
    """Grid surface from fn(u,v)->xyz with a back face."""
    P = np.array([[fn(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)], float)
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    A = P.reshape(-1, 3); B = (P - N * thick).reshape(-1, 3); w = nv + 1; o = len(A); F = []
    g = lambda i, j: i * w + j
    for i in range(nu):
        for j in range(nv): F.append((g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j))); F.append((o + g(i, j), o + g(i + 1, j), o + g(i + 1, j + 1), o + g(i, j + 1)))
    for i in range(nu): F += [(g(i + 1, 0), o + g(i + 1, 0), o + g(i, 0), g(i, 0)), (g(i, nv), o + g(i, nv), o + g(i + 1, nv), g(i + 1, nv))]
    for j in range(nv): F += [(g(0, j), o + g(0, j), o + g(0, j + 1), g(0, j + 1)), (g(nu, j + 1), o + g(nu, j + 1), o + g(nu, j), g(nu, j))]
    return np.vstack([A, B]), F, smooth
def corrugated(w, d, waves=7, amp=.035, sag=0.0, n=None):
    n = n or waves * 6
    return sheet(lambda u, v: ((u - .5) * w, amp * math.sin(u * waves * TAU) - sag * 4 * v * (1 - v) + .01 * math.sin(v * 9 + u * 4), (v - .5) * d), n, 4, .022)

class Obj:
    """One named Blender object made of many tinted parts."""
    all = []
    def __init__(s, name, mat, coll, pivot=(0, 0, 0), dynamic=False, ao=True, uv=1.0):
        s.name, s.mat, s.coll, s.pivot, s.dynamic, s.ao, s.uv = name, mat, coll, np.array(pivot, float), dynamic, ao, uv
        s.V, s.F, s.S, s.T, s.UV, s.n = [], [], [], [], [], 0; s.children = []; Obj.all.append(s)
    def add(s, part, tint, at=(0, 0, 0), r=(0, 0, 0), scale=1.0, vary=.07, shade=None, uvr=None):
        V, F, smooth = part; V = np.asarray(V, float); off = np.array([R.random(), R.random()]) * 7
        c = np.asarray(srgb(tint) if isinstance(tint, int) else tint, float) * (1 + R.uniform(-vary, vary)); c = c * (1 + np.array([R.uniform(-vary, vary) * .3 for _ in range(3)]))
        W = (V * scale) @ rot(*r).T + np.array(at, float)
        for f in F:
            p = V[list(f)]; n = np.abs(sum(np.cross(p[i] - p[0], p[(i + 1) % len(f)] - p[0]) for i in range(1, len(f)))); a = int(np.argmax(n))
            u = p[:, [2, 1]] if a == 0 else p[:, [0, 2]] if a == 1 else p[:, [0, 1]]
            if uvr: u = u[:, ::-1]
            s.UV.append(u * s.uv * scale + off); s.F.append(tuple(i + s.n for i in f)); s.S.append(smooth)
            if shade is not None:
                q = W[list(f)]; s.T.append(np.array([c * shade(v) for v in q]))
            else: s.T.append(np.repeat(c[None], len(f), 0))
        s.V.append(W); s.n += len(V); return s
    def build(s):
        V = np.vstack(s.V) - s.pivot; B = np.column_stack([V[:, 0], -V[:, 2], V[:, 1]])
        me = bpy.data.meshes.new(s.name); me.from_pydata(B.tolist(), [], s.F); me.update()
        uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', np.vstack(s.UV).astype('f').ravel())
        col = np.vstack(s.T); col = np.column_stack([np.clip(col, 0, 1), np.ones(len(col))]).astype('f')
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER'); ca.data.foreach_set('color', col.ravel()); me.color_attributes.active_color = ca
        me.polygons.foreach_set('use_smooth', s.S); me.materials.append(bpy.data.materials[s.mat]); me.validate()
        o = bpy.data.objects.new(s.name, me); o.location = (s.pivot[0], -s.pivot[2], s.pivot[1])
        c = bpy.data.collections.get(s.coll)
        if not c: c = bpy.data.collections.new(s.coll); bpy.context.scene.collection.children.link(c)
        c.objects.link(o); o['pivot'] = [float(v) for v in s.pivot]; o['dynamic'] = s.dynamic; o['ao'] = s.ao; s.o = o; return o
    def tris(s): return sum(len(f) - 2 for f in s.F)

"""Листы кадров второй партии. Запускаются через sheets.py: shoot и pack."""
import wave1 as W
import wave2 as X
from kit import *
import numpy as np
from PIL import Image

ANG = {'loco': 32, 'wagon': 16, 'tanker': 16}      # поворотов: вагоны спереди и сзади одинаковы, им хватает половины круга
PAIRS = [(0, 2), (1, 3), (0, 1), (1, 2), (2, 3), (0, 3)]


def spun(f, turn, *a, k=1.):
    old = set(bpy.data.objects); f(*a)
    for o in set(bpy.data.objects) - old: o.matrix_world = Matrix.Rotation(turn, 4, 'Z') @ Matrix.Diagonal((1, 1, k, 1)) @ o.matrix_basis


def lit(on, f, *a): W.ON = X.ON = on; f(*a); W.ON = X.ON = True


def rail(a, b, layer):
    """Слой пути в клетке 2×2 между сторонами a и b: 0 щебень, 1 шпалы, 2 рельсы."""
    D = [V((0, 1, 0)), V((1, 0, 0)), V((0, -1, 0)), V((-1, 0, 0))]; A, B = D[a], D[b]; bend = (a + 2) % 4 != b; o0 = A + B

    def at(p, o):
        if not bend: d = (B - A).normalized(); return A.lerp(B, p) + V((d.y, -d.x, 0)) * o, math.atan2(d.y, d.x)
        q = p * math.pi / 2; u = -B * math.cos(q) - A * math.sin(q); t = B * math.sin(q) - A * math.cos(q); s = 1 if u.cross(t).z > 0 else -1; return o0 + u * (1 + o), math.atan2(t.y, t.x)

    def strip(o0_, o1, z, h, mat, bev=0., n=36):
        bm = bmesh.new(); R = [[bm.verts.new((*at(-.12 + 1.24 * i / n, o)[0].xy, w)) for o, w in ((o0_, z), (o1, z), (o1, z + h), (o0_, z + h))] for i in range(n + 1)]
        for i in range(n):
            for k in range(4): bm.faces.new((R[i][k], R[i][(k + 1) % 4], R[i + 1][(k + 1) % 4], R[i + 1][k]))
        bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); import kit; kit._add(me, mat, bev, smooth=False)
    if layer == 0:
        strip(-.62, .62, -.06, .06, plain((.105, .085, .065), 1)); mesh = []
        for k in range(8):
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); r = random.Random(k)
            for v in bm.verts: v.co *= r.uniform(.72, 1.15)
            me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); me.materials.append(W.stone(k)); mesh.append(me)
        n = 620 if not bend else 520
        for k in range(n):
            o = random.gauss(0, .42)
            if abs(o) > .84: continue
            p, _ = at(random.random(), o); g = bpy.data.objects.new('g', mesh[k % 8]); g.location = (p.x, p.y, .0); q = random.uniform(.028, .062); g.scale = (q, q, q * .75); g.rotation_euler = (0, 0, random.random() * 6); bpy.context.scene.collection.objects.link(g)
    elif layer == 1:
        n = 3 if not bend else 3
        for k in range(n): p, r = at((k + .5) / n, 0); box((p.x, p.y, .03), (.27, 1.46, .09), W.wood(k), .02, (0, 0, r)); [box((p.x - math.sin(r) * e, p.y + math.cos(r) * e, .08), (.2, .2, .025), IRON(), .004, (0, 0, r)) for e in (-.44, .44)]
    else:
        for e in (-.44, .44): strip(e - .075, e + .075, .03, .03, IRON()); strip(e - .032, e + .032, .05, .085, STEEL(), .008)


def add(S, TOP, SCALE):
    q = math.pi / 2
    S['pipe'] = (1, 1, 8, [lambda m=m: X.pipe_tile(m) for m in range(16)])
    S['pipe_under'] = (1, 1, 4, [lambda d=d: X.pipe_under(d) for d in range(4)])
    S['hood'] = (1, 1, 4, [lambda t=t, d=d: X.hood(t, False, d) for t in range(3) for d in range(4)])
    S['bridge'] = (2, 2, 4, [lambda t=t, d=d: spun(X.bridge, q - d * q, t) for t in range(3) for d in range(4)])
    S['poles1'] = (1, 1, 1, [X.medium_pole]); S['poles2'] = (2, 2, 2, [X.big_pole, X.substation])
    S['refinery'] = (5, 5, 3, [lambda d=d: lit(False, X.refinery, d) for d in range(4)] + [lambda: X.refinery(0)])
    S['chem'] = (3, 3, 5, [lambda d=d: X.chem(0, d) for d in (0, 1)] + [lambda k=k: X.chem(k / 8, 0) for k in range(8)])
    S['tank'] = (3, 3, 2, [lambda d=d: X.tank(d) for d in (0, 1)])
    S['pumpjack'] = (3, 3, 5, [lambda d=d: X.pumpjack(0, d) for d in range(4)] + [lambda k=k: X.pumpjack(k / 16, 0) for k in range(16)])
    S['pumps_v'] = (1, 2, 4, [lambda f=f, d=d: spun(f, -d * q) for f in (X.pump, X.mover) for d in (0, 2)])
    S['pumps_h'] = (2, 1, 4, [lambda f=f, d=d: spun(f, -d * q) for f in (X.pump, X.mover) for d in (1, 3)])
    for n, f in (('loco', X.loco), ('wagon', lambda: X.wagon(False)), ('tanker', X.tanker)): S[n] = (3.6, 3.6, 8, [lambda k=k, f=f, n=n: spun(f, k * math.tau / 32, k=.75) for k in range(ANG[n])]); SCALE[n] = 72; TOP[n] = .5
    S['rail'] = (2, 2, 6, [lambda a=a, b=b, l=l: rail(a, b, l) for l in range(3) for a, b in PAIRS])
    TOP.update({'refinery': .25, 'pumpjack': .25, 'tank': .25, 'poles1': .25, 'poles2': .25, 'hood': .25, 'pumps_v': .25, 'pumps_h': .25})


def keep(im, base, where):
    """Вне подвижной части кадр совпадает с корпусом: иначе в разницу попадают патрубки другого поворота."""
    a, b = np.asarray(im).copy(), np.asarray(base); y, x = np.mgrid[:a.shape[0], :a.shape[1]]; m = ~where(x, y); a[m] = b[m]; return Image.fromarray(a)


def pack(have, cells, over, row, moving, to):
    for n in ('pipe', 'pipe_under', 'hood', 'bridge', 'poles1', 'poles2', 'tank', 'pumps_v', 'pumps_h', 'loco', 'wagon', 'tanker', 'rail'):
        if have(n): to(row(cells(n), {'pipe': 8, 'hood': 4, 'bridge': 4, 'loco': 8, 'wagon': 8, 'tanker': 8, 'rail': 6}.get(n, 0)), n)
    if have('refinery'): L = cells('refinery'); to(row(L[:4] + [over(L[0], L[4])], 5), 'refinery')
    if have('chem'): L = cells('chem'); to(row(L[:2]), 'chem'); moving('chem-run', L[0], [keep(q, L[0], lambda x, y: np.hypot(x - 161, (y - 108) / math.sin(math.radians(52))) < 76) for q in L[2:]], 4)
    if have('pumpjack'): L = cells('pumpjack'); to(row(L[:4]), 'pumpjack'); moving('pumpjack-run', L[0], [keep(q, L[0], lambda x, y: (y > 80) & (y < 300) & (x < 335) & ~((x > 262) & (y < 92)) & ~((x > 287) & (y < 116))) for q in L[4:]], 4)

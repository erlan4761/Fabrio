"""Листы третьей партии: персонаж, жуки, черви, гнездо, корабль. Поза запекается в одну сетку и ставится во все повороты."""
import numpy as np
from PIL import Image
import wave3 as Y
from kit import *

SUITS = ('base', 'light', 'heavy', 'modular', 'power', 'power2'); T = math.tau
BUG = (46, 56, 68, 76)                             # точек на клетку модели: крупные жуки крупнее и на экране
_done = {}


def baked(key, f):
    """Строит f() один раз и сливает в одну сетку."""
    if key not in _done:
        old = set(bpy.data.objects); f(); L = [o for o in bpy.data.objects if o not in old]; bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.update()
        for o in L: o.select_set(True)
        bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); _done[key] = o.data; o.data.use_fake_user = True; bpy.data.objects.remove(o)
    return _done[key]


def stand(key, f, yaw=0., k=1.):
    o = bpy.data.objects.new('i', baked(key, f)); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(k, 4)


def face(i, n): return math.pi / 2 - i / n * T      # поворот модели, смотрящей к зрителю, под угол i/n круга на экране


def wormy(k, a):      # яма стоит на месте, поворачивается только сам червь; качается он уже в игре
    stand(f'hole{k}', lambda: Y.worm(k, body=False)); stand(f'worm{k}', lambda: Y.worm(k, mud=False), face(a, 24))


def lying(yaw):
    o = bpy.data.objects.new('i', baked('dead', lambda: Y.person('base', 1.1))); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((0, 0, .16)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-math.pi / 2, 4, 'X') @ Matrix.Translation((0, 0, -.75))


def add(S, TOP, SCALE):
    for n in SUITS:
        P = [('i', None, None, 0)] + [(f'w{k}', k / 8 * T, None, 0) for k in range(8)] + [('g', None, 'gun', 0)] + [(f'g{k}', k / 8 * T, 'gun', 0) for k in range(8)] + [(f'p{k}', None, 'pick', -.35 + k * .31) for k in range(6)]
        S['hero-' + n] = (1.3, 1.2, 16, [lambda d=d, q=q, n=n: stand(q[0], lambda: Y.person(n, *q[1:]), face(d, 8), 1.1) for q in P for d in range(8)]); TOP['hero-' + n] = .75; SCALE['hero-' + n] = 64
    for k in range(4):
        for n, f in (('biter', Y.biter), ('spitter', Y.spitter)): S[f'{n}{k}'] = (2.1, 2.1, 16, [lambda a=a, t=t, f=f, k=k: stand(t, lambda: f(k, t / 6 * T), face(a, 16)) for t in range(6) for a in range(16)]); SCALE[f'{n}{k}'] = BUG[k]; TOP[f'{n}{k}'] = .1
        S[f'worm{k}'] = (1.9, 1.9, 8, [lambda a=a, k=k: wormy(k, a) for a in range(24)]); SCALE[f'worm{k}'] = (64, 72, 80, 88)[k]; TOP[f'worm{k}'] = .9
    S['nest'] = (3, 3, 3, [lambda y=y: stand('n', Y.nest, y, .98) for y in (0, .9, -.8)]); TOP['nest'] = .7
    S['wreck'] = (5, 3, 1, [lambda: stand('w', Y.wreck, .08, .98)]); TOP['wreck'] = .6
    S['fallen'] = (1.6, 1.6, 4, [lambda y=y: lying(y) for y in (.5, 2.2, 3.9, 5.3)]); TOP['fallen'] = .2


def tight(L, ax, ay, c, wide=2048):
    """Плотный лист: у каждого кадра своя рамка, пустота между ними не хранится. Рамки: [x, y, ширина, высота, сдвиг x, y от точки ax, ay]."""
    B = []; L = [q.copy() for q in L]
    for q in L: q.putalpha(q.getchannel('A').point(lambda v: min(255, max(0, round((v - 22) * 1.095)))))      # едва заметный край тени только занимает место
    for q in L: m = np.asarray(q.getchannel('A')) > 6; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; B.append((int(xs[0]), int(ys[0]), int(xs[-1]) + 1, int(ys[-1]) + 1))
    P, x, y, row = {}, 0, 0, 0
    for i in sorted(range(len(L)), key=lambda i: B[i][1] - B[i][3]):
        w, h = B[i][2] - B[i][0], B[i][3] - B[i][1]
        if x + w > wide: x, y, row = 0, y + row + 1, 0
        P[i] = (x, y); x += w + 1; row = max(row, h)
    im = Image.new('RGBA', (min(wide, max(P[i][0] + B[i][2] - B[i][0] for i in P)), y + row))
    for i in P: im.paste(L[i].crop(B[i]), P[i])
    return im, [c] + [round(v) for i in range(len(L)) for v in (*P[i], B[i][2] - B[i][0], B[i][3] - B[i][1], B[i][0] - ax, B[i][1] - ay)]


def pack(have, cells, S, TOP, SCALE, C, to, boxes):
    """Живое, вагоны, лапы манипуляторов и башня турели лежат плотно; сдвиг считается от центра следа на земле."""
    for n in S:
        if not n.startswith(('hero-', 'biter', 'spitter', 'worm', 'nest', 'wreck', 'fallen', 'arm_', 'turret_head', 'loco', 'wagon', 'tanker')) or not have(n): continue
        L = cells(n); w, h, cols, F = S[n]; c = SCALE.get(n, C); live = n.startswith(('hero-', 'biter', 'spitter', 'worm', 'fallen')); im, boxes[n] = tight(L, (w / 2 + .5) * c, (h / 2 + .5 + TOP.get(n, 0)) * c, c); to(im, n, 74 if live else 84, 50 if live else 80)

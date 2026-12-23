"""Листы третьей партии: персонаж, жуки, черви, гнездо, корабль. Поза запекается в одну сетку и ставится во все повороты."""
import numpy as np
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


def pack(have, cells, S, TOP, SCALE, C, row, to, info):
    """Все клетки листа обрезаются по общей рамке: [x, y от центра следа в точках, ширина, высота, столбцов, точек на клетку]."""
    for n in S:
        if not n.startswith(('hero-', 'biter', 'spitter', 'worm', 'nest', 'wreck', 'fallen')) or not have(n): continue
        L = cells(n); w, h, cols, F = S[n]; c = SCALE.get(n, C); m = np.max([np.asarray(q.getchannel('A')) for q in L], 0) > 14; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
        to(row([q.crop((x0, y0, x1, y1)) for q in L], cols), n, 78); info[n] = [round(float(x0 - (w / 2 + .5) * c), 1), round(float(y0 - (h / 2 + .5 + TOP.get(n, 0)) * c), 1), int(x1 - x0), int(y1 - y0), cols, c]

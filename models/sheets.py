"""Листы кадров первой партии для игры.

python sheets.py shoot <папка> <имена>  снимает одним кадром все клетки листа (повороты, фазы движения)
python sheets.py pack <папка>           режет снимки и собирает ../img/*.webp

Клетка листа — постройка с полем .5 клетки вокруг, как у спрайтов игры. Между клетками запас, чтобы тени не задевали соседей.
Подвижное хранится отдельно: в наложениях остаются только точки, которые отличаются от неподвижной картинки.
"""
import sys
import wave1 as W
from kit import *

C = 96                                             # точек на клетку игры
TIERS = [(.6, .27, .004), (.55, .035, .012), (.02, .17, .6)]
COLS = {'burner_inserter': (.2, .13, .085), 'inserter': W.YEL, 'fast_inserter': (.05, .16, .34), 'long_inserter': (.4, .07, .03), 'bulk_inserter': (.1, .24, .06)}


def spun(f, turn, *a):
    """Постройка f, повёрнутая целиком."""
    old = set(bpy.data.objects); f(*a)
    for o in set(bpy.data.objects) - old: o.rotation_euler.z = turn


def lit(on, f, *a): W.ON = on; f(*a); W.ON = True


def lane(frm, d, ph, tier, ext=.45):
    """Кусок ленты: от входа frm к выходу d, фаза ph 0..1 на полклетки. Верх ленты на уровне земли, концы продолжены за клетку на ext."""
    D = [V((0, 1, 0)), V((1, 0, 0)), V((0, -1, 0)), V((-1, 0, 0))]; a, b = D[frm], D[d]
    if frm == d: at = lambda p, o: (b * (p - .5) + V((b.y, -b.x, 0)) * o, b)                 # o — вправо от хода
    else:
        c = (b - a) * .5; s = 1 if (d - frm) % 4 == 1 else -1                                # центр поворота
        def at(p, o):
            if p < 0: return a * (p - .5) + V((a.y, -a.x, 0)) * o, a
            if p > 1: return b * (p - .5) + V((b.y, -b.x, 0)) * o, b
            q = p * math.pi / 2; u = -b * math.cos(q) + a * math.sin(q); return c + u * (.5 - s * o), a * math.cos(q) + b * math.sin(q)

    def strip(o0, o1, z, h, mat, p0=-ext, p1=1 + ext, bev=0., n=40, chev=0.):
        """Полоса между смещениями o0..o1 вдоль пути; chev сдвигает края назад, получается шеврон."""
        P = [p0 + (p1 - p0) * i / n for i in range(n + 1)]; bm = bmesh.new(); R = []
        for p in P: R.append([bm.verts.new((*at(p, o)[0].xy, w)) for o, w in ((o0, z), (o1, z), (o1, z + h), (o0, z + h))])
        for i in range(n):
            for k in range(4): bm.faces.new((R[i][k], R[i][(k + 1) % 4], R[i + 1][(k + 1) % 4], R[i + 1][k]))
        bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); import kit; kit._add(me, mat, bev, smooth=False)
    strip(-.5, .5, -.2, .1, plain((.02, .018, .016), .9)); st = STEEL()
    for k in range(-4, 11):
        p = (k + ph * 3) / 6
        if -ext < p < 1 + ext - .04: strip(-.38, .38, -.04, .032, plain((.03, .028, .026), .7), p - .068, p + .068, .006, 6)
    for k in range(-1, 4):
        p = (k + ph) / 2 - .02
        if not .15 - ext < p < .85 + ext: continue
        pts = [at(p + dp, o)[0].xy for dp, o in [(.13, 0), (-.03, .25), (-.15, .25), (.01, 0), (-.15, -.25), (-.03, -.25)]]; poly([tuple(q) for q in pts], .006, plain(TIERS[tier], .7), -.006, 0)
    for e in (-1, 1):
        lo, hi = sorted((e * .39, e * .465)); strip(lo, hi, -.1, .145, st, bev=.018)
        for k in (0, .5, 1): p = at(k + (.25 if frm == d else 0), e * .428)[0]; cyl((p.x, p.y, .045), (p.x, p.y, .06), .02, IRON(), n=6, bev=.003)


TOP = {'electric_furnace': .25, 'burner_drill': .25, 'boiler_h': .25, 'boiler_v': .25}      # запас сверху для высоких труб
LANES = [(f, d) for d in range(4) for f in (d, (d + 1) % 4, (d + 3) % 4)]
# имя: (ширина и высота в клетках, столбцов, запас между клетками, [строитель каждой клетки])
SHEETS = {
    'furnace': (2, 2, 2, [lambda o=o: lit(o, W.furnace) for o in (0, 1)]),
    'steel_furnace': (2, 2, 2, [lambda o=o: lit(o, W.steel_furnace) for o in (0, 1)]),
    'electric_furnace': (3, 3, 2, [lambda o=o: lit(o, W.electric_furnace) for o in (0, 1)]),
    'burner_drill': (2, 2, 4, [lambda o=o, d=d: lit(o, W.burner_drill, d) for o in (0, 1) for d in range(4)]),
    'burner_rotor': (2, 2, 5, [lambda k=k: W.burner_drill(2, k / 10 * math.pi / 2) for k in range(10)]),
    'lab': (3, 3, 5, [lambda k=k: lit(k > 0, W.lab, max(0, k - 1) / 14) for k in range(15)]),
    'boiler_h': (3, 2, 2, [lambda o=o, d=d: lit(o, spun, W.boiler, -d * math.pi / 2) for o in (0, 1) for d in (0, 2)]),
    'boiler_v': (2, 3, 4, [lambda o=o, d=d: lit(o, spun, W.boiler, -d * math.pi / 2) for o in (0, 1) for d in (1, 3)]),
    'engine_h': (5, 3, 4, [lambda k=k: W.engine(k / 16) for k in range(16)]),
    'engine_v': (3, 5, 8, [lambda k=k: spun(W.engine, math.pi / 2, k / 16) for k in range(16)]),
    'turret_base': (2, 2, 1, [W.turret_base]),
    'turret_head': (2, 2, 6, [lambda k=k: W.turret_head(k / 24 * math.tau) for k in range(24)]),
    'pole': (1, 1, 1, [W.pole]),
    'chests': (1, 1, 3, [lambda k=k: W.chest(k) for k in range(3)]),
    'inserter_base': (1, 1, 5, [lambda n=n: W.inserter_base(COLS[n], n == 'burner_inserter') for n in COLS]),
    'arm_long': (3, 3, 6, [lambda k=k: W.inserter_arm(COLS['long_inserter'], 1.72, k / 24 * math.tau, 1.05) for k in range(24)]),
}
SHEETS['ports'] = (3, 3, 2, [lambda q=q, p=p: W.assembler(q, 0, p) for q in (2, 3) for p in ((), (0, 1, 2, 3))])      # патрубки автоматов 2 и 3
for n in COLS: SHEETS['arm_' + (n if n != 'long_inserter' else 'short')] = (1.2, 1.2, 6, [lambda k=k, n=n: W.inserter_arm(COLS[n], .74, k / 24 * math.tau, 1.3 if n == 'bulk_inserter' else 1.) for k in range(24)])
for q in (1, 2, 3): SHEETS[f'assembler{q}'] = (3, 3, 6, [lambda k=k, q=q: W.assembler(q, k / 16) for k in range(16)])
for q in range(3): SHEETS[f'belt{q}'] = (1, 1, 12, [lambda f=f, d=d, k=k, q=q: lane(f, d, k / 8, q) for k in range(8) for f, d in LANES])


LOW = {'silo', 'rocket', 'radar_head', 'arty_head', 'reactor', 'turbine', 'flame_head'}               # высокие: клетка опущена, чтобы верхний ряд не срезался краем снимка
sink = lambda n: max(0, TOP.get(n, 0) - .25) / 2 if n in LOW else 0
SCALE = {}                                         # точек на клетку, если не C


def layout(name):
    w, h, cols, F = SHEETS[name]; flat = name[:4] in ('belt', 'rail'); sx, sy = (w + 1, h + 1) if flat else (w + 1.7, h + 1.5 + max(0, TOP.get(name, 0) - .25)); rows = math.ceil(len(F) / cols); return w, h, cols, F, sx, sy, cols * sx, rows * sy, flat


def shoot_sheet(name, out):
    w, h, cols, F, sx, sy, TW, TH, flat = layout(name); reset(3)
    for i, f in enumerate(F): random.seed(3); W.put(f, (i % cols + .5) * sx - TW / 2, TH / 2 - (i // cols + .5) * sy - sink(name))
    shoot(f'{out}/{name}.png', TW, TH, px=SCALE.get(name, C), pad=0, up=0, samples=16, shadow=not flat and name not in ('bots', 'rocket', 'driver'))


def pack(out):
    import json, os
    import numpy as np
    from PIL import Image, ImageFilter
    to = lambda im, f, q=86, alpha=60: im.save(f'../img/{f}.webp', quality=q, method=6, alpha_quality=alpha)

    def cells(name):
        w, h, cols, F, sx, sy, TW, TH, flat = layout(name); im = Image.open(f'{out}/{name}.png').convert('RGBA'); m = 0 if flat else .5; C = SCALE.get(name, globals()['C']); t = TOP.get(name, 0); cw, ch = round((w + 2 * m) * C), round((h + 2 * m + t) * C); L = []
        for i in range(len(F)): x, y = round(((i % cols + .5) * sx - w / 2 - m) * C), round(((i // cols + .5) * sy + sink(name) - h / 2 - m - t) * C); L.append(im.crop((x, y, x + cw, y + ch)))
        if flat: return L
        yy, xx = np.mgrid[:ch, :cw]; k = np.clip(np.minimum(np.minimum(xx, cw - 1 - xx), np.minimum(yy, ch - 1 - yy)) / 12, 0, 1)      # тень гаснет у края
        for i, q in enumerate(L): a = np.asarray(q).copy(); a[..., 3] = (a[..., 3] * k).astype('uint8'); L[i] = Image.fromarray(a)
        return L

    def over(base, im, lim=16):
        """Наложение: только то, чем im отличается от base."""
        a, b = np.asarray(base).astype(int), np.asarray(im).astype(int); d = np.abs(a[..., :3] - b[..., :3]).max(2) * (b[..., 3] / 255) + np.abs(a[..., 3] - b[..., 3]); m = Image.fromarray(((d > lim) * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)); r = b.astype('uint8'); r[..., 3] = (b[..., 3] * (np.asarray(m) / 255)).astype('uint8'); r[r[..., 3] == 0] = 0; return Image.fromarray(r)

    def row(L, cols=0):
        cols = cols or len(L); w, h = L[0].size; s = Image.new('RGBA', (w * cols, h * math.ceil(len(L) / cols)))
        for i, q in enumerate(L): s.paste(q, (i % cols * w, i // cols * h))
        return s

    def moving(name, base, L, cols=8):
        """Кадры обрезаются по общей рамке. Возвращает рамку в клетках от угла картинки и размер листа."""
        L = [over(base, q) for q in L]; B = [q.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox() for q in L]; B = [q for q in B if q]; x0, y0, x1, y1 = min(b[0] for b in B), min(b[1] for b in B), max(b[2] for b in B), max(b[3] for b in B); to(row([q.crop((x0, y0, x1, y1)) for q in L], cols), name); info[name] = [x0, y0, x1 - x0, y1 - y0, cols, len(L)]
    info = {}; have = lambda n: os.path.exists(f'{out}/{n}.png')
    for n in ('furnace', 'steel_furnace', 'electric_furnace'):
        if have(n): a, b = cells(n); to(row([a, over(a, b)]), n)
    if have('burner_drill'): L = cells('burner_drill'); to(row(L[:4] + [over(a, b) for a, b in zip(L, L[4:])]), 'burner_drill')
    if have('burner_rotor'):
        L = cells('burner_rotor'); cx, cy, r = 1.47 * C, (1.53 - .62 / math.tan(ELEV)) * C, .54 * C; w, h = L[0].size; yy, xx = np.mgrid[:h, :w]; k = np.clip(r - np.hypot(xx + .5 - cx, yy + .5 - cy), 0, 1); R = []
        for q in L: a = np.asarray(q).copy(); a[..., 3] = (a[..., 3] * k).astype('uint8'); R.append(Image.fromarray(a))
        b = (math.floor(cx - r), math.floor(cy - r), math.ceil(cx + r), math.ceil(cy + r)); to(row([q.crop(b) for q in R], 5), 'burner_rotor'); info['burner_rotor'] = [b[0], b[1], b[2] - b[0], b[3] - b[1], 5, 10]
    if have('lab'): L = cells('lab'); to(L[0], 'lab'); moving('lab-on', L[0], L[1:], 7)
    if have('boiler_h') and have('boiler_v'):
        for n in 'hv': L = cells('boiler_' + n); to(row(L[:2] + [over(a, b) for a, b in zip(L, L[2:])]), 'boiler_' + n)
    for n in ('engine_h', 'engine_v'):
        if have(n): L = cells(n); to(L[0], n); moving(n + '-run', L[0], L, 4)
    for n in ('turret_base', 'pole', 'chests', 'inserter_base'):
        if have(n): to(row(cells(n)), n)
    for n in SHEETS:
        if n[:9] == 'assembler' and have(n):
            L = cells(n); q = int(n[9:]); R = [L[0]]
            if q > 1:                              # без теней: патрубок рисуется поверх готовой картинки
                p = cells('ports')[q * 2 - 4:][:2]; o = over(*p); a = np.asarray(o).copy(); a[np.asarray(p[1])[..., 3] < 240] = 0; R.append(Image.fromarray(a))
            to(row(R), n); moving(n + '-run', L[0], L[:16], 4)
        if n[:4] == 'belt' and have(n): to(row(cells(n), 12), n, 88)
    import sheets2; sheets2.pack(have, cells, over, row, moving, to)
    import sheets3; boxes = json.loads(open('../js/boxes.js').read().split('=', 1)[1].rstrip().rstrip(';')) if os.path.exists('../js/boxes.js') else {}; sheets3.pack(have, cells, SHEETS, TOP, SCALE, C, to, boxes)
    import sheets4; sheets4.pack(have, cells, over, SHEETS, TOP, SCALE, to, boxes)
    import sheets5; sheets5.pack(have, cells, over, SHEETS, TOP, SCALE, to, boxes)
    open('../js/boxes.js', 'w').write('// Собрано models/sheets.py, руками не править: рамки кадров в img/. Точек на клетку, затем на каждый кадр x, y, ширина, высота, сдвиг\nconst BOX = ' + json.dumps(boxes, separators=(',', ':')).replace('],', '],\n') + ';\n')
    print(json.dumps(info))


if __name__ == '__main__':
    import sheets2, sheets3, sheets4, sheets5; sheets2.add(SHEETS, TOP, SCALE); sheets3.add(SHEETS, TOP, SCALE); sheets4.add(SHEETS, TOP, SCALE); sheets5.add(SHEETS, TOP, SCALE)
    if sys.argv[1] == 'pack': pack(sys.argv[2])
    else:
        for n in sys.argv[3:]: shoot_sheet(n, sys.argv[2])

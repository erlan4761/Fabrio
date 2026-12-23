"""Природа «Фабрио»: земля, руда, камни, трава и деревья. Всё слеплено и снято здесь, чужих картинок нет.
Нужны bpy, numpy, pillow. Запуск: python nature.py <soil0..soil3|water|trees|rocks|ore|decor> <папка> [доля сэмплов]
Камера и свет те же, что у построек: ортогональная камера под 52 градуса, солнце слева, тень вправо.
"""
import math, random, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector as V, Matrix, Euler, noise
from PIL import Image, ImageFilter

ELEV = math.radians(52)
R = random.Random(7)


def reset(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True); R.seed(seed); np.random.seed(seed)


# ---------- материалы и сетки ----------
def mat(name, rough=.9, bump=0., scale=20., trans=0., spec=.2):
    """Цвет берётся из цвета вершин, поверх него мелкая неровность."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); N, L = t.nodes.new, t.links.new
    a = N('ShaderNodeVertexColor'); a.layer_name = 'c'; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if bump:
        g = N('ShaderNodeNewGeometry'); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; n.inputs['Roughness'].default_value = .7; L(g.outputs['Position'], n.inputs['Vector'])
        q = N('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .03; L(n.outputs[0], q.inputs['Height']); L(q.outputs[0], b.inputs['Normal'])
        r = N('ShaderNodeMapRange'); L(n.outputs[0], r.inputs[0]); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = .55; r.inputs[4].default_value = 1.3
        x = N('ShaderNodeVectorMath'); x.operation = 'SCALE'; L(a.outputs[0], x.inputs[0]); L(r.outputs[0], x.inputs['Scale']); L(x.outputs[0], b.inputs['Base Color'])
    else: L(a.outputs[0], b.inputs['Base Color'])
    if trans:
        d = N('ShaderNodeBsdfTranslucent'); L(a.outputs[0], d.inputs[0]); x = N('ShaderNodeMixShader'); x.inputs[0].default_value = trans; L(b.outputs[0], x.inputs[1]); L(d.outputs[0], x.inputs[2]); L(x.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    return m


def mesh(verts, faces, cols, m, smooth=False):
    """cols: цвет на каждую грань (линейный)."""
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in verts], [], faces); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); q = np.empty((len(me.loops), 4), np.float32); q[:, 3] = 1
    k = np.repeat(np.arange(len(faces)), [len(f) for f in faces]); q[:, :3] = np.asarray(cols, np.float32)[k]; a.data.foreach_set('color', q.ravel())
    if smooth: me.shade_smooth()
    me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); return o


class Heap:
    """Копилка граней: тысячи листьев и травинок одним предметом."""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, pts, faces, col):
        n = len(s.v); s.v += pts; s.f += [tuple(i + n for i in f) for f in faces]; s.c += [col] * len(faces)
    def leaf(s, p, d, w, l, col, bend=.3):
        """Лист: две грани, сложенные по жилке."""
        d = d.normalized(); u = d.cross(V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized(); n = u.cross(d)
        s.add([p, p + d * l * .5 + u * w + n * w * bend, p + d * l, p + d * l * .5 - u * w + n * w * bend], [(0, 1, 2), (0, 2, 3)], col)
    def blade(s, p, d, w, l, col, droop=.4):
        """Травинка: узкая лента, гнётся к концу."""
        u = V((-d.y, d.x, 0)); u = (u.normalized() if u.length > .01 else V((1, 0, 0))) * w; m = p + d * l * .55; e = p + d * l + V((d.x, d.y, -droop)) * l * .35
        s.add([p - u, p + u, m + u * .7, m - u * .7, e], [(0, 1, 2, 3), (3, 2, 4)], col)
    def limb(s, a, b, r0, r1, col, n=7):
        f = (b - a).to_track_quat('Z', 'Y').to_matrix(); s.add([a + f @ V((math.cos(i / n * math.tau) * r0, math.sin(i / n * math.tau) * r0, 0)) for i in range(n)] + [b + f @ V((math.cos(i / n * math.tau) * r1, math.sin(i / n * math.tau) * r1, 0)) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], col)
    def stone(s, c, r, col, cuts=7, sub=1, flat=.8, rough=.25):
        """Колотый камень: шар, обрубленный случайными плоскостями."""
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=1); P = [(V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1) + .2)).normalized(), R.uniform(.55, .85)) for _ in range(cuts)]; o = V((R.random() * 99, R.random() * 99, 0)); rot = Euler((R.random() * 6, R.random() * 6, R.random() * 6)).to_matrix(); sx = V((R.uniform(.8, 1.25), R.uniform(.8, 1.1), 1))
        for v in bm.verts:
            for n, d in P:
                k = v.co.dot(n)
                if k > d: v.co -= n * (k - d)
            v.co *= 1 + rough * noise.noise(v.co * 2.2 + o)
        bm.verts.ensure_lookup_table(); pts = [c + V((q.x * sx.x, q.y * sx.y, q.z * flat)) * r for q in (rot @ v.co for v in bm.verts)]; fs = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
        n = len(s.v); s.v += pts; s.f += [tuple(i + n for i in f) for f in fs]
        s.c += [tuple(q * k for q in col) for k in (R.uniform(.85, 1.15) for _ in fs)] if not callable(col) else [col() for _ in fs]
    def put(s, m, smooth=False): return mesh(s.v, s.f, s.c, m, smooth) if s.f else None


def vary(c, k=.2, hue=.06):
    b = 1 + R.uniform(-k, k); return tuple(max(0, q * b * (1 + R.uniform(-hue, hue))) for q in c)


# ---------- съёмка ----------
def shoot(file, x0, y0, W, H, px, samples, catcher=True, clear=True, sharp=60, sun=4.4):
    """Кадр W×H клеток земли от левого нижнего угла (x0, y0). Клетка на земле = px×px точек."""
    sc = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; k = math.sin(ELEV)
    o.location = V((x0 + W / 2, y0 + H / 2, 0)) + V((0, -math.cos(ELEV), k)) * 40; o.rotation_euler = (math.pi / 2 - ELEV, 0, 0); cam.clip_end = 120; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = W
    r = sc.render; r.resolution_x = round(W * px); r.resolution_y = round(H * px * k); r.resolution_percentage = 100
    for e, an, col, rot, sh in ((sun, .05, (1, .93, .82), (.95, .42, -1.45), True), (.9, 1.2, (.75, .85, 1), (-.5, 1, -.7), False)):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = an; l.color = col; l.use_shadow = sh; q = bpy.data.objects.new('s', l); q.rotation_euler = V(rot).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .7, .8, 1); bg.inputs[1].default_value = .55
    if catcher:
        b = Heap(); b.add([V((-99, -99, 0)), V((99, -99, 0)), V((99, 99, 0)), V((-99, 99, 0))], [(0, 1, 2, 3)], (.2, .16, .1)); b.put(mat('floor')).is_shadow_catcher = True
    import addon_utils; addon_utils.enable('cycles'); r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = clear; c.max_bounces = 4; c.use_adaptive_sampling = True
    r.film_transparent = catcher; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if catcher else 'RGB'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
    r.filepath = file; bpy.ops.render.render(write_still=True); im = Image.open(file); w, h = im.size
    if not catcher:                # плитка: обработать с запасом по краям, чтобы резкость не выдала стык
        b = Image.new('RGB', (w * 3, h * 3)); [b.paste(im, (i * w, j * h)) for i in range(3) for j in range(3)]; im = b.resize((w * 3, round(H * px) * 3), Image.LANCZOS)
    else: im = im.resize((w, round(H * px)), Image.LANCZOS)
    q = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.2, sharp, 2))
    if not catcher: q = q.crop((w, round(H * px), w * 2, round(H * px) * 2))
    if catcher: q.putalpha(im.getchannel('A'))
    q.save(file); print('готово', file, q.size, flush=True)


# ---------- земля: плитка 32×32 клетки, края сходятся ----------
T = 32


def field(n, beta, lo=1, hi=1e9, seed=0):
    """Бесшовный шум: спектр со степенью beta, 0..1."""
    g = np.random.default_rng(seed); f = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.rfftfreq(n) * n, indexing='ij')); a = np.where((f >= lo) & (f <= hi), np.maximum(f, 1.) ** -beta, 0); q = np.fft.irfft2(a * np.exp(2j * np.pi * g.random(f.shape)), s=(n, n)); q = (q - q.mean()) / q.std(); return np.clip(.5 + q * .2, 0, 1)


# темный, основной, светлый тон; травинок на клетку, их цвета и длина; камешков на клетку
SOILS = [
    dict(c=[(.115, .078, .042), (.19, .132, .074), (.265, .192, .112)], blades=0, g=[(.3, .24, .1)], l=.12, stones=1.3, bare=0),
    dict(c=[(.062, .04, .02), (.125, .083, .042), (.2, .142, .074)], blades=16, g=[(.24, .18, .065), (.17, .13, .05), (.3, .235, .1)], l=.17, stones=1.6, bare=.56),
    dict(c=[(.045, .034, .016), (.085, .066, .03), (.13, .102, .046)], blades=80, g=[(.155, .14, .042), (.115, .12, .036), (.21, .17, .06)], l=.2, stones=.6, bare=.38),
    dict(c=[(.026, .027, .01), (.048, .05, .018), (.075, .075, .028)], blades=150, g=[(.07, .095, .022), (.1, .12, .03), (.052, .078, .02), (.14, .14, .045)], l=.23, stones=.2, bare=.2),
]


def soil(k, out, q):
    s = SOILS[k]; n = 2048; big, mid, fine = field(n, 1.6, 2, 60, k * 10 + 1), field(n, 1.3, 14, 400, k * 10 + 2), field(n, .75, 80, 1024, k * 10 + 3); h = big * .4 + mid * .4 + fine * .2; t = np.clip((h - .3) / .4, 0, 1)[..., None]; a, b, c = (np.array(x) for x in s['c']); col = np.where(t < .5, a + (b - a) * t * 2, b + (c - b) * (t * 2 - 1))
    if k < 2:       # высохшая корка: трещины по границам ячеек
        pts = np.random.default_rng(k).random((900, 2)) * T; g = (np.arange(n) + .5) / n * T; d1 = np.full((n, n), 9.); d2 = d1.copy(); wob = (field(n, 1.4, 6, 300, 77) - .5) * 1.3
        for px, py in pts:
            for ox in (-T, 0, T):
                for oy in (-T, 0, T):
                    i0, i1 = np.searchsorted(g, [px + ox - 2.6, px + ox + 2.6]); j0, j1 = np.searchsorted(g, [py + oy - 2.6, py + oy + 2.6])
                    if i0 >= i1 or j0 >= j1: continue
                    d = np.hypot(g[None, i0:i1] - px - ox + wob[j0:j1, i0:i1], g[j0:j1, None] - py - oy + wob.T[j0:j1, i0:i1]); A, B = d1[j0:j1, i0:i1], d2[j0:j1, i0:i1]; B[:] = np.where(d < A, A, np.minimum(B, d)); A[:] = np.minimum(A, d)
        crack = np.clip(1 - (d2 - d1) / .035, 0, 1) * np.clip((field(n, 1.6, 2, 24, 5 + k) - .5) * 9, 0, 1); col = col * (1 - .6 * crack[..., None]); h = h - crack * .25
    def image(name, a, data):
        im = bpy.data.images.new(name, n, n, float_buffer=True, is_data=data); im.colorspace_settings.name = 'Non-Color'; p = np.ones((n, n, 4), np.float32); p[..., :3] = a if a.ndim == 3 else a[..., None]; im.pixels.foreach_set(p.ravel()); im.update(); return im
    m = bpy.data.materials.new('soil'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .1
    g = N('ShaderNodeNewGeometry'); v = N('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs['Scale'].default_value = 1 / T; L(g.outputs['Position'], v.inputs[0])
    def tex(i): x = N('ShaderNodeTexImage'); x.image = i; x.extension = 'REPEAT'; L(v.outputs[0], x.inputs[0]); return x.outputs[0]
    L(tex(image('a', col, False)), b.inputs['Base Color']); u = N('ShaderNodeBump'); u.inputs['Distance'].default_value = .5; u.inputs['Strength'].default_value = .75; L(tex(image('h', h, True)), u.inputs['Height']); L(u.outputs[0], b.inputs['Normal'])
    f = Heap(); f.add([V((-3, -3, 0)), V((T + 3, -3, 0)), V((T + 3, T + 3, 0)), V((-3, T + 3, 0))], [(0, 1, 2, 3)], (1, 1, 1)); mesh(f.v, f.f, f.c, m)
    H, P = Heap(), Heap(); dens = big * .65 + mid * .35
    def wrap(x, y): return [(x + a, y + b) for a in (-T, 0, T) for b in (-T, 0, T) if -1.2 < x + a < T + 1.2 and -1.2 < y + b < T + 1.2]
    for _ in range(int(s['blades'] * T * T / 5)):
        x, y = R.random() * T, R.random() * T; d = dens[int(y / T * n), int(x / T * n)]
        if d < s['bare'] + R.uniform(-.06, .06): continue
        c = R.choice(s['g']); z = s['l'] * R.uniform(.6, 1.2); B = [(R.random() * math.tau, R.uniform(.25, .9), z * R.uniform(.6, 1.1), vary(c, .3, .08), R.uniform(-.09, .09), R.uniform(-.09, .09)) for _ in range(5)]
        for X, Y in wrap(x, y):
            for a, e, l, col_, dx, dy in B: H.blade(V((X + dx, Y + dy, 0)), V((math.cos(a) * e, math.sin(a) * e, 1)).normalized(), .012, l, col_)
    for _ in range(int(s['stones'] * T * T)):
        x, y, r = R.random() * T, R.random() * T, .02 + .055 * R.random() ** 3; c = vary(R.choice([(.2, .165, .12), (.14, .115, .085), (.28, .235, .17)]), .2); st = R.getstate()
        for X, Y in wrap(x, y): R.setstate(st); P.stone(V((X, Y, r * .25)), r, c, 5, 0)
    H.put(mat('grass', .8, trans=.25)); P.put(mat('stone', .95)); shoot(f'{out}/soil{k}.png', 0, 0, T, T, 32, max(8, int(72 * q)), False, False, 45)


def water(out, q):
    """Рябь: серая плитка, 128 = спокойная вода. Считается без съёмки."""
    n = 1024; g = np.random.default_rng(3); h = np.zeros((n, n)); y, x = np.mgrid[0:n, 0:n] / n * math.tau
    for _ in range(140): a = g.normal(1.2, .45); f = g.uniform(45, 190); kx, ky = round(f * math.cos(a)), round(f * math.sin(a)); h += np.sin(kx * x + ky * y + g.random() * 9 + (field(n, 2.2, 1, 9, 9) - .5) * 5) * 30 / f
    h = h * (.35 + field(n, 1.8, 2, 12, 4)); d = np.roll(h, 1, 0) - np.roll(h, -1, 0) + (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * .6; d /= d.std(); Image.fromarray(np.clip(128 + 15 * d + 14 * np.maximum(0, d - 1.3) ** 2, 0, 255).astype(np.uint8)).save(f'{out}/water.png')


# ---------- деревья ----------
BARK = (.085, .058, .036)
LEAVES = {1: [(.05, .075, .016), (.065, .085, .02), (.042, .066, .02), (.085, .092, .024)], 3: [(.13, .058, .018), (.15, .09, .026), (.1, .038, .016), (.12, .09, .03)]}


def tree(o, kind, var):
    W, L = Heap(), Heap(); 
    if kind == 2:                                        # хвойное: ярусы поникших лап
        H = R.uniform(2.1, 2.5); lean = V((R.uniform(-.06, .06), R.uniform(-.06, .06), 0)); base = [(.03, .05, .022), (.038, .058, .024), (.026, .046, .026), (.05, .06, .022)][var]; W.limb(o, o + lean + V((0, 0, H)), .085, .015, BARK)
        z = .3
        while z < H - .04:
            f = (H - z) / (H - .3); rr = .74 * f ** .8 + .05; n = int(7 + 5 * f); a0 = R.random() * 6
            for i in range(n):
                if R.random() < .08: continue
                a = a0 + i / n * math.tau + R.uniform(-.2, .2); r = rr * R.uniform(.75, 1.1); p = o + lean * (z / H) + V((0, 0, z)); d = V((math.cos(a), math.sin(a), 0)); tip = p + d * r + V((0, 0, -.32 * r)); W.limb(p, tip, .016, .005, BARK, 4); m = max(4, int(r * 26))
                for k in range(m):
                    t = (k + .6) / m; q = p.lerp(tip, t) + V((0, 0, .07 * math.sin(t * 3)))
                    for s in (-1, 1):
                        for _ in range(3): u = (d * R.uniform(.5, 1.1) + V((-d.y, d.x, 0)) * s * R.uniform(.5, 1.) + V((0, 0, R.uniform(-.5, .15)))); L.leaf(q, u, .011, R.uniform(.1, .17) * (1.1 - .4 * t), vary(tuple(c * (.7 + .65 * t) for c in base), .22), .2)
            z += .125 + .05 * f
    else:                                                # лиственное: ствол, ветви, крона из облаков листвы
        dead = kind == 3 and var == 3; H = R.uniform(1.05, 1.3); ends = []; lean = V((R.uniform(-.16, .16), R.uniform(-.1, .1), 1)).normalized()
        def grow(p, d, l, r, dep):
            m = p + d * l * .5 + V((R.uniform(-1, 1), R.uniform(-1, 1), 0)) * l * .08; e = p + (d + V((0, 0, .08))) * l; W.limb(p, m, r, r * .85, vary(BARK if not dead else (.17, .13, .095), .15), 8 if dep < 2 else 5); W.limb(m, e, r * .85, r * .66, vary(BARK if not dead else (.17, .13, .095), .15), 8 if dep < 2 else 5)
            if dep >= (5 if dead else 3): ends.append(e); return
            n = 4 if dep == 0 else R.choice((2, 3, 3)); a0 = R.random() * 6
            for i in range(n):
                a = a0 + i / n * math.tau + R.uniform(-.4, .4); s = R.uniform(.55, 1.) if dep else R.uniform(.6, .95); u = d.orthogonal().normalized(); u.rotate(Matrix.Rotation(a, 3, d)); grow(e, (d + u * s).normalized(), l * R.uniform(.62, .8), r * .56, dep + 1)
            if dep > 1: ends.append(e)
        for i in range(5): a = i / 5 * math.tau + R.random(); W.limb(o + V((0, 0, .13)), o + V((math.cos(a) * .22, math.sin(a) * .22, -.02)), .055, .02, BARK, 5)
        grow(o, lean, H * (.42 if not dead else .5), .085, 0)
        if not dead:
            base = LEAVES[kind][var]; top = max(e.z for e in ends); C = o + V((lean.x * .5, lean.y * .5, 0)); C.z = sum(e.z for e in ends) / len(ends)
            for e in ends:
                q = e - C; q = V((max(-.78, min(.78, q.x)), max(-.7, min(.7, q.y)), q.z)); e = C + q; rr = R.uniform(.2, .31); tone = vary(base, .3, .1)
                for _ in range(150):
                    d = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = e + V((d.x, d.y, d.z * .75)) * rr * R.random() ** .4; k = .75 + .45 * max(0, min(1, (p.z - C.z) / .6 + .4)); L.leaf(p, (d + V((R.gauss(0, .6), R.gauss(0, .6), R.gauss(0, .5) - .15))), R.uniform(.014, .022), R.uniform(.055, .085), vary(tuple(c * k for c in tone), .28, .1))
            for _ in range(130): a, r = R.random() * 6.3, R.random() ** .6 * .62; L.leaf(o + V((math.cos(a) * r, math.sin(a) * r, .012)), V((R.gauss(0, 1), R.gauss(0, 1), .1)), .016, .06, vary(tuple(c * .8 for c in base), .4))
    W.put(BM, True); L.put(LM)


def trees(out, q):
    """4 вида в столбцах, 3 породы в строках. Ячейка 4×3.5 клетки, основание ствола в (1.5, 2.75) от левого верхнего угла."""
    global BM, LM
    BM, LM = mat('bark', .95, .6, 26), mat('leaf', .6, trans=.3)
    for r, k in enumerate((1, 2, 3)):
        for v in range(4): R.seed(k * 100 + v + 11); tree(V((v * 6 + 1.5, -r * 6 - 2.75, 0)), k, v)
    cut(out, 'trees', 4, 3, 6, 4, 3.5, 96, q)


def cut(out, name, nx, ny, step, w, h, px, q, clear=True):
    """Снять поле с шагом step и сложить ячейки w×h вплотную."""
    f = f'{out}/{name}.png'; shoot(f, 0, -ny * step, nx * step, ny * step, px, max(8, int(64 * q)), clear=clear); a = Image.open(f); b = Image.new('RGBA', (round(nx * w * px), round(ny * h * px)))
    for j in range(ny):
        for i in range(nx): b.paste(a.crop((round(i * step * px), round(j * step * px), round((i * step + w) * px), round((j * step + h) * px))), (round(i * w * px), round(j * h * px)))
    b.putalpha(b.getchannel('A').point(lambda p: max(0, round((p - 9) * 255 / 246)))); b.save(f)          # убрать едва заметную тень неба по краям ячеек


def rocks(out, q):
    """Валуны: строка обычных и строка больших с углём, по 4. Ячейка 3×2.5, середина основания в (1.3, 1.65)."""
    M = mat('rock', .95, .9, 9)
    for r in range(2):
        for v in range(4):
            R.seed(r * 10 + v + 40); H = Heap(); o = V((v * 4 + 1.3, -r * 4 - 1.65, 0)); c = [(.115, .1, .082), (.135, .11, .082), (.1, .092, .084), (.125, .1, .072)][v]
            for x, y, s in ([(0, 0, .56), (.45, -.22, .24), (-.45, -.2, .17)] if not r else [(-.2, .08, .74), (.5, .05, .52), (.12, -.42, .33), (-.68, -.36, .2)]): H.stone(o + V((x + R.uniform(-.06, .06), y + R.uniform(-.05, .05), s * .32)), s, c, 11, 3, .82, .3)
            for _ in range(26): a, d = R.random() * 6.3, R.uniform(.45, .95) * (1 + .15 * r); s = R.uniform(.02, .06); H.stone(o + V((math.cos(a) * d, math.sin(a) * d * .75, s * .3)), s, vary(c if R.random() < (.35 if r else 2) else (.02, .019, .018), .2), 5, 0)
            for k in range(9 * r): x = R.uniform(-.75, .75); H.stone(o + V((x, -.62 + .25 * x * x + R.uniform(-.06, .1), .1 + .1 * (k % 3))), R.uniform(.08, .17), vary((.02, .019, .018), .25), 8, 1, .85)      # уголь у подножия
            H.put(M)
    cut(out, 'rocks', 4, 2, 4, 3, 2.5, 96, q)


ORE = [('iron', (.1, .125, .145), (.125, .085, .062)), ('copper', (.25, .1, .045), (.11, .14, .1)), ('coal', (.017, .0165, .017), (.035, .032, .03)), ('stone', (.175, .135, .085), (.115, .092, .064)), ('uranium', (.06, .125, .035), (.075, .08, .06))]


def ore(out, q):
    """Строка на руду, 3 степени богатства по 8 видов. Ячейка 2×2 клетки, середина клетки в центре."""
    M = mat('ore', .72, .5, 22, spec=.45)
    for r, (_, a, b) in enumerate(ORE):
        for v in range(24):
            R.seed(r * 100 + v); H = Heap(); o = V((v * 2.6 + 1, -r * 2.6 - 1, 0)); lv = v // 8; big = [.095, .125, .15][lv]
            for i in range([36, 60, 84][lv]):
                d = R.random() ** .6 * [.68, .72, .74][lv]; t = R.random() * math.tau; s = big * R.uniform(.35, 1.) * (1.1 - .55 * d); z = max(0, .5 - d) * [.0, .1, .3][lv]; H.stone(o + V((math.cos(t) * d, math.sin(t) * d, s * .35 + z * R.random())), s, vary(a if R.random() < .84 else b, .25), 7, 1, .85)
            H.put(M)
    cut(out, 'ore', 24, 5, 2.6, 2, 2, 48, q)


def decor(out, q):
    """Мелочи на земле, 8 в ряд, ячейка 1.5×1.5, основание в (.75, 1.05): 0 сочная трава, 1 сухая трава, 2 камешки, 3 камыш, 4 кустики."""
    G, S = mat('g', .75, trans=.25), mat('s', .95, .5, 20)
    for r in range(5):
        for v in range(8):
            R.seed(r * 50 + v + 3); H = Heap(); o = V((v * 2.5 + .75, -r * 2.5 - 1.05, 0))
            if r < 2:
                C = [[(.08, .11, .026), (.055, .085, .02), (.12, .13, .038)], [(.25, .19, .075), (.18, .135, .055), (.32, .25, .11)]][r]
                for _ in range(R.randint(45, 90)): a, e = R.random() * math.tau, R.uniform(.1, 1.); s = R.random() * .13; H.blade(o + V((math.cos(a) * s, math.sin(a) * s, 0)), V((math.cos(a) * e, math.sin(a) * e, 1)).normalized(), R.uniform(.009, .015), R.uniform(.18, .46), vary(R.choice(C), .3), .8)
                H.put(G)
            elif r == 2:
                c = R.choice([(.19, .16, .12), (.24, .19, .13), (.15, .13, .11)])
                for _ in range(R.randint(4, 13)): a, d = R.random() * 6.3, R.random() * .42; s = R.uniform(.025, .1); H.stone(o + V((math.cos(a) * d, math.sin(a) * d * .8, s * .3)), s, vary(c, .2), 7, 1)
                H.put(S)
            elif r == 3:
                for _ in range(26): a, e = R.random() * math.tau, R.uniform(.02, .3); p = o + V((R.uniform(-.3, .3), R.uniform(-.12, .12), 0)); H.blade(p, V((math.cos(a) * e, math.sin(a) * e, 1)).normalized(), .014, R.uniform(.4, .8), vary((.12, .13, .04), .3), .5)
                for _ in range(5): p = o + V((R.uniform(-.25, .25), R.uniform(-.1, .1), 0)); t = p + V((R.uniform(-.08, .08), 0, R.uniform(.55, .8))); H.limb(p, t, .009, .008, (.16, .13, .06), 4); H.limb(t - V((0, 0, .15)), t, .026, .022, (.07, .035, .015), 7)
                H.put(G)
            else:
                C = [(.07, .085, .025), (.13, .11, .035), (.16, .08, .03), (.06, .075, .035)][v % 4]
                for _ in range(1100): d = V((R.gauss(0, 1), R.gauss(0, 1), abs(R.gauss(0, .8)))).normalized(); p = o + V((d.x * .34, d.y * .28, d.z * .3)) * R.random() ** .3; H.leaf(p, d + V((0, 0, .3)), .02, R.uniform(.05, .085), vary(tuple(c * (.6 + 1.9 * p.z) for c in C), .3))
                H.put(G)
    cut(out, 'decor', 8, 5, 2.5, 1.5, 1.5, 64, q)


if __name__ == '__main__':
    what, out, q = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1
    reset(5)
    if what.startswith('soil'): soil(int(what[4]), out, q)
    else: globals()[what](out, q)

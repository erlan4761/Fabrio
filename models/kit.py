"""Набор деталей для объёмных моделей построек «Фабрио» (Blender как модуль Python: pip install bpy).

Единица длины — клетка. x вправо, y от зрителя, z вверх, центр постройки в нуле.
Камера ортогональная, смотрит с юга под углом ELEV; картинка растягивается по вертикали,
чтобы клетка на земле осталась квадратной.
"""
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix, noise

ELEV = math.radians(52)
V = Vector


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    _mats.clear()


# ---------- материалы ----------
_mats = {}


def _nodes(name):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputMaterial')
    b = t.nodes.new('ShaderNodeBsdfPrincipled')
    t.links.new(b.outputs[0], out.inputs[0])
    return m, t, b


def metal(color, wear=.85, rust=.85, rough=.5, bare=(.36, .34, .31), metallic=.35):
    """Крашеный металл: сбитая краска на рёбрах, потёки ржавчины, грязь в щелях и у земли."""
    key = (color, wear, rust, rough, bare, metallic)
    if key in _mats:
        return _mats[key]
    m, t, b = _nodes('metal')
    N, L = t.nodes.new, t.links.new

    def math_(op, a, c=None, d=None):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = op not in ('SUBTRACT',)
        for i, q in enumerate((a, c, d)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: L(q, n.inputs[i])
        return n.outputs[0]

    def ramp(v, lo, hi):
        n = N('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; L(v, n.inputs[0]); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi
        return n.outputs[0]

    def mix(f, a, c):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; L(f, n.inputs[0])
        for i, q in ((6, a), (7, c)):
            if isinstance(q, tuple): n.inputs[i].default_value = (*q, 1)
            else: L(q, n.inputs[i])
        return n.outputs[2]

    geo = N('ShaderNodeNewGeometry'); own = N('ShaderNodeTexCoord').outputs['Object']      # узор привязан к детали: в любой клетке листа и при повороте он одинаков

    def noisy(scale, stretch=(1, 1, 1), detail=6):
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L(own, mp.inputs[0])
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = .65; L(mp.outputs[0], n.inputs['Vector'])
        return n.outputs[0]

    big, fine, drip = noisy(2.2), noisy(13), noisy(9, (1, 1, .13))
    bev = N('ShaderNodeBevel'); bev.samples = 4; bev.inputs[0].default_value = .035
    dot = N('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L(bev.outputs[0], dot.inputs[0]); L(geo.outputs['Normal'], dot.inputs[1])
    edge = ramp(math_('ADD', math_('SUBTRACT', 1, dot.outputs['Value']), math_('MULTIPLY', math_('SUBTRACT', fine, .5), .16)), .1 - .07 * wear, .17 - .07 * wear)
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = .3
    crev = ramp(math_('ADD', math_('SUBTRACT', 1, ao.outputs['AO']), math_('MULTIPLY', math_('SUBTRACT', big, .5), .7)), .28, .8)
    sep = N('ShaderNodeSeparateXYZ'); L(own, sep.inputs[0])
    low = math_('MULTIPLY', ramp(math_('SUBTRACT', .5, sep.outputs[2]), 0, .6), ramp(big, .3, .6))
    rst = math_('MULTIPLY', ramp(math_('ADD', math_('MULTIPLY', drip, .6), math_('MULTIPLY', big, .4)), .62 - .16 * rust, .7 - .12 * rust), min(1, rust * 1.5))
    dark = tuple(c * .42 for c in color)
    col = mix(ramp(big, .32, .68), dark, color)
    col = mix(math_('MULTIPLY', ramp(fine, .45, .75), .35), col, tuple(min(1, c * 1.35 + .02) for c in color))
    rc = mix(ramp(fine, .35, .65), (.09, .035, .014), (.27, .11, .035))
    col = mix(rst, col, rc)
    col = mix(edge, col, bare)
    col = mix(math_('MULTIPLY', crev, .85), col, (.022, .016, .011))
    col = mix(math_('MULTIPLY', low, .6), col, (.11, .075, .04))
    L(col, b.inputs['Base Color'])
    me = N('ShaderNodeMapRange'); L(edge, me.inputs[0]); me.inputs[3].default_value = metallic; me.inputs[4].default_value = .85
    L(me.outputs[0], b.inputs['Metallic'])
    ro = N('ShaderNodeMapRange'); L(math_('ADD', math_('MULTIPLY', fine, .5), math_('MULTIPLY', rst, .5)), ro.inputs[0]); ro.inputs[3].default_value = rough - .17; ro.inputs[4].default_value = min(1, rough + .35)
    L(ro.outputs[0], b.inputs['Roughness'])
    bm = N('ShaderNodeBump'); bm.inputs['Strength'].default_value = .28; bm.inputs['Distance'].default_value = .02; L(math_('ADD', math_('MULTIPLY', fine, .6), math_('MULTIPLY', rst, .4)), bm.inputs['Height']); L(bm.outputs[0], b.inputs['Normal'])
    _mats[key] = m
    return m


def plain(color, rough=.7, metallic=0.):
    key = ('p', color, rough, metallic)
    if key not in _mats:
        m, t, b = _nodes('plain'); b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metallic; _mats[key] = m
    return _mats[key]


def glow(color, power=6):
    key = ('g', color, power)
    if key not in _mats:
        m, t, b = _nodes('glow'); b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = power; _mats[key] = m
    return _mats[key]


def fire(power=1.7):
    """Раскалённое нутро: пятна от тёмно-красного до жёлтого."""
    key = ('f', power)
    if key not in _mats:
        m, t, b = _nodes('fire'); g = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 4; t.links.new(g.outputs['Object'], n.inputs['Vector']); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(n.outputs[0], r.inputs[0])
        e = r.color_ramp.elements; e[0].position, e[0].color = .34, (.16, .006, 0, 1); e[1].position, e[1].color = .68, (1, .42, .03, 1); q = e.new(.5); q.color = (.95, .11, .004, 1)
        t.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = power; b.inputs['Base Color'].default_value = (.03, .01, .005, 1); _mats[key] = m
    return _mats[key]


def hazard():
    if 'hz' not in _mats:
        m = metal((.6, .36, .03), .7, .35).copy(); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); src = b.inputs['Base Color'].links[0].from_socket
        g = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Object'], s.inputs[0])
        a = t.nodes.new('ShaderNodeMath'); a.operation = 'ADD'; t.links.new(s.outputs[0], a.inputs[0]); t.links.new(s.outputs[2], a.inputs[1])
        w = t.nodes.new('ShaderNodeMath'); w.operation = 'PINGPONG'; t.links.new(a.outputs[0], w.inputs[0]); w.inputs[1].default_value = .1
        k = t.nodes.new('ShaderNodeMath'); k.operation = 'GREATER_THAN'; t.links.new(w.outputs[0], k.inputs[0]); k.inputs[1].default_value = .05
        x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; t.links.new(k.outputs[0], x.inputs[0]); t.links.new(src, x.inputs[6]); x.inputs[7].default_value = (.018, .016, .014, 1); t.links.new(x.outputs[2], b.inputs['Base Color']); _mats['hz'] = m
    return _mats['hz']


STEEL = lambda: metal((.23, .235, .23), .8, .35, .42, (.5, .49, .46), .8)
IRON = lambda: metal((.075, .075, .075), .6, .5, .5, (.3, .28, .25), .6)
RUST = lambda: metal((.2, .085, .035), .5, 1., .7)
COPPER = lambda: metal((.42, .17, .07), .7, .25, .38, (.7, .36, .2), .85)
BRASS = lambda: metal((.45, .28, .08), .7, .3, .38, (.7, .5, .2), .8)
RUBBER = lambda: plain((.018, .017, .016), .75)
VOID = lambda: plain((.006, .006, .006), .95)


# ---------- детали ----------
def _add(me, mat, bev=0., smooth=True, seg=2):
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bev:
        q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(32); q.harden_normals = True
    return o


def poly(pts, h, mat, z=0., bev=.03, mtx=None):
    """Призма по контуру: pts в плоскости xy, высота h."""
    bm = bmesh.new(); lo = [bm.verts.new((x, y, z)) for x, y in pts]; hi = [bm.verts.new((x, y, z + h)) for x, y in pts]; n = len(pts)
    bm.faces.new(hi); bm.faces.new(lo[::-1])
    for i in range(n): bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    if mtx: me.transform(mtx)
    return _add(me, mat, bev)


def box(c, s, mat, bev=.03, rot=(0, 0, 0)):
    x, y, z = (q / 2 for q in s)
    from mathutils import Euler
    return poly([(-x, -y), (x, -y), (x, y), (-x, y)], s[2], mat, -z, min(bev, min(s) * .3), Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())


def frame(a, b):
    a, b = V(a), V(b); return Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), (b - a).length


def lathe(a, b, prof, mat, n=48, bev=0.):
    """Тело вращения вокруг оси a→b. prof: (доля длины, радиус)."""
    f, l = frame(a, b); bm = bmesh.new(); rings = [[bm.verts.new((math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, t * l)) for i in range(n)] for t, r in prof]
    for p, q in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((p[i], p[(i + 1) % n], q[(i + 1) % n], q[i]))
    if prof[0][1] > 1e-4: bm.faces.new(rings[0][::-1])
    if prof[-1][1] > 1e-4: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(f)
    return _add(me, mat, bev)


def cyl(a, b, r, mat, r2=None, n=40, bev=.02):
    return lathe(a, b, [(0, r), (1, r if r2 is None else r2)], mat, n, min(bev, r * .3))


def ring(a, b, r, w, mat, n=56, bev=.015):
    """Труба с толстой стенкой: внешний радиус r, стенка w."""
    f, l = frame(a, b); bm = bmesh.new(); P = [(r, 0), (r, l), (r - w, l), (r - w, 0)]
    R = [[bm.verts.new((math.cos(i / n * math.tau) * q, math.sin(i / n * math.tau) * q, z)) for i in range(n)] for q, z in P]
    for k in range(4):
        for i in range(n): bm.faces.new((R[k][i], R[k][(i + 1) % n], R[(k + 1) % 4][(i + 1) % n], R[(k + 1) % 4][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(f)
    return _add(me, mat, bev)


def ball(c, r, mat, squash=1.):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=r); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation(c) @ Matrix.Diagonal((1, 1, squash, 1)))
    return _add(me, mat)


def path(pts, k=8, r=.2):
    """Ломаная со скруглёнными углами."""
    P = [V(p) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = (a - b), (c - b); d = min(r, u.length * .48, v.length * .48); s, e = b + u.normalized() * d, b + v.normalized() * d
        out += [s.lerp(b, t / k).lerp(b.lerp(e, t / k), t / k) for t in range(k + 1)]
    return out + [P[-1]]


def tube(pts, r, mat, bend=.2):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True; P = path(pts, r=bend); s = cu.splines.new('POLY'); s.points.add(len(P) - 1)
    for q, p in zip(s.points, P): q.co = (*p, 1); 
    s.use_smooth = True; cu.materials.append(mat); o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); return o


def pipe(pts, r, mat, bend=.2, flange=True):
    """Труба с фланцами на концах и у поворотов."""
    tube(pts, r, mat, bend); P = [V(p) for p in pts]
    if flange:
        for a, b in ((P[0], P[1]), (P[-1], P[-2])): d = (b - a).normalized(); cyl(a, a + d * r * .7, r * 1.45, mat, n=20, bev=.01)


def hose(pts, r, mat, step=None, bend=.3):
    """Гофрированный рукав: кольца вдоль пути."""
    P = path(pts, 10, bend); tube(pts, r * .82, RUBBER(), bend); step = step or r * .75; acc = 0
    for a, b in zip(P, P[1:]):
        d = b - a; l = d.length
        while acc < l: q = a + d * (acc / l); u = d.normalized() * step * .3; cyl(q - u, q + u, r, mat, n=18, bev=.006); acc += step
        acc -= l


def cable(a, b, sag=.25, r=.02, mat=None):
    a, b = V(a), V(b); tube([a.lerp(b, t / 8) - V((0, 0, sag * 4 * (t / 8) * (1 - t / 8))) for t in range(9)], r, mat or RUBBER(), .03)


def bolts(c, r, n, axis=(0, 0, 1), s=.03, mat=None, a0=0.):
    c, axis = V(c), V(axis).normalized(); q = axis.to_track_quat('Z', 'Y'); mat = mat or STEEL()
    for i in range(n): a = a0 + i / n * math.tau; p = c + q @ V((math.cos(a) * r, math.sin(a) * r, 0)); cyl(p, p + axis * s * .9, s, mat, n=6, bev=.004)


def gear(c, R, h, n, mat, axis=(0, 0, 1), a0=0., hub=.3, holes=5):
    pts = []
    for i in range(n):
        for d, r in ((-.27, .86), (-.17, 1), (.17, 1), (.27, .86)): a = a0 + (i + d) / n * math.tau; pts.append((math.cos(a) * R * r, math.sin(a) * R * r))
    f, _ = frame(c, V(c) + V(axis)); poly(pts, h, mat, 0, .012, f)
    for i in range(holes): a = a0 + i / holes * math.tau; p = f @ V((math.cos(a) * R * .55, math.sin(a) * R * .55, h * .6)); cyl(p, p + V(axis) * h * .45, R * .15, VOID(), n=20, bev=0)
    cyl(f @ V((0, 0, 0)), f @ V((0, 0, h * 1.5)), R * hub, STEEL(), n=24)


def vent(c, s, n, mat, rot=0.):
    """Решётка с жалюзи на передней стенке."""
    m = Matrix.Translation(c) @ Matrix.Rotation(rot, 4, 'Z'); w, h = s; poly([(-w / 2, -.02), (w / 2, -.02), (w / 2, .02), (-w / 2, .02)], h, VOID(), -h / 2, 0, m)
    for i in range(n): box(m @ V((0, -.03, -h / 2 + (i + .5) * h / n)), (w * .94, .05, h / n * .38), mat, .006, (.6, 0, rot))


def piston(a, b, r, body, k=.55):
    a, b = V(a), V(b); m = a.lerp(b, k); cyl(a, m, r, body, n=24); cyl(m - (b - a).normalized() * .05, m, r * 1.2, IRON(), n=24); cyl(m, b, r * .5, plain((.75, .75, .75), .15, 1), n=20)
    for p in (a, b): ball(p, r * 1.05, IRON())


def arm(p, elbow, tip, r, col):
    """Рука-манипулятор: тумба, плечо, предплечье, кисть."""
    p, elbow, tip = V(p), V(elbow), V(tip); side = (tip - p).cross(V((0, 0, 1))).normalized() * r * 1.5; cyl(p, p + V((0, 0, r * 1.6)), r * 2.1, IRON(), n=28); s = p + V((0, 0, r * 2.4)); cyl(s - side, s + side, r * 1.5, col, n=28); cyl(elbow - side * .9, elbow + side * .9, r * 1.25, col, n=28)
    for q in (-.6, .6): f = side * q; cyl(s + f, elbow + f, r * .62, col, n=16)
    cyl(elbow, tip, r * .95, col, r * .55, n=20); tube([s + V((0, 0, r)), s.lerp(elbow, .5) + V((0, 0, r * 2.6)), elbow + V((0, 0, r * 1.5)), elbow.lerp(tip, .7) + V((0, 0, r * 1.2))], r * .22, RUBBER()); ball(tip, r * .8, STEEL())
    d = (tip - elbow).normalized()
    for q in (-1, 1): cyl(tip + side * q * .35, tip + d * r * 2.2 + side * q * .2, r * .28, STEEL(), r * .12, n=10)


def skirt(r, z0, z1, a0=195, a1=345, n=9, mat=None, seed=5):
    """Обвеска круглой стенки: накладки, рёбра, короткие трубки, заклёпки. Углы в градусах, 270 — к зрителю."""
    q = random.Random(seed); mat = mat or IRON(); h = z1 - z0
    for k in range(n):
        a = math.radians(a0 + (a1 - a0) * (k + .5) / n); d = V((math.cos(a), math.sin(a), 0)); u = V((-d.y, d.x, 0)); w = r * math.radians(a1 - a0) / n; t = (k + seed) % 4; m = V((0, 0, (z0 + z1) / 2))
        if t == 0:
            box(d * r + m, (.07, w * .72, h * .9), mat, .012, (0, 0, a))
            for x in (-.28, .28):
                for y in (-.36, .36): p = d * (r + .035) + m + u * w * x + V((0, 0, h * y)); cyl(p, p + d * .02, .018, STEEL(), n=6, bev=.003)
        elif t == 1:
            for x in (-.24, 0, .24): p = d * (r + .035) + u * w * x; tube([p + V((0, 0, z0)), p + V((0, 0, z1))], .028, COPPER() if x else RUST(), .05)
            for z in (.25, .75): box(d * (r + .04) + V((0, 0, z0 + h * z)), (.08, w * .75, .035), mat, .006, (0, 0, a))
        elif t == 2:
            box(d * r + m, (.12, w * .6, h * .55), mat, .015, (0, 0, a))
            for i in range(4): box(d * (r + .06) + m + V((0, 0, h * (.18 - .12 * i))), (.03, w * .46, h * .05), STEEL(), .004, (0, .5, a))
        else:
            box(d * r + m, (.16, .06, h), mat, .012, (0, 0, a)); p = d * (r + .05) + u * w * .3 + m; cyl(p, p + d * .05, w * .2, q.choice((RUST, STEEL, BRASS))(), n=18, bev=.008)


def lamp(c, col, r=.045):
    c = V(c); cyl(c, c + V((0, -.03, 0)), r * 1.4, IRON(), n=16, bev=.005); ball(c + V((0, -.035, 0)), r, glow(col, 3))


def rubble(c, r, n, col=(.13, .09, .055), size=.09):
    """Насыпь и камни вокруг места работы."""
    m = metal(col, 0, 0, .9, metallic=0)
    for _ in range(n):
        a, q = random.random() * math.tau, r * math.sqrt(random.random()); s = size * random.uniform(.35, 1.1); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=s)
        o = V((random.random() * 99, 0, 0))
        for v in bm.verts: v.co *= 1 + .45 * noise.noise(v.co * (1.6 / s) + o)
        me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation((c[0] + math.cos(a) * q, c[1] + math.sin(a) * q, c[2] + s * .3))); _add(me, m, smooth=False)


# ---------- съёмка ----------
def shoot(file, w=3., h=3., px=128, pad=.6, up=1.2, samples=48, shadow=True, crop=None):
    """Снимок w×h клеток, поле pad вокруг и ещё up клеток сверху. Клетка = px точек."""
    sc = bpy.context.scene; W, H = w + pad * 2, h + pad * 2 + up; cy = up / 2                       # центр кадра на земле
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
    d = V((0, -math.cos(ELEV), math.sin(ELEV))); o.location = V((0, cy, 0)) + d * 30; o.rotation_euler = (math.pi / 2 - ELEV, 0, 0); cam.clip_end = 100
    r = sc.render; r.resolution_x = round(W * px); r.resolution_y = round(H * px * math.sin(ELEV)); r.resolution_percentage = 100; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = W
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 4.6; sun.angle = .05; sun.color = (1, .93, .82); so = bpy.data.objects.new('s', sun); so.rotation_euler = V((.95, .42, -1.45)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(so)
    fl = bpy.data.lights.new('f', 'SUN'); fl.energy = .9; fl.angle = 1.2; fl.color = (.75, .85, 1); fl.use_shadow = False; fo = bpy.data.objects.new('f', fl); fo.rotation_euler = V((-.5, 1, -.7)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(fo)
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .7, .8, 1); bg.inputs[1].default_value = .55
    if shadow:
        g = poly([(-60, -60), (60, -60), (60, 60), (-60, 60)], .001, plain((.3, .25, .18), 1), -.002, 0); g.is_shadow_catcher = True
    import addon_utils; addon_utils.enable('cycles'); r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
    if crop:                       # снять только часть кадра: x0, y0, x1, y1 в клетках от левого верхнего угла
        r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = crop[0] / W, crop[2] / W, 1 - crop[3] / H, 1 - crop[1] / H
    r.filepath = file; bpy.ops.render.render(write_still=True)
    from PIL import Image, ImageFilter
    im = Image.open(file); im = im.resize((im.width, round(H * px)), Image.LANCZOS); a = im.getchannel('A'); q = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.6, 70, 2)); q.putalpha(a); q.save(file)

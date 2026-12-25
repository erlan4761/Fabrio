"""Третья партия: персонаж, жуки, черви, гнездо и разбитый корабль. Эскиз: python wave3.py файл.png [x0 y0 x1 y1]"""
import sys
from kit import *
from kit import _add, _mats, _nodes
from mathutils import Euler
from wave1 import *

R = random.Random(4)


# ---------- живая ткань ----------
def hide(c1, c2, scale=5., rough=.42, bump=.35, vein=None, coat=.25, emit=0., pores=22.):
    """Шкура или хитин: пятна двух цветов, поры, влажный блеск, грязь снизу."""
    key = ('hide', c1, c2, scale, rough, bump, vein, coat, emit, pores)
    if key in _mats: return _mats[key]
    m, t, b = _nodes('hide'); N, L = t.nodes.new, t.links.new; g = N('ShaderNodeTexCoord')
    def noise(s, d=5):
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; L(g.outputs['Object'], n.inputs['Vector']); return n.outputs[0]
    def ramp(v, lo, hi):
        n = N('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; L(v, n.inputs[0]); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; return n.outputs[0]
    def mix(f, a, c):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; L(f, n.inputs[0])
        for i, q in ((6, a), (7, c)):
            if isinstance(q, tuple): n.inputs[i].default_value = (*q, 1)
            else: L(q, n.inputs[i])
        return n.outputs[2]
    col = mix(ramp(noise(scale), .38, .62), c1, c2); vo = N('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = pores; L(g.outputs['Object'], vo.inputs['Vector'])
    ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 4
    if vein:
        w = N('ShaderNodeTexVoronoi'); w.feature = 'DISTANCE_TO_EDGE'; w.inputs['Scale'].default_value = scale * 1.1; L(g.outputs['Object'], w.inputs['Vector']); col = mix(ramp(w.outputs[0], .07, .0), col, vein)
    if c1 != c2 and pores < 50:      # светлые сколы на рёбрах и въевшаяся грязь
        ge = N('ShaderNodeNewGeometry'); col = mix(ramp(ge.outputs['Pointiness'], .51, .6), col, tuple(min(1, q * 1.7 + .05) for q in c1)); col = mix(ramp(noise(scale * 4, 8), .5, .72), col, tuple(q * .35 + z for q, z in zip(c2, (.02, .014, .008))))
    col = mix(ramp(ao.outputs[1], .75, .2), col, tuple(q * .22 for q in c1)); L(col, b.inputs['Base Color'])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02; L(noise(pores * .8, 6) if pores < 50 else vo.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    mr = N('ShaderNodeMapRange'); L(noise(scale * 3), mr.inputs[0]); mr.inputs[3].default_value = max(.05, rough - .2); mr.inputs[4].default_value = min(1, rough + .25); L(mr.outputs[0], b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .25
    if emit: L(col, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m; return m


def cloth(c, rough=.85):
    return hide(c, tuple(q * .68 for q in c), 7, rough, .18, None, 0., 0., 60.)


def flesh(B, mat, voxel=.03, smooth=6):
    """Слитая форма из эллипсоидов B = [(центр, радиусы[, поворот])]."""
    bm = bmesh.new()
    for c, r, *q in B:
        r = (r, r, r) if isinstance(r, (int, float)) else r; m = Matrix.Translation(c) @ (Euler(q[0]).to_matrix().to_4x4() if q else Matrix()) @ Matrix.Diagonal((*r, 1)); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=m)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o)
    a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return _add(out, mat)


def chain(P, Q, k=6):
    """Капсула переменной толщины через точки P с радиусами Q, для flesh."""
    out = []
    for (a, b), (r, s) in zip(zip(P, P[1:]), zip(Q, Q[1:])): a, b = V(a), V(b); out += [(a.lerp(b, i / k), r + (s - r) * i / k) for i in range(k + 1)]
    return out


def horn(P, Q, mat, r=.3):
    """Рог, коготь, лапа: сужающаяся трубка по точкам."""
    cu = bpy.data.curves.new('h', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 5; cu.use_fill_caps = True; pts = path(P, 6, r); L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + (b - a).length)
    s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); n = len(Q) - 1
    for q, p, l in zip(s.points, pts, L): f = l / L[-1] * n; i = min(int(f), n - 1); q.co = (*p, 1); q.radius = Q[i] + (Q[i + 1] - Q[i]) * (f - i)
    s.use_smooth = True; cu.materials.append(mat); o = bpy.data.objects.new('h', cu); bpy.context.scene.collection.objects.link(o); return o


def plate(c, r, mat, tilt=.4, ribs=5, thick=.045):
    """Щиток панциря: спереди прижат, сзади приподнят, с продольными рёбрами и зубчатым краем."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=36, radius=1); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < .02 or v.co.y > .62 + .1 * math.cos(v.co.x * ribs * 3.4)], context='VERTS')
    for v in bm.verts: k = max(0, v.co.y + .5); q = 1 + .1 * math.exp(-(v.co.x * 9) ** 2) * min(1, k) + .025 * abs(math.cos(v.co.x * ribs * 1.7)) * min(1, k); v.co.z *= q; v.co.x *= 1 + .06 * k
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation(c) @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((*r, 1))); o = _add(me, mat); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = thick; return o


def shell(c, r, mat, rot=(0, 0, 0), cut=-.15, thick=.03, ridge=0):
    """Пластина панциря: верх эллипсоида с толщиной."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut], context='VERTS')
    for v in bm.verts: v.co *= 1 + ridge * max(0, math.cos(math.atan2(v.co.y, v.co.x) * 2)) * max(0, v.co.z) * .4 + (.02 * math.sin(v.co.x * 9) if ridge else 0)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1))); o = _add(me, mat); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; return o


def group(f, x, y, yaw=0., k=1., z=0.):
    """Собирает f() и ставит целиком: поворот, размер, место."""
    old = set(bpy.data.objects); f(); m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(k, 4)
    for o in set(bpy.data.objects) - old: o.matrix_world = m @ o.matrix_basis


# ---------- персонаж ----------
# ткань, пластины, вставки, свет
SUIT = {'base': ((.5, .46, .38), (.55, .53, .47), (.5, .13, .02), (1, .5, .1)), 'light': ((.2, .2, .17), (.42, .43, .42), (.5, .28, .03), (1, .6, .15)), 'heavy': ((.12, .1, .08), (.36, .2, .1), (.3, .3, .3), (1, .8, .4)),
        'modular': ((.13, .14, .15), (.3, .33, .35), (.6, .24, .02), (1, .5, .1)), 'power': ((.05, .055, .06), (.55, .33, .03), (.1, .1, .1), (.1, .7, 1)), 'power2': ((.04, .045, .05), (.05, .22, .23), (.5, .16, .03), (1, .3, .08))}


def person(kind='base', walk=None, tool=None, swing=.0):
    """Учёный в скафандре, рост 1.45, лицом к зрителю (-y). walk — фаза шага (None — стоит), swing — наклон замаха киркой."""
    a, b, c, e = SUIT[kind]; f, p, q, dark = cloth(a), metal(b, .8, .3, .45), metal(c, .7, .3), cloth((.05, .048, .045)); big = kind in ('heavy', 'power', 'power2'); s, up = (0, 0) if walk is None else (math.sin(walk) * .23, math.cos(walk) * .13); dip = abs(s) * .16
    hip = [V((x, 0, .7 - dip)) for x in (-.085, .085)]; ft = [V((-.1, -s, .08 + max(0, up))), V((.1, s, .08 + max(0, -up)))]; kn = [h.lerp(t, .5) + V((0, -.05 - q * .9, .02)) for h, t, q in zip(hip, ft, (max(0, up), max(0, -up)))]
    B = [((0, .01, 1.03), (.185, .125, .16)), ((0, .01, .88), (.15, .11, .14)), ((0, .01, .74), (.155, .115, .1))]
    for h, k, t in zip(hip, kn, ft): B += chain([h, k, t + V((0, .02, .06))], [.085, .066, .058])
    sh = [V((x, .01, 1.12)) for x in (-.215, .215)]
    if tool == 'gun' or callable(tool): el = [V((-.25, -.08, .9)), V((.28, -.12, .92))]; hd = [V((-.03, -.27, .92)), V((.13, -.4, .97))]
    elif tool == 'pick': T = lambda v: V((0, 0, 1.1)) + Matrix.Rotation(swing, 3, 'X') @ (V(v) - V((0, 0, 1.1))); hd = [T((-.1, -.24, 1.1)), T((.1, -.3, 1.26))]; el = [h.lerp(t, .5) + V((x * .09, .02, -.08)) for h, t, x in zip(sh, hd, (-1, 1))]
    else: el = [V((-.29, .03 + s * .4, .92)), V((.29, .03 - s * .4, .92))]; hd = [V((-.27, -.08 + s, .77)), V((.27, -.08 - s, .77))]
    for h, k, t in zip(sh, el, hd): B += chain([h, k, t], [.075, .058, .048])
    flesh(B, f, .016, 3)
    for k, t, h in zip(kn, ft, hip):
        d = (k - h).normalized(); shell(k + V((0, -.03, 0)), (.066, .05, .075), p, (math.pi / 2 - .1, 0, 0), -.1, .012); cyl(t + V((0, .02, .03)), t + V((0, .02, .14)), .074, dark, .066, n=24); flesh([(t + V((0, -.04, -.02)), (.068, .12, .055)), (t + V((0, .03, .0)), (.07, .075, .07))], dark, .016, 2); box(t + V((0, -.035, -.062)), (.14, .27, .03), RUBBER(), .012)
        ring(h.lerp(k, .5) - d * .02, h.lerp(k, .5) + d * .02, .088, .02, dark, 24, .004)
    for i, (h, k, t) in enumerate(zip(sh, el, hd)):
        w = 1.25 if big else 1.; x = (-1, 1)[i]; shell(h + V((x * .015, 0, .01)), (.083 * w, .09 * w, .085 * w), p, (0, x * .6, 0), .0, .014); d = (t - k).normalized(); cyl(k.lerp(t, .3), k.lerp(t, .78), .062 * (w ** .5), p, .055, n=24, bev=.012); ball(t + d * .035, .056, dark); ring(t - d * .035, t - d * .005, .062, .014, q, 24, .004)
        if big: ring(h + V((x * .03, 0, .05)), h + V((x * .05, 0, .075)), .115, .022, q, 28, .006)
    # грудь: пластина, прибор, шланги, ремни
    shell((0, -.035, 1.04), (.17, .115, .15), p, (math.pi / 2 - .15, 0, 0), .1, .016); box((0, -.158, 1.04), (.13, .03, .1), IRON(), .012); cyl((0, -.17, 1.045), (0, -.185, 1.045), .034, glow(e, 4), n=24, bev=.003); ring((0, -.168, 1.045), (0, -.19, 1.045), .044, .012, STEEL(), 24, .003)
    for x in (-.115, .115): box((x, -.12, .99), (.035, .03, .24), dark, .008, (.05, 0, 0))
    ring((0, .01, .79), (0, .01, .835), .168, .03, dark, 40, .008); box((0, -.158, .812), (.075, .025, .05), q, .008)
    for x, y in ((-.15, -.07), (.15, -.07), (-.165, .06), (.165, .06)): box((x, y, .77), (.07, .07, .095), dark, .014, (0, 0, x * y * 60))
    # ранец
    box((0, .19, 1.02), (.3, .13, .34), p, .035); box((0, .19, 1.2), (.24, .1, .05), IRON(), .015); [cyl((x, .27, .88), (x, .27, 1.15), .05, q, n=24) for x in (-.075, .075)]; [ball((x, .27, 1.15), .05, q) for x in (-.075, .075)]; box((0, .27, 1.02), (.27, .115, .025), IRON(), .006);
    [hose([(x * .5, .2, 1.2), (x, .12, 1.24), (x * 1.05, -.05, 1.2), (x * .6, -.14, 1.1)], .016, RUBBER()) for x in (-.15, .15)]; lamp((.12, .26, 1.18), e, .014)
    # шлем: купол, тёмное стекло, фонари, антенна
    ring((0, 0, 1.17), (0, 0, 1.215), .135, .035, STEEL(), 40, .008); flesh([((0, .01, 1.34), (.155, .165, .165)), ((0, -.02, 1.27), (.135, .14, .1))], p, .014, 3); glass = plain((.012, .05, .065), .05, .4); flesh([((0, -.085, 1.325), (.13, .112, .105))], glass, .012, 2)
    shell((0, -.03, 1.35), (.15, .15, .155), q, (.5, 0, 0), .8, .012); [cyl((x, .0, 1.33), (x * 1.22, .0, 1.33), .05, IRON(), n=24) for x in (-.15, .15)]; [(cyl((x, -.1, 1.42), (x, -.15, 1.415), .024, IRON(), n=16), cyl((x, -.15, 1.415), (x, -.156, 1.414), .018, glow((1, .9, .7), 6), n=16)) for x in (-.12, .12)]
    cyl((.18, .03, 1.34), (.185, .05, 1.6), .006, IRON(), n=8); ball((.185, .05, 1.61), .015, glow((1, .15, .05), 3))
    if tool == 'gun':
        g, w = IRON(), wood(1); box((.05, -.32, .95), (.07, .4, .085), g, .012, (0, 0, .5)); u = V((math.sin(-.5) * -1, -math.cos(.5), 0)); o = V((.05, -.32, .96)); cyl(o + u * .18, o + u * .52, .02, STEEL(), n=16); cyl(o + u * .2, o + u * .42, .032, g, n=16); box(o - u * .28 - V((0, 0, .02)), (.05, .2, .09), w, .014, (0, 0, .5)); box(o + u * .08 - V((0, 0, .1)), (.035, .07, .14), g, .008, (.2, 0, .5)); cyl(o - u * .02 + V((0, 0, .06)), o + u * .14 + V((0, 0, .06)), .02, g, n=16)
    if callable(tool): group(tool, .06, -.33, -1.07, 1, .96)                     # оружие из wave6: ствол вправо, рукоять в нуле
    if tool == 'pick':
        e, t = hd[1] - hd[0], hd[0]; e.normalize(); u, v = t - e * .1, t + e * .62; cyl(u, v, .02, wood(1), n=12); d = e; n = d.cross(V((1, 0, 0))).normalized(); horn([v + n * .26 - d * .1, v + n * .14 - d * .02, v, v - n * .14 - d * .02, v - n * .26 - d * .1], [.006, .024, .034, .024, .006], STEEL(), .1); cyl(v - d * .04, v + d * .04, .036, IRON(), n=16)


# ---------- жуки ----------
CHITIN = [((.14, .085, .04), (.06, .036, .02), (.26, .19, .11)), ((.15, .028, .016), (.05, .012, .009), (.24, .11, .06)), ((.036, .058, .09), (.016, .023, .036), (.16, .2, .23)), ((.05, .072, .026), (.02, .03, .014), (.2, .22, .12))]
BONE = lambda: hide((.55, .46, .3), (.36, .27, .15), 6, .4, .2, None, .3)


def legs(mat, dark, t=0., R0=.86, h=.36):
    """Шесть суставчатых лап; t — фаза шага."""
    for sx in (-1, 1):
        for i, (y, ang) in enumerate(((-.28, -.75), (0., .05), (.26, .8))):
            w = math.sin(t + (i + (sx > 0)) * math.pi); d = V((sx * math.cos(ang), math.sin(ang) + w * .16, 0)); o = V((sx * .2, y, .33)); k = o + d * R0 * .42 + V((0, 0, h * .75)); f = o + d * R0 + V((0, 0, -.33 + max(0, w) * .12)); m = k.lerp(f, .55) + d * .05
            horn([o, o + d * .12 + V((0, 0, .05)), k], [.08, .105, .065], mat, .06); ball(k, .07, dark); horn([k, k.lerp(m, .5), m, f], [.055, .085, .05, .008], mat, .15)
            for q in (.25, .5, .75): z = o.lerp(k, q); horn([z + V((0, 0, .05)), z + V((0, 0, .13)) + d * .04], [.022, .002], dark)


def biter(k=0, t=0.):
    """Кусака: горбатый панцирь из пластин, жвала-серпы. Головой к -y."""
    a, b, c = CHITIN[k]; m, d, l = hide(a, b, 4.5, .4, .4, None, .35), hide(b, tuple(q * .5 for q in b), 6, .45, .4), hide(c, a, 7, .45, .3); bone = BONE()
    flesh([((0, .3, .33), (.36, .42, .24)), ((0, -.22, .33), (.31, .27, .22)), ((0, .7, .3), (.17, .2, .13))], d, .03)
    for i, (y, w, h, z) in enumerate(((.6, .27, .24, .28), (.4, .36, .32, .3), (.18, .42, .38, .32), (-.06, .43, .39, .33))): plate((0, y, z), (w, .32, h), m, .38, 5, .06)
    plate((0, -.3, .32), (.38, .3, .33), l, .16, 3)
    for y, z, r in ((.52, .6, .1), (.27, .7, .13), (.02, .72, .13), (-.24, .64, .1)): horn([(0, y, z - .05), (0, y + .05, z + r * .8), (0, y + .13, z + r * 1.4)], [.05, .03, .003], bone)
    for sx in (-1, 1):
        for y, z in ((.45, .45), (.2, .5), (-.06, .5)): horn([(sx * .36, y, z - .06), (sx * .5, y + .06, z - .02), (sx * .57, y + .16, z + .06)], [.045, .026, .003], bone)
    flesh([((0, -.55, .34), (.2, .2, .15)), ((0, -.68, .28), (.14, .12, .1)), ((-.12, -.58, .4), .08), ((.12, -.58, .4), .08)], m, .022); plate((0, -.56, .33), (.23, .21, .2), m, .2, 3, .03)
    for sx in (-1, 1):
        j = 1 + .16 * math.sin(t); horn([(sx * .11, -.7, .27), (sx * .27 * j, -.86, .27), (sx * .22 * j, -1.06, .25), (sx * (.04 + .25 * (j - .84)), -1.13, .23)], [.06, .058, .04, .004], bone, .14); [horn([(sx * x, y, .26), (sx * (x - .07), y - .01, .25)], [.022, .002], bone) for x, y in ((.235, -.92), (.205, -1.02))]
        horn([(sx * .06, -.76, .22), (sx * .09, -.88, .15), (sx * .03, -.92, .1)], [.035, .025, .004], d, .05)
        for x, y, z, r in ((.13, -.7, .41, .036), (.075, -.74, .4, .025), (.17, -.63, .43, .022)): ball((sx * x, y, z), r, glow((1, .42, .03), 2.2))
        horn([(sx * .07, -.7, .44), (sx * .2, -.85, .6), (sx * .33, -1.05, .56)], [.014, .01, .003], d, .15)
    legs(m, d, t)


def spitter(k=0, t=0.):
    """Плевака: тонкая шея, раздутый мешок с кислотой."""
    a, b, c = CHITIN[k]; m, d, l = hide(a, b, 4.5, .4, .4, None, .35), hide(b, tuple(q * .5 for q in b), 6, .45, .4), hide(c, a, 7, .45, .3); bone = BONE(); sac = hide((.2, .25, .025), (.34, .32, .05), 3.2, .3, .3, None, .8, .05, 9)
    flesh([((0, .42, .46), (.34, .4, .31)), ((-.19, .3, .5), .2), ((.2, .34, .5), .21), ((.05, .66, .44), .22), ((-.1, .62, .5), .2)], sac, .03, 5); flesh([((0, -.1, .36), (.2, .28, .16)), ((0, .35, .26), (.25, .4, .12))], d, .03)
    for y, w, h in ((.72, .24, .3), (.42, .1, .37), (.12, .27, .33)): plate((0, y, .42), (w, .13, h), m, .1, 5, .04)
    for i, y in enumerate((-.02, -.18, -.34)): plate((0, y, .34 + i * .03), (.33 - i * .05, .2, .3 - i * .03), m, .3, 3); horn([(0, y, .58), (0, y + .06, .7), (0, y + .15, .76)], [.036, .022, .003], bone)
    flesh(chain([(0, -.3, .4), (0, -.5, .5), (0, -.68, .47)], [.14, .11, .13]) + [((0, -.78, .45), (.12, .14, .1))], m, .02); ring((0, -.86, .43), (0, -.95, .41), .1, .035, d, 28, .015); cyl((0, -.87, .43), (0, -.9, .425), .068, hide((.4, .6, .03), (.5, .6, .05), 5, .15, .1, None, 1., .8), n=24)
    for i in range(7): q = i / 7 * math.tau; v = V((math.cos(q), 0, math.sin(q))); o = V((0, -.92, .42)); horn([o + v * .09, o + v * .1 + V((0, -.07, 0)), o + v * .05 + V((0, -.13, 0))], [.022, .016, .002], bone, .04)
    for sx in (-1, 1):
        for x, y, z, r in ((.1, -.76, .54, .034), (.06, -.84, .53, .022)): ball((sx * x, y, z), r, glow((1, .12, .03), 2.4))
        horn([(sx * .1, -.62, .55), (sx * .2, -.55, .68), (sx * .18, -.42, .78)], [.032, .02, .003], bone, .1)
    legs(m, d, t, .84, .42)


def worm(k=0, bend=0., mud=True, body=True):
    """Червь: торчит из взрытой земли, пасть лепестками с зубами; bend — наклон вбок."""
    if mud: hole(k)
    if not body: return
    a, b, c = (((.3, .11, .1), (.16, .05, .05), (.4, .2, .16)),) [0] if k == 0 else CHITIN[k]; m, d, bone = hide(a, b, 4, .35, .45, None, .5), hide(b, tuple(q * .5 for q in b), 6, .4, .4), BONE(); skin = hide(c, a, 5, .3, .3, b, .5)
    P = [V((0, .1, -.15)), V((bend * .1, .16, .5)), V((bend * .5, .1, 1.05)), V((bend * .9, -.22, 1.42)), V((bend, -.56, 1.38))]; S = path(P, 10, .6); L = [0]
    for u, v in zip(S, S[1:]): L.append(L[-1] + (v - u).length)
    def at(f):
        x = f * L[-1]; i = max(j for j in range(len(L) - 1) if L[j] <= x); q = (x - L[i]) / max(1e-6, L[i + 1] - L[i]); return S[i].lerp(S[i + 1], q), (S[i + 1] - S[i]).normalized()
    n = 15; rad = lambda f: .42 - .2 * f + .07 * math.sin(f * math.pi)
    for i in range(n): f = i / n; p, v = at(f); r = rad(f); lathe(p - v * .03, p + v * L[-1] / n * 1.25, [(0, r * .84), (.18, r * 1.0), (.55, r * 1.03), (.85, r * .93), (1, r * .74)], m if i % 3 else skin, 48)
    for i in range(1, n - 1, 2):
        p, v = at((i + .5) / n); r = rad(i / n); up = V((0, 1, .4)); up = (up - v * up.dot(v)).normalized(); s = v.cross(up)
        for q in ((-.9, 0, .9) if k else (0,)): w = up * math.cos(q) + s * math.sin(q); horn([p + w * r * .9, p + w * (r + .1), p + w * (r + .16 + .04 * k) - v * .08], [.05, .035, .003], bone, .06)
    p, v = at(.985); u = v.cross(V((1, 0, 0))).normalized(); s = v.cross(u); r = .27; ring(p - v * .02, p + v * .1, r, .1, skin, 40, .04); cyl(p + v * .0, p + v * .02, r * .75, hide((.3, .02, .02), (.12, .01, .01), 6, .25, .3, None, .8), n=32); ball(p + v * .03, .075, glow((.55, .8, .06), 1.6))
    for i in range(12): q = i / 12 * math.tau; w = u * math.cos(q) + s * math.sin(q); horn([p + v * .06 + w * r * .82, p + v * .17 + w * r * .72, p + v * .2 + w * r * .42], [.034, .026, .002], bone, .06)
    for i in range(4): q = i / 4 * math.tau + .78; w = u * math.cos(q) + s * math.sin(q); horn([p + w * r * .95 - v * .05, p + w * r * 1.6 + v * .12, p + w * r * 1.5 + v * .42], [.07, .05, .004], d, .12)


def hole(k=0):
    mud = hide((.13, .085, .05), (.075, .05, .03), 5, .95, .8, None, 0); T = random.Random(k + 3); flesh([((math.cos(i / 13 * math.tau) * (.62 + T.random() * .12), .05 + math.sin(i / 13 * math.tau) * (.58 + T.random() * .1), .02), (.17 + T.random() * .08, .17 + T.random() * .08, .1 + T.random() * .1)) for i in range(13)], mud, .035, 3); rubble((0, .05, 0), .95, 70, size=.07); cyl((0, .05, .0), (0, .05, .015), .6, plain((.02, .014, .01), 1), bev=0)


def nest(turn=0.):
    """Гнездо: живой холм с пастью, костяные рёбра, яйца и щупальца-корни."""
    m, w, d = hide((.15, .04, .045), (.065, .018, .028), 3.2, .3, .7, None, .6, 0, 16), hide((.27, .1, .085), (.16, .045, .045), 4, .25, .4, None, .8), hide((.09, .05, .045), (.05, .03, .03), 4, .6, .6); bone = BONE(); T = random.Random(8)
    B = [((0, .15, .3), (1.05, .95, .62)), ((-.1, .35, .72), (.72, .62, .55)), ((.05, .4, 1.1), (.46, .42, .42))]
    for i in range(11): q = i / 11 * math.tau; B.append(((math.cos(q) * 1.08, .12 + math.sin(q) * .95, .14), (.32 + T.random() * .16, .3 + T.random() * .12, .24 + T.random() * .22)))
    flesh(B, m, .045, 5)
    def maw(p, v, r, n):
        p, v = V(p), V(v).normalized(); u = v.cross(V((1, 0, 0))).normalized(); s = v.cross(u); ring(p - v * .12, p + v * .07, r, r * .38, w, 44, r * .16); cyl(p - v * .02, p + v * .0, r * .72, plain((.03, .004, .004), .3), n=32); ring(p - v * .03, p + v * .02, r * .66, r * .14, hide((.35, .03, .02), (.2, .01, .01), 6, .2, .3, None, 1.), 36, .01)
        for i in range(n): q = i / n * math.tau; e = u * math.cos(q) + s * math.sin(q); horn([p + v * .03 + e * r * .8, p + v * .14 + e * r * .75, p + v * .17 + e * r * .36], [r * .11, r * .085, .003], bone, .07)
    maw((0, -.52, .8), (0, -1, .75), .4, 12); maw((-.78, -.25, .62), (-1, -.7, 1), .2, 8); maw((.72, .5, .85), (1, -.2, 1), .22, 8); maw((.02, .38, 1.52), (.05, -.25, 1), .24, 9)
    for i in range(9):      # рёбра
        q = -.35 + i / 9 * math.tau; c, s = math.cos(q), math.sin(q); 
        if s < -.8: continue
        horn([(c * 1.3, .12 + s * 1.15, 0), (c * 1.32, .15 + s * 1.15, .5), (c * .95, .22 + s * .85, .98), (c * .62, .3 + s * .6, 1.2 + T.random() * .2)], [.1, .085, .055, .004], bone, .3)
    for i in range(12): q = i / 12 * math.tau + .2; c, s = math.cos(q), math.sin(q); g = 1.5 + T.random() * .35; horn([(c * 1.0, .1 + s * .9, .15), (c * 1.35 + T.uniform(-.1, .1), .1 + s * 1.2, .1), (c * g + s * .2, .1 + s * g * .88 - c * .2, .02)], [.13, .08, .01], d if i % 2 else m, .2)
    egg = hide((.5, .36, .16), (.42, .22, .1), 4, .2, .15, (.3, .1, .06), .9, .1, 10)
    for x, y, r in ((.68, -.78, .17), (.95, -.66, .13), (.5, -.98, .12), (-.62, -.88, .15), (-.38, -1.05, .11), (1.18, -.3, .12)): flesh([((x, y, r * 1.0), (r, r, r * 1.35))], egg, .02, 3); flesh([((x, y, .01), (r * 1.4, r * 1.4, r * .5))], m, .025, 3)


# ---------- корабль ----------
def wreck():
    """Разбитый челнок 5×3: нос вправо, корпус вскрыт, виден каркас и отсек."""
    hull, i, o = metal((.5, .49, .44), .95, .6), IRON(), metal((.5, .13, .02), .9, .5); soot = metal((.06, .055, .05), .5, .6, .9); T = random.Random(5); mud = hide((.13, .085, .05), (.075, .05, .03), 5, .95, .8, None, 0)
    flesh([((-2.1 + k * .11, (-1) ** k * (.62 + T.uniform(-.12, .14)), -.02), (.16 + T.random() * .16, .12 + T.random() * .16, .08 + T.random() * .14)) for k in range(40)] + [((2.2 + T.uniform(-.1, .16), -.6 + k * .1, .0), (.2 + T.random() * .12, .16, .14 + T.random() * .16)) for k in range(13)], mud, .03, 2)
    def seg(x0, x1, r0, r1, mat, gap=None, n=48):
        """Кольцо обшивки с вырванным сектором gap (углы от верха)."""
        bm = bmesh.new(); A = []
        for k in range(n + 1):
            q = k / n * math.tau
            jag = lambda x: x + (T.uniform(-.08, .08) if gap else 0)
            A.append([bm.verts.new((x, math.sin(q) * r, .48 + math.cos(q) * r * .92)) for x, r in ((jag(x0), r0), (jag(x1), r1))] if not (gap and gap[0] < (q + math.pi) % math.tau - math.pi < gap[1]) else None)
        for u, v in zip(A, A[1:]):
            if u and v: bm.faces.new((u[0], u[1], v[1], v[0]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); ob = _add(me, mat); s = ob.modifiers.new('s', 'SOLIDIFY'); s.thickness = .045; s.offset = -1
    seg(-1.9, -1.15, .6, .68, hull); seg(-1.12, -.45, .68, .7, hull, (-.35, 1.9)); seg(-.42, .3, .7, .68, hull, (-.9, 1.5)); seg(.33, .95, .68, .62, hull); seg(.98, 1.5, .62, .48, hull); seg(1.53, 2.0, .48, .26, o); ball((2.0, 0, .48), .25, soot)
    for x in (-1.13, -.43, .31, .97, 1.51): r = .7 if x < .5 else .63 if x < 1 else .49; ring((x - .03, 0, .48), (x + .03, 0, .48), r + .015, .05, i, 48, .01)
    for x in (-.95, -.75, -.25, -.05, .12): ring((x - .02, 0, .48), (x + .02, 0, .48), .64, .05, soot, 40, .008)
    box((-.4, 0, .22), (1.5, 1.05, .06), soot, .01); box((-.75, .25, .42), (.4, .3, .4), i, .03); box((-.2, .3, .38), (.3, .34, .3), metal((.05, .2, .2)), .03); cyl((.1, -.1, .25), (.1, -.1, .7), .13, o); lamp((-.72, .09, .55), (.2, 1, .3), .03); lamp((-.6, .09, .55), (1, .2, .05), .03)
    for k in range(9): x = -1.0 + k * .15; cable((x, .55 - T.random() * .3, 1.0 - T.random() * .15), (x + T.uniform(-.2, .3), -.5 + T.random() * .4, .35 + T.random() * .2), .2, .014, (RUBBER(), COPPER(), metal((.5, .28, .03)))[k % 3])
    # кабина
    flesh([((1.12, 0, .98), (.42, .3, .2))], plain((.02, .09, .11), .08, .2), .025, 2); [horn([(1.12 + x, -.31, .92), (1.12 + x, 0, 1.2 - abs(x) * .25), (1.12 + x, .31, .92)], [.022, .022], i, .3) for x in (-.24, .02, .24)]; tube([(.72, -.02, 1.12), (1.12, -.02, 1.2), (1.52, -.02, 1.02)], .02, i, .2)
    # сопла
    for y, z in ((-.28, .4), (.28, .4), (0, .78)): lathe((-1.86, y, z), (-2.3, y, z), [(0, .13), (.2, .15), (1, .25)], soot, 36); cyl((-2.29, y, z), (-2.3, y, z), .2, VOID(), bev=0); ring((-2.24, y, z), (-2.31, y, z), .27, .05, RUST(), 36)
    # крылья: ближнее смято, дальнее торчит вверх
    poly([(-1.3, -.55), (.3, -.6), (-.35, -1.42), (-.95, -1.5), (-1.45, -1.15)], .06, hull, .25, .015, Matrix.Rotation(.12, 4, 'X')); poly([(-1.1, -.75), (-.2, -.78), (-.45, -1.1), (-.95, -1.15)], .02, o, .32, .005, Matrix.Rotation(.12, 4, 'X')); bolts((-.7, -.95, .24), .3, 10, s=.02)
    poly([(-1.5, 0), (-.5, 0), (-1.2, .85), (-1.65, .8)], .06, hull, 0, .015, Matrix.Translation((0, .3, 1.02)) @ Matrix.Rotation(1.15, 4, 'X')); poly([(-1.42, .5), (-.92, .5), (-1.22, .82), (-1.6, .78)], .02, o, .062, .004, Matrix.Translation((0, .3, 1.02)) @ Matrix.Rotation(1.15, 4, 'X'))
    # обломки
    for x, y, a in ((1.4, -1.0, .4), (.75, -1.3, 1.1), (2.0, -.95, 2), (-2.0, -1.2, .8), (.4, 1.15, 2.2)): poly([(-.2, -.12), (.15, -.16), (.22, .08), (-.05, .15)], .03, (hull, o, soot)[int(x * 10) % 3], .05, .006, Matrix.Translation((x, y, .02)) @ Euler((T.uniform(-.3, .3), .2, a)).to_matrix().to_4x4())
    rubble((0, -.9, 0), 1.6, 60, size=.07); rubble((1.6, -.5, 0), .8, 40, size=.07); box((.35, -1.12, .16), (.42, .3, .28), metal((.12, .16, .07)), .025, (0, 0, .3)); box((.35, -1.12, .31), (.44, .32, .03), i, .008, (0, 0, .3))


def scene():
    H = math.pi
    for x, yaw, w, tool in ((-8.6, 0, .6, None), (-7.4, 1.0, 1.4, None), (-6.2, H, -1.2, None), (-4.8, .5, .3, 'pick'), (-3.3, .7, .5, 'gun')): group(lambda: person('base', w, tool, .3), x, 5.2, yaw, 1.15)
    for k, a in enumerate(('light', 'heavy', 'modular', 'power', 'power2')): group(lambda: person(a, .4, None), -8.4 + k * 1.35, 2.9, .35, 1.15)
    group(wreck, 3.0, 4.6, .12, 1.15); x = -8.5
    for k, s in enumerate((.55, .75, 1.0, 1.3)): group(lambda: biter(k, k * 1.3), (-8.5, -6.9, -4.7, -1.9)[k], .1, .75, s); group(lambda: spitter(k, k * 1.7), (.6, 2.2, 4.4, 7.3)[k], .1, .75 - (k % 2) * 1.3, s)
    group(nest, -7, -4.4, 0, 1.05)
    for k, s in enumerate((.8, .95, 1.1, 1.25)): group(lambda: worm(k), (-3.4, -.6, 2.6, 6.4)[k], -4.8, 0, s)


if __name__ == '__main__':
    reset(3); only = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2][0].isdigit() else None
    if only: group({'person': lambda: person('base', .6), 'back': lambda: person('power', .6), 'gun': lambda: person('base', .5, 'gun'), 'pick': lambda: person('base', .3, 'pick'), 'biter': lambda: biter(2), 'spitter': lambda: spitter(3), 'worm': lambda: worm(1), 'nest': nest, 'wreck': wreck}[only], 0, 0, float(sys.argv[3]) if len(sys.argv) > 3 else 0); w = {'nest': 4, 'wreck': 6}.get(only, 2); shoot(sys.argv[1], w, w * .8, px=600 // w, samples=12, up=.8)
    else: scene(); shoot(sys.argv[1], 20, 15, px=90, pad=0, up=0, samples=12, crop=tuple(map(float, sys.argv[2:6])) if len(sys.argv) > 5 else None)

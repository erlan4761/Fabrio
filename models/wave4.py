"""Четвёртая партия: станция и светофоры, лазер, роботы и их база, сундуки снабжения, солнечная панель, аккумулятор, радар, маяк, стены, ракетная шахта.
python wave4.py <файл.png> [x0 y0 x1 y1 | имя]"""
import sys
from kit import *
from wave1 import YEL, SAGE, TEAL, ORG, WHT, BLU, OCH, stone, wood, glass, foot4
from wave2 import stairs, rail, track, insulator, loco
from wave3 import group

RED, GRN, VIO = (.38, .045, .02), (.08, .27, .06), (.2, .06, .33)
CELL = lambda: plain((.012, .03, .085), .12, .55)
pol = lambda r, a, z=0.: V((math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r, z))


def octo(w, d, c, h, mat, z=0., bev=.05):
    """Плита со срезанными углами."""
    w /= 2; d /= 2; return poly([(-w + c, -d), (w - c, -d), (w, -d + c), (w, d - c), (w - c, d), (-w + c, d), (-w, d - c), (-w, -d + c)], h, mat, z, bev)


# ---------- ракетная шахта ----------
def rocket(z=0., k=1.):
    """Корабль: корпус из обечаек, четыре боковых бака, стабилизаторы, круглые окна."""
    w = metal((.5, .48, .43), .55, .3); o = metal(ORG, .7, .4); s = STEEL(); P = lambda x, y, h: V((x, y, z + h)); R = .94
    lathe(P(0, 0, .5), P(0, 0, 4.1), [(0, R * .93), (.05, R), (1, R)], w, 72); lathe(P(0, 0, 4.1), P(0, 0, 6.3), [(0, R), (.16, R * .96), (.36, R * .82), (.58, R * .58), (.78, R * .32), (.92, R * .13), (1, .03)], o, 72)
    for h in (1.25, 2.2, 3.15, 4.08): ring(P(0, 0, h), P(0, 0, h + .07), R + .03, .06, s, 72); bolts(P(0, 0, h + .02), R + .02, 36, s=.022)
    ring(P(0, 0, 3.3), P(0, 0, 3.62), R + .012, .03, o, 72, .004); cyl(P(0, 0, 6.25), P(0, 0, 6.75), .03, s); ball(P(0, 0, 6.75), .06, glow((1, .12, .04), 5))
    for a in (45, 135, 225, 315):
        c = pol(R + .2, a); lathe(P(c.x, c.y, .3), P(c.x, c.y, 2.75), [(0, .3), (.04, .34), (.78, .34), (.9, .24), (1, .04)], w, 36); [ring(P(c.x, c.y, h), P(c.x, c.y, h + .08), .36, .05, o if h > 1.4 else IRON(), 36) for h in (.6, 1.25, 1.9)]
        lathe(P(c.x, c.y, .3), P(c.x, c.y, -.05), [(0, .16), (1, .3)], IRON(), 32); tube([P(c.x * .8, c.y * .8, 2.35), P(c.x * .8, c.y * .8, 3.0)], .05, COPPER())
    for h, r in ((3.85, .2), (2.72, .15)):
        y = -R; ring(P(0, y + .1, h - .16), P(0, y - .05, h - .16), r + .07, .07, BRASS(), 36); cyl(P(0, y + .1, h - .16), P(0, y - .02, h - .16), r, plain((.02, .12, .16), .06, .3)); bolts(P(0, y - .05, h - .16), r + .035, 10, (0, -1, 0), .018)
    box(P(.52, -.86, 1.7), (.4, .06, .6), s, .02, (0, 0, .54)); [box(P(.52, -.9, 1.5 + q * .1), (.28, .04, .04), IRON(), .005, (0, 0, .54)) for q in range(5)]
    stairs(P(-.42, -R * .93, .7), P(-.42, -R * .93, 3.2), .2, 16)


def robo(p, a, bend=.6, col=ORG, spark=False):
    """Сварочная рука у края шахты: поворотная тумба, тяга, горелка."""
    x, y = p; cyl((x, y, .5), (x, y, .86), .55, IRON(), .48); bolts((x, y, .8), .5, 10, s=.035); cyl((x, y, .86), (x, y, 1.05), .4, metal(col)); u = pol(1, a); b = V((x, y, 1.05)); e = b + u * .75 + V((0, 0, 1.05)); t = V((x, y, 0)) + u * 2.02 + V((0, 0, 1.25 + bend * .6))
    q = u.cross(V((0, 0, 1))) * .2; c = metal(col); cyl(b + V((0, 0, .15)) - q * 1.3, b + V((0, 0, .15)) + q * 1.3, .24, IRON())
    for f in (q, -q): cyl(b + V((0, 0, .15)) + f, e + f, .1, c, .085, n=20)
    cyl(e - q * 1.4, e + q * 1.4, .19, IRON()); cyl(e, t, .14, c, .075, n=24); piston(b + V((0, 0, .5)) + u * .05, e.lerp(t, .35), .05, STEEL()); cyl(t, t + (t - e).normalized() * .22, .05, BRASS(), .025, n=14)
    tube([b + V((0, 0, .2)) - u * .3, b.lerp(e, .5) - u * .4 + V((0, 0, .3)), e + V((0, 0, .3)), e.lerp(t, .6) + V((0, 0, .22)), t], .035, RUBBER())
    if spark: ball(t + (t - e).normalized() * .27, .07, glow((1, .85, .5), 40)); L = bpy.data.lights.new('w', 'POINT'); L.energy = 60; L.color = (1, .8, .5); L.shadow_soft_size = .1; o = bpy.data.objects.new('w', L); o.location = t + (t - e).normalized() * .3; bpy.context.scene.collection.objects.link(o)


def tower():
    """Башня обслуживания сзади справа, мостик к люку корабля."""
    i, s, y = IRON(), STEEL(), metal(YEL)
    X, Y = 1.75, 3.05; f = lambda x, d, z: V((X + x, Y + d, z))
    for x in (-.35, .35):
        for d in (-.3, .3): box(f(x, d, 2.35), (.1, .1, 4.1), y, .012)
    for n in range(5):
        z = .5 + n * .8
        for d in (-.3, .3): cyl(f(-.35, d, z), f(.35, d, z), .035, y, n=10); cyl(f(-.35, d, z), f(.35, d, z + .75), .028, s, n=10)
        for x in (-.35, .35): cyl(f(x, -.3, z), f(x, .3, z + .75), .028, s, n=10)
    box(f(0, 0, 4.42), (1.1, .95, .1), i, .02); box(f(.05, .08, 4.72), (.7, .55, .5), metal(TEAL), .06); box(f(.05, -.205, 4.78), (.5, .03, .22), plain((.03, .16, .2), .08, .3), .01); cyl(f(.3, .2, 5.0), f(.3, .2, 5.6), .02, s); lamp(f(.3, .2, 5.62), (1, .1, .04), .06)
    A, B = f(-.3, -.3, 3.55), V((.55, .85, 3.55)); u = (B - A).normalized(); q = u.cross(V((0, 0, 1))) * .22; w = math.atan2(u.y, u.x); box((A + B) / 2, ((B - A).length, .46, .07), y, .012, (0, 0, w))
    for g in (q, -q): cyl(A + g + V((0, 0, .32)), B + g + V((0, 0, .32)), .022, y, n=8); [cyl(A.lerp(B, t) + g, A.lerp(B, t) + g + V((0, 0, .32)), .016, y, n=8) for t in (0, .33, .66, 1)]
    hose([f(-.3, -.35, 2.6), (1.2, 1.9, 2.0), (.62, .8, 2.5)], .07, BRASS()); hose([f(-.1, -.35, 2.1), (1.5, 1.7, 1.4), (.85, .6, 1.9)], .06, s)


ARMS = ((-3.35, 3.05, 6, .9), (3.35, 3.05, -6, .5), (-3.35, -3.05, -9, .3), (3.35, -3.05, 9, .6))      # место, доворот к центру, подъём лапы


def silo(part=1., arms=0.):
    """part — сколько корабля собрано, arms — фаза движения рук 0..1 (None — без рук и башни)."""
    st, i, s, y = metal((.21, .2, .175), .3, .35, .9, (.36, .34, .29), 0.), IRON(), STEEL(), metal(YEL)
    octo(8.9, 8.9, 1.5, .22, st, 0, .06); octo(8.3, 8.3, 1.5, .14, metal((.13, .145, .15)), .22, .04)
    for k in range(8):                                                                   # плиты настила вокруг шахты
        a = k * 45 + 22.5; c = pol(3.55, a); box((c.x, c.y, .4), (2.1, .95, .1), metal([(.17, .18, .17), (.13, .15, .155), (.2, .19, .165)][k % 3]), .03, (0, 0, math.radians(a + 90))); [cyl(pol(3.55 + u, a + v, .44), pol(3.55 + u, a + v, .475), .045, s, n=6, bev=.004) for u in (-.36, .36) for v in (-13, 13)]
    # ствол: стенка, тёмное нутро, обод с полосами
    ring((0, 0, .1), (0, 0, .95), 2.95, .32, i, 96, .03); cyl((0, 0, .02), (0, 0, .38), 2.62, VOID(), n=72, bev=0); ring((0, 0, .95), (0, 0, 1.05), 3.02, .42, s, 96, .03)
    for k in range(24): a = k * 15; c = pol(2.8, a); box((c.x, c.y, 1.07), (.34, .3, .035), y if k % 2 else plain((.02, .018, .016), .7), .008, (0, 0, math.radians(a + 90)))
    bolts((0, 0, 1.05), 2.98, 48, s=.028)
    for k in range(24): a = k * 15 + 7.5; c = pol(2.6, a); box((c.x, c.y, .7), (.1, .1, .55), s, .01, (0, 0, math.radians(a)))
    for z, r in ((.62, 2.58), (.44, 2.5)): ring((0, 0, z), (0, 0, z + .05), r, .06, i, 72)
    for k in range(12): lamp(tuple(pol(2.56, k * 30 + 15, .86)), (1, .55, .15), .05)
    for k in range(16):                                                                  # рёбра снаружи обода
        a = k * 22.5 + 11.25; c = pol(3.06, a); box((c.x, c.y, .68), (.34, .13, .56), i, .02, (0, 0, math.radians(a)))
    # половины крышки, отъехавшие в стороны
    for f in (-1, 1):
        pts = [(math.cos(math.radians(t)) * 2.5, math.sin(math.radians(t)) * 2.5) for t in range(-62, 63, 6)]; m = Matrix.Translation((f * 1.95, 0, 0)) @ Matrix.Rotation(0 if f > 0 else math.pi, 4, 'Z'); poly(pts, .16, metal((.2, .22, .21)), 1.1, .03, m)
        [box((f * (3.25 + w * .33), 0, 1.29), (.1, 2.9 - w * .55, .08), i, .012) for w in range(4)]; [box((f * 3.7, v, 1.0), (1.3, .12, .12), s, .01) for v in (-1.5, 1.5)]; box((f * 3.15, 0, 1.275), (.16, 3.6, .02), hazard(), .004)
    if part: rocket(.2 - (1 - part) * 5.6)
    for k, (x, yy, a, b) in enumerate(ARMS):
        cyl((x, yy, .3), (x, yy, .52), .8, s, .72)
        if arms is not None: t = arms * math.tau + k * 1.7; robo((x, yy), math.degrees(math.atan2(-yy, -x)) + a + 11 * math.sin(t), b + .3 * math.cos(t), ORG, bool(part) and k in (1, 2))
    if arms is not None: tower()
    # баки топлива и рубка у передней стенки
    for k, x in enumerate((-1.75, -1.12)): lathe((x, -3.72, .36), (x, -3.72, 1.35), [(0, .27), (.1, .3), (.85, .3), (1, .12)], metal((WHT, OCH)[k]), 40); ring((x, -3.72, .7), (x, -3.72, .78), .32, .05, i, 36); pipe([(x, -3.72, 1.35), (x, -3.72, 1.52), (x, -3.0, 1.35), (x * .95, -2.85, 1.12)], .055, COPPER())
    box((1.35, -3.75, .78), (1.4, .72, .85), metal(TEAL), .07); box((1.35, -4.12, .92), (1.1, .03, .36), plain((.03, .16, .2), .08, .3), .01); [box((1.35 + w * .37, -4.14, .92), (.05, .03, .38), i, .005) for w in (-.5, .5)]; box((1.35, -3.75, 1.23), (1.55, .86, .07), i, .02); vent((1.35, -4.12, .55), (.9, .18), 3, s); [lamp((.95 + w * .16, -4.0, 1.29), c, .04) for w, c in enumerate(((.2, 1, .2), (1, .5, .05), (1, .08, .03)))]
    cyl((1.75, -3.6, 1.26), (1.75, -3.6, 1.9), .025, s); lathe((1.75, -3.6, 1.8), (1.6, -3.75, 2.0), [(0, .03), (.6, .17), (1, .2)], s, 28)
    box((0, -4.0, .42), (.95, .62, .14), y, .03); [box((0, -4.38 + w * .13, .2 + w * .07), (.8, .14, .05), s, .008) for w in range(3)]
    for a, b in ((-3.9, -1.2), (3.9, -1.2)): hose([(a, b, .45), (a * .97, b + 1.2, .5), (a * .93, b + 2.6, .45)], .09, RUST())
    for x in (-4.0, 4.0): cyl((x, 0, .4), (x, 0, .56), .2, i); lamp((x, 0, .6), (1, .3, .05), .06)


# ---------- железная дорога ----------
def booth():
    """Перрон справа от пути и будка с козырьком."""
    st = metal((.24, .215, .175), .3, .3, .9, (.38, .35, .29), 0.); r, i, s, y = metal(RED), IRON(), STEEL(), metal(YEL)
    octo(1.96, 1.72, .22, .3, st, 0, .04); box((0, .8, .32), (1.7, .13, .03), y, .006); [box((-.7 + k * .35, .1, .31), (.31, 1.2, .02), metal([(.2, .18, .15), (.26, .235, .19)][k % 2], .2, .2, .9, (.3, .28, .24), 0.), .008) for k in range(5)]
    # будка с окнами и покатой крышей
    box((-.3, -.18, .72), (1.0, .72, .84), r, .07); box((-.3, -.55, .86), (.66, .03, .34), plain((.05, .24, .28), .08, .3), .01); [box((-.3 + w, -.565, .86), (.035, .03, .36), i, .004) for w in (-.17, .17)]; box((-.3, -.56, .47), (.8, .03, .12), hazard(), .005)
    poly([(-.62, 0), (.62, 0), (.52, .13), (.2, .2), (-.2, .2), (-.52, .13)], .98, metal((.12, .14, .145)), -.49, .015, Matrix.Translation((-.3, -.18, 1.13)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); [ball((-.3 + a, -.18 + b, 1.3), .03, s) for a in (-.3, .3) for b in (-.3, .3)]
    cyl((-.62, .02, 1.25), (-.62, .02, 1.65), .06, i); ring((-.62, .02, 1.6), (-.62, .02, 1.7), .085, .04, s); vent((.21, -.18, .7), (.4, .3), 4, s, math.pi / 2)
    cyl((.6, -.6, .3), (.6, -.6, .95), .03, i); lathe((.6, -.6, .95), (.6, -.6, 1.15), [(0, .06), (.5, .1), (1, .03)], glow((1, .75, .4), 2.5), 20); box((.55, -.2, .4), (.3, .4, .2), wood(1), .015); box((.55, -.2, .53), (.32, .42, .05), wood(0), .01)


def beam(d=1, no=None):
    """Балка с табло над путём, d — куда едет поезд; табло всегда лицом к зрителю."""
    r, i, s = metal(RED), IRON(), STEEL(); st = stone(1); u = [V((0, 1, 0)), V((1, 0, 0)), V((0, -1, 0)), V((-1, 0, 0))][d]; l = V((-u.y, u.x, 0)); e = u * (-.72 if d == 2 else .72); P = lambda q, z: e + l * q + V((0, 0, z)); w = math.atan2(l.y, l.x)
    for q in (.66, 3.06):
        box(P(q, .08), (.3, .36, .16), st, .03, (0, 0, w)); [cyl(P(q, .12) + u * g, P(q, 2.0) + u * g * .55, .035, r, n=12) for g in (-.12, .12)]; [cyl(P(q, .4 + n * .4) - u * .1, P(q, .6 + n * .4) + u * .1, .018, s, n=8) for n in range(4)]
    for z in (1.98, 2.22): box(P(1.86, z), (2.6, .1, .06), r, .01, (0, 0, w))
    for n in range(8): cyl(P(.7 + n * .29, 1.98), P(.84 + n * .29, 2.22), .016, s, n=8); cyl(P(.84 + n * .29, 2.22), P(.99 + n * .29, 1.98), .016, s, n=8)
    T = Matrix.Translation(P(1.86, 2.42) + V((0, -.16, 0))) @ Matrix.Rotation(-.55, 4, 'X'); old = set(bpy.data.objects); box((0, 0, 0), (1.05, .16, .74), i, .05); box((0, -.085, 0), (.88, .02, .57), plain((.01, .012, .012), .3), .01); box((0, .02, .4), (1.12, .26, .05), r, .015)
    if no: cu = bpy.data.curves.new('n', 'FONT'); cu.body = no; cu.size = .62; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .01; cu.materials.append(glow((1, .4, .04), 2.2)); o = bpy.data.objects.new('n', cu); o.matrix_world = Matrix.Translation((0, -.105, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); bpy.context.scene.collection.objects.link(o)
    for o in set(bpy.data.objects) - old: o.matrix_world = T @ o.matrix_basis
    for q in (.66, 3.06): lamp(P(q, 2.32), (1, .2, .05), .05)


def slab(v=False):
    """Плиты под путём у станции: 2×2 клетки, v — путь вверх."""
    for k in range(4):
        for f in (-1, 1): x, y = (k - 1.5) * .49, f * .81; box((y, x, .0) if v else (x, y, .0), (.36, .47, .05) if v else (.47, .36, .05), stone(k + (f > 0)), .02)
    for f in (-1, 1): box((f * .66, 0, .03) if v else (0, f * .66, .03), (.05, 1.94, .01) if v else (1.94, .05, .01), metal(YEL), .002)


def station(no='1'): booth(); beam(1, no)


def signal(chain=False, lit=1):
    """Светофор: бетонная пятка, ферма, козырьки над линзами, ящик реле."""
    c = metal(BLU if chain else (.12, .13, .12)); i, s = IRON(), STEEL(); lathe((0, 0, 0), (0, 0, .2), [(0, .25), (.7, .23), (1, .17)], stone(1), 28); bolts((0, 0, .19), .15, 6, s=.025); cyl((0, 0, .15), (0, 0, 1.0), .05, s); box((.02, .02, .42), (.24, .2, .3), metal(BLU if chain else YEL), .03); tube([(.1, .0, .55), (.13, 0, .8), (.05, 0, 1.0)], .018, RUBBER())
    box((0, 0, 1.25), (.4, .2, .74 if not chain else .82), c, .07)
    for k, q in enumerate(((.12, 1, .25), (1, .5, .04), (1, .06, .03))): z = 1.02 + k * .23; on = k == lit; cyl((0, -.09, z), (0, -.13, z), .085, glow(q, 6) if on else plain(tuple(v * .12 for v in q), .15)); ring((0, -.1, z), (0, -.24, z), .11, .02, i, 28); on and ball((0, -.13, z), .05, glow(q, 10))
    stairs((.26, .05, .15), (.26, .05, .95), .12, 6)
    if chain: cyl((0, 0, 1.66), (0, 0, 1.75), .1, BRASS()); lamp((0, 0, 1.77), (.15, .5, 1), .06)


# ---------- лазер ----------
def laser_base():
    s, i, r = STEEL(), IRON(), metal(RED); foot4(.72, .16); octo(1.35, 1.35, .4, .2, metal((.13, .14, .14)), .08, .04); lathe((0, 0, .26), (0, 0, .62), [(0, .56), (.4, .5), (.5, .42), (1, .38)], i, 48); ring((0, 0, .3), (0, 0, .4), .58, .08, r, 56); bolts((0, 0, .4), .54, 14, s=.03)
    for k in range(3): c = pol(.6, 200 + k * 70); box((c.x, c.y, .42), (.26, .16, .3), metal(TEAL), .03, (0, 0, math.radians(200 + k * 70 + 90))); hose([(c.x, c.y, .55), (c.x * .9, c.y * .9, .72), (c.x * .4, c.y * .4, .72)], .035, COPPER())


def laser_head(a=.6, on=True):
    s, i, w, r = STEEL(), IRON(), metal(WHT), metal(RED); old = set(bpy.data.objects); g = glow((1, .16, .05), 7) if on else plain((.12, .02, .01), .2)
    for y in (-.36, .36): poly([(-.3, .6), (.22, .6), (.14, 1.12), (-.14, 1.12)], .07, r, -.035, .015, Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); cyl((0, y - .06, 1.02), (0, y + .06, 1.02), .13, s)
    lathe((-.62, 0, 1.02), (.34, 0, 1.02), [(0, .16), (.08, .25), (.35, .31), (.8, .29), (1, .2)], w, 48); [box((-.5 + k * .1, 0, 1.3), (.035, .3, .13), i, .006) for k in range(4)]; [ring((x, 0, 1.02), (x + .05, 0, 1.02), .325, .05, r, 44) for x in (-.16, .1)]
    cyl((.3, 0, 1.02), (1.12, 0, 1.02), .075, g, n=24); [ring((.38 + k * .15, 0, 1.02), (.44 + k * .15, 0, 1.02), .2 - k * .012, .11, COPPER() if k % 2 else s, 36) for k in range(5)]
    for t in (45, 135, 225, 315): c = pol(.16, t); cyl((.3, c.x, 1.02 + c.y), (1.08, c.x * .8, 1.02 + c.y * .8), .024, s, n=10)
    ring((1.02, 0, 1.02), (1.2, 0, 1.02), .19, .07, i, 36); ball((1.13, 0, 1.02), .115, g); box((-.1, 0, 1.38), (.3, .12, .1), i, .02); lamp((.06, 0, 1.4), (.2, .9, 1), .035); hose([(-.55, .1, .9), (-.62, .12, .6), (-.35, .1, .55)], .06, RUBBER())
    for o in set(bpy.data.objects) - old: o.rotation_euler.z = a


def laser(a=.6, on=True): laser_base(); laser_head(a, on)


# ---------- роботы ----------
def bot(kind='log', t=0., load=None):
    """Летающий робот: яйцо корпуса, четыре винта в кольцах, глаз, лапы. kind: log — грузовой, con — строитель."""
    c = metal(ORG if kind == 'log' else GRN, .8, .5); i, s = IRON(), STEEL(); d = .27 if kind == 'log' else .24; glo = (.15, .7, 1) if kind == 'log' else (.5, 1, .2)
    lathe((0, .26, 0), (0, -.27, 0), [(0, .03), (.12, .13), (.4, .2), (.7, .19), (.9, .13), (1, .1)], c, 40); ring((0, .02, 0), (0, -.03, 0), .21, .03, i, 36); cyl((0, -.25, .0), (0, -.29, .0), .085, i); ball((0, -.275, 0), .062, glow(glo, 6)); box((0, .05, .19), (.13, .22, .05), s, .015); cyl((.03, .12, .2), (.03, .16, .4), .01, s, n=8); ball((.03, .16, .4), .022, glow((1, .1, .04), 6))
    for x in (-1, 1):
        for y in (-1, 1):
            p = V((x * .31, y * d, .06)); cyl((x * .12, y * .1, .04), p, .03, s, n=12); ring(p - V((0, 0, .035)), p + V((0, 0, .035)), .165, .022, c if y < 0 else i, 36); cyl(p - V((0, 0, .05)), p + V((0, 0, .05)), .04, i, n=16)
            for b in range(3): a = t + b * math.tau / 3 + x + y; box((p.x + math.cos(a) * .08, p.y + math.sin(a) * .08, .065), (.13, .04, .008), plain((.3, .3, .28), .4, .5), .002, (.3, 0, a))
    if kind == 'log':
        for x in (-.12, .12): tube([(x, -.05, -.12), (x * 1.7, -.07, -.25), (x * 1.1, -.08, -.38)], .022, s, .05); cyl((x * 1.1, -.08, -.38), (x * .7, -.08, -.42), .02, i, n=8)
        if load: box((0, -.06, -.34), (.26, .22, .18), load, .02); box((0, -.06, -.34), (.275, .05, .19), i, .005)
    else:
        cyl((-.08, -.12, -.13), (-.17, -.22, -.27), .026, s, n=12); cyl((-.17, -.22, -.27), (-.06, -.34, -.36), .022, c, n=12); cyl((-.06, -.34, -.36), (-.02, -.4, -.42), .012, BRASS(), n=8); ball((-.015, -.41, -.43), .025, glow((1, .85, .5), 25))
        cyl((.1, -.1, -.13), (.18, -.18, -.28), .026, s, n=12); [cyl((.18, -.18, -.28), (.18 + q, -.24, -.38), .014, i, n=8) for q in (-.05, .05)]


def roboport(op=.55, bots=True):
    """База роботов: круглый люк с лепестками, четыре зарядных стола по углам, мачта."""
    i, s, y, t = IRON(), STEEL(), metal(YEL), metal((.12, .16, .165)); octo(3.9, 3.9, .95, .2, stone(1), 0, .05); octo(3.5, 3.5, .9, .22, t, .2, .05)
    lathe((0, 0, .4), (0, 0, 1.15), [(0, 1.42), (.35, 1.36), (.5, 1.22), (1, 1.16)], metal((.17, .19, .185)), 72); ring((0, 0, 1.1), (0, 0, 1.26), 1.22, .2, y, 80, .03); bolts((0, 0, 1.26), 1.12, 24, s=.03); cyl((0, 0, 1.0), (0, 0, 1.165), 1.03, VOID(), n=64, bev=0); [ring((0, 0, 1.16), (0, 0, 1.172), r, w, glow((.1, .8, .7), p), 48, 0) for r, w, p in ((.3, .3, 1.2), (.52, .04, 3))]
    for k in range(8):                                                                  # лепестки люка
        a = k * 45; m = Matrix.Rotation(math.radians(a), 4, 'Z') @ Matrix.Translation((1.03, 0, 1.2)) @ Matrix.Rotation(-op * .3, 4, 'Y') @ Matrix.Rotation(op * .6, 4, 'Z'); poly([(0, -.42), (0, .42), (-.35 + op * .3, .3), (-.72 + op * .62, .02), (-.35 + op * .3, -.24)], .035, metal([(.26, .28, .27), (.2, .22, .22)][k % 2]), 0, .008, m)
    for k in range(12): a = k * 30 + 15; c = pol(1.36, a); box((c.x, c.y, .72), (.2, .1, .5), i, .015, (0, 0, math.radians(a)))
    skirt(1.3, .45, 1.0)
    for n, (x, d) in enumerate(((-1.4, -1.4), (1.4, -1.4), (-1.4, 1.4), (1.4, 1.4))):
        cyl((x, d, .4), (x, d, .62), .42, i, .38); ring((x, d, .6), (x, d, .7), .4, .07, s, 40); cyl((x, d, .6), (x, d, .66), .3, plain((.02, .06, .06), .3)); ring((x, d, .655), (x, d, .675), .24, .05, glow((.12, .9, .75), 5), 36, 0); [cyl((x + p, d, .66), (x + p, d, .76), .03, BRASS(), n=12) for p in (-.08, .08)]
        hose([(x, d, .6), (x * .85, d * .85, .5), (x * .72, d * .72, .75)], .06, COPPER())
    # мачта связи
    for a in (90, 210, 330): c = pol(.13, a); cyl((1.62 + c.x, .1 + c.y, .4), (1.62 + c.x * .3, .1 + c.y * .3, 2.6), .022, s, n=8)
    [ring((1.62, .1, .8 + k * .4), (1.62, .1, .83 + k * .4), .13 - k * .02, .02, s, 16) for k in range(4)]; [cyl((1.62 - w, .1, z), (1.62 + w, .1, z), .016, i, n=8) for w, z in ((.3, 2.1), (.2, 2.35))]; lamp((1.62, .1, 2.64), (1, .1, .04), .055)
    box((0, -1.68, .55), (.9, .26, .38), metal(TEAL), .04); vent((-.18, -1.815, .56), (.42, .24), 4, s); lamp((.2, -1.81, .62), (.2, 1, .2), .035); lamp((.32, -1.81, .62), (1, .5, .05), .035); [box((x, -1.75, .43), (.5, .22, .02), hazard(), .004) for x in (-.8, .8)]
    if bots: group(lambda: bot('log', .4), -1.4, -1.4, .3, 1, 1.15); group(lambda: bot('con', 1.4), 1.4, 1.4, -.4, 1, 1.15)


def lchest(col, lit=(.2, .9, 1)):
    """Сундук снабжения: стальной короб, цветная створка, антенна и приёмный глазок для роботов."""
    c, s, i = metal(col, .75, .45), STEEL(), IRON(); octo(.84, .78, .1, .5, metal((.13, .14, .145)), .02, .025); octo(.9, .84, .13, .09, c, .5, .025); octo(.62, .54, .1, .06, c, .58, .02); ring((0, 0, .62), (0, 0, .68), .19, .05, s, 32); cyl((0, 0, .62), (0, 0, .655), .15, glow(lit, 3.5))
    for x in (-.4, .4): [box((x, y, .27), (.08, .1, .5), i, .012) for y in (-.32, .32)]
    box((0, -.4, .3), (.42, .04, .3), c, .015); box((0, -.425, .42), (.14, .04, .12), BRASS(), .012); [cyl((x, -.42, .2), (x, -.435, .2), .02, s, n=6) for x in (-.16, .16)]; bolts((0, 0, .59), .37, 8, s=.02, a0=.39); cyl((.33, .3, .55), (.33, .3, .95), .014, s, n=8); ball((.33, .3, .96), .03, glow((1, .1, .04), 5))


# ---------- энергия ----------
def solar():
    """Наклонное поле ячеек на раме: стойки, привод поворота, инвертор."""
    i, s, w = IRON(), STEEL(), metal((.3, .31, .3), .7, .4)
    for x in (-1.0, 1.0): lathe((x, 0, 0), (x, 0, .16), [(0, .3), (1, .22)], stone(1), 28); cyl((x, .05, .1), (x, .05, .78), .06, s); cyl((x, -.9, .05), (x, .0, .7), .035, s, n=12); cyl((x, .9, .05), (x, .1, .7), .035, s, n=12); [box((x, y, .05), (.24, .2, .1), stone(2), .02) for y in (-.92, .92)]
    cyl((-1.3, .05, .8), (1.3, .05, .8), .06, i); T = Matrix.Translation((0, .05, .86)) @ Matrix.Rotation(.3, 4, 'X'); old = set(bpy.data.objects)
    for k, (x, n, t) in enumerate(((-1.06, 6, .22), (-.345, 9, 0), (.345, 9, 0), (1.06, 6, -.22))):       # крайние створки короче и загнуты к свету
        sub = set(bpy.data.objects); d = n * .28; e = .1; wing = lambda z, h, m, g: poly([(-.325 + g + (e if x < 0 else 0), -d / 2 + g), (.325 - g - (e if x > 0 else 0), -d / 2 + g), (.325 - g, -d / 2 + g + .12), (.325 - g, d / 2 - g - .12), (.325 - g - (e if x > 0 else 0), d / 2 - g), (-.325 + g + (e if x < 0 else 0), d / 2 - g), (-.325 + g, d / 2 - g - .12), (-.325 + g, -d / 2 + g + .12)], h, m, z, .008)
        wing(-.035, .07, w, 0); wing(.035, .012, plain((.004, .008, .02), .2), .035)
        for b in range(n):
            y = -d / 2 + (b + .5) * .28; [box((c * .145, y, .05), (.275 if 0 < b < n - 1 else .25, .262, .012), CELL(), .003) for c in (-1, 1)]; [box((0, y + v, .058), (.52, .006, .005), plain((.4, .4, .38), .3, .8), 0) for v in (-.06, .06)]
        for v in (-d / 2 + .1, d / 2 - .1): bolts((0, v, .04), .27, 2, s=.03)
        for o in set(bpy.data.objects) - sub: o.matrix_world = Matrix.Translation((x, 0, abs(t) * .33)) @ Matrix.Rotation(t, 4, 'Y') @ o.matrix_basis
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - old: o.matrix_world = T @ o.matrix_world
    cyl((0, -.2, .1), (0, .05, .75), .1, metal(YEL)); gear((.1, .05, .8), .2, .05, 14, BRASS(), (1, 0, 0)); box((.35, -1.22, .2), (.46, .24, .32), metal(TEAL), .03); lamp((.25, -1.35, .26), (.2, 1, .2), .03); vent((.42, -1.345, .2), (.2, .18), 3, s); hose([(.1, -1.2, .14), (-.3, -1.1, .08), (-.9, -.6, .08)], .035, RUBBER())


def accumulator(q=.7):
    """Две бочки с катушками, между ними шина и столбик заряда."""
    i, s = IRON(), STEEL(); octo(1.88, 1.88, .35, .14, stone(1), 0, .04); octo(1.6, 1.6, .3, .1, metal((.14, .15, .15)), .14, .03)
    for x, y in ((-.42, .36), (.42, .36), (-.42, -.38), (.42, -.38)):
        lathe((x, y, .22), (x, y, .98), [(0, .33), (.05, .36), (.92, .36), (1, .3)], metal((.15, .19, .11)), 40); [ring((x, y, .34 + k * .085), (x, y, .39 + k * .085), .385, .05, COPPER(), 40) for k in range(4)]; ring((x, y, .84), (x, y, .92), .38, .05, metal(YEL), 40); insulator(x, y, .96, k=.95); bolts((x, y, .97), .26, 8, s=.022)
    for y in (.36, -.38): tube([(-.42, y, 1.24), (0, y, 1.32), (.42, y, 1.24)], .022, COPPER(), .1)
    box((0, 0, .62), (.24, .5, .8), i, .03); cyl((0, -.3, .3), (0, -.3, 1.0), .07, plain((.03, .07, .08), .15)); cyl((0, -.31, .3), (0, -.31, .3 + .7 * q), .062, glow((.2, .75, 1), 4)); [ring((0, -.3, z), (0, -.3, z + .05), .09, .03, s, 24) for z in (.28, .62, .98)]; ball((0, 0, 1.12), .1, BRASS()); box((0, -.86, .28), (.5, .12, .2), metal(TEAL), .02); lamp((.12, -.93, .3), (.2, 1, .2), .025)


def radar_base():
    i, s = IRON(), STEEL(); octo(2.9, 2.9, .75, .14, stone(1), 0, .05); lathe((0, 0, .12), (0, 0, .75), [(0, 1.0), (.3, .9), (.45, .7), (1, .6)], metal(SAGE), 60); ring((0, 0, .72), (0, 0, .84), .68, .16, metal(YEL), 60); bolts((0, 0, .84), .6, 16, s=.03); skirt(.85, .15, .55)
    box((-.98, -.72, .42), (.6, .62, .56), metal(TEAL), .05); vent((-.98, -1.045, .42), (.4, .3), 4, s); box((1.0, -.78, .32), (.5, .42, .36), metal(OCH), .04); lamp((1.0, -1.0, .4), (.2, 1, .2), .035); hose([(1.0, -.7, .5), (.8, -.4, .7), (.5, -.25, .6)], .05, COPPER())


def radar_head(a=-.9):
    """Решётчатая чаша, смотрит вправо под углом a."""
    i, s, w = IRON(), STEEL(), metal((.35, .35, .32), .7, .5); old = set(bpy.data.objects)
    cyl((0, 0, .84), (0, 0, 1.0), .5, i); [poly([(-.3, .95), (.3, .95), (.14, 1.62), (-.14, 1.62)], .08, metal(SAGE), -.04, .015, Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')) for y in (-.44, .44)]; cyl((0, -.55, 1.52), (0, .55, 1.52), .09, s)
    C = V((.12, 0, 1.55)); u = V((.86, 0, .5)).normalized(); f, _ = frame(C, C + u); dish = lambda r: .34 * (r / 1.3) ** 2
    lathe(C, C + u, [(0, .001)] + [(dish(r), r) for r in (.3, .6, .9, 1.15, 1.3)] + [(dish(1.3) + .02, 1.31), (dish(1.3) - .035, 1.31), (dish(1.0) - .04, 1.0), (dish(.5) - .05, .5), (-.05, .001)], w, 72)
    ring(f @ V((0, 0, .31)), f @ V((0, 0, .38)), 1.34, .06, metal(ORG), 72); [ring(f @ V((0, 0, dish(r) + .004)), f @ V((0, 0, dish(r) + .02)), r + .012, .024, s, 60, .003) for r in (.45, .85)]
    for k in range(12): t = k * 30; tube([f @ V((*pol(r, t).xy, dish(r) + .012)) for r in (.12, .5, .9, 1.28)], .011, s, .02)
    for t in (30, 150, 270): cyl(f @ V((*pol(1.24, t).xy, .33)), f @ V((0, 0, 1.0)), .022, i, n=10)
    cyl(f @ V((0, 0, .9)), f @ V((0, 0, 1.12)), .1, metal(RED)); ball(f @ V((0, 0, .9)), .06, glow((1, .3, .08), 6)); box((-.42, 0, 1.45), (.36, .5, .4), i, .05); hose([(-.3, .1, 1.3), (-.35, .1, 1.05), (-.1, .1, 1.0)], .05, RUBBER())
    for o in set(bpy.data.objects) - old: o.matrix_world = Matrix.Rotation(a, 4, 'Z') @ o.matrix_basis


def radar(a=-.9): radar_base(); radar_head(a)


def beacon(on=True):
    """Маяк модулей: стеклянный столб в катушках, четыре лапы с усилителями."""
    i, s = IRON(), STEEL(); g = glow((.55, .3, 1), 5) if on else plain((.09, .05, .17), .15); octo(2.9, 2.9, .85, .14, stone(1), 0, .05); lathe((0, 0, .12), (0, 0, .6), [(0, .95), (.3, .9), (.5, .62), (1, .5)], metal((.14, .16, .18)), 60); ring((0, 0, .3), (0, 0, .38), .94, .1, BRASS(), 60); skirt(.84, .14, .4)
    cyl((0, 0, .6), (0, 0, 2.1), .13, g, n=28); [ring((0, 0, .68 + k * .19), (0, 0, .76 + k * .19), .36 - k * .022, .1, COPPER() if k % 2 else i, 48) for k in range(7)]
    for t in (45, 135, 225, 315):
        c, d = pol(1.08, t), pol(.3, t); cyl((c.x, c.y, .1), (c.x, c.y, .5), .24, metal(VIO), .2); bolts((c.x, c.y, .48), .15, 6, s=.022); ball((c.x, c.y, .52), .1, g); tube([(c.x, c.y, .5), (c.x * .82, c.y * .82, 1.3), (d.x, d.y, 1.95)], .05, s, .4)
    ring((0, 0, 1.92), (0, 0, 2.04), .4, .1, metal(VIO), 48); lathe((0, 0, 2.08), (0, 0, 2.5), [(0, .2), (.4, .24), (.8, .14), (1, .03)], g, 40); [cyl(pol(.3, t, 2.0), pol(.12, t, 2.6), .018, s, n=8) for t in (0, 120, 240)]
    for x, m in ((-.32, BLU), (.32, ORG)): box((x, -1.1, .32), (.36, .3, .34), metal((.13, .14, .14)), .03); box((x, -1.12, .5), (.26, .2, .05), metal(m), .01); lamp((x, -1.26, .36), (.2, 1, .3), .03)


# ---------- стены ----------
def walltile(m):
    """Кусок стены по соседям: биты 0 север, 1 восток, 2 юг, 3 запад. Прямой кусок без столбика."""
    q = random.Random(m); n = [m >> k & 1 for k in range(4)]; line = m in (5, 10); X = (-.5 if n[3] else -.3, .5 if n[1] else .3); Y = (-.5 if n[2] else -.3, .5 if n[0] else .3)
    def run(lo, hi, v):
        for lay in range(4):
            k = max(1, round((hi - lo) / .3)); w = (hi - lo) / k
            for y in (-.17, .17):
                x = lo - (w * .5 if lay % 2 else 0)
                for _ in range(k + lay % 2):
                    a, b = max(lo, x), min(hi, x + w); x += w
                    if b - a > .05: u, j = (a + b) / 2, y + q.uniform(-.015, .015); e = (b - a - .012, .34 - lay * .02, .18); box((j, u, .1 + lay * .19) if v else (u, j, .1 + lay * .19), (e[1], e[0], e[2]) if v else e, stone(q.randrange(4)), .035, (0, 0, q.uniform(-.03, .03)))
        box((0, (lo + hi) / 2, .8) if v else ((lo + hi) / 2, 0, .8), (.2, hi - lo, .06) if v else (hi - lo, .2, .06), IRON(), .012)
        for u in (-.33, 0, .33):
            if lo < u < hi and (line or u): cyl((0, u, .82) if v else (u, 0, .82), (0, u, .98) if v else (u, 0, .98), .035, RUST(), .012, n=8, bev=.003)
    if n[1] or n[3] or not m: run(*X, False)
    if n[0] or n[2]: run(*Y, True)
    if not line:                                                                        # столбик на углах и концах
        for z in range(4): octo(.74 - z * .015, .74 - z * .015, .12, .2, stone(z + m), .01 + z * .2, .03)
        octo(.82, .82, .14, .09, stone(1), .81, .025); cyl((0, 0, .9), (0, 0, 1.08), .05, RUST(), .015, n=8); [cyl((x, y, .9), (x, y, 1.0), .03, RUST(), .01, n=8, bev=.003) for x in (-.26, .26) for y in (-.26, .26)]


def gate(op=0., v=False):
    """Ворота: две тумбы с моторами, полосатые створки опускаются в землю. v — стена идёт вверх."""
    i, s = IRON(), STEEL(); T = Matrix.Rotation(math.pi / 2 if v else 0, 4, 'Z'); old = set(bpy.data.objects); h = .84 * (1 - op) + .06; box((0, 0, .02), (.8, .34, .05), s, .01)
    for f in (-1, 1): box((f * .43, 0, .45), (.16, .62, .9), i, .03); lamp((f * .43, -.2, .94), (.2, 1, .2) if op else (1, .2, .05), .04)
    for f in (-1, 1): x = f * .18; box((x, 0, h / 2), (.34, .16, h), hazard(), .02); [box((x, k * .09, h * z), (.34, .03, .06), s, .006) for z in ((.14, .5, .85) if not op else ()) for k in (-1, 1)]
    for o in set(bpy.data.objects) - old: o.matrix_world = T @ o.matrix_basis
    for f in (-1, 1): c = T @ V((f * .43, 0, 0)); cyl((c.x, c.y - (.08 if v else .31), .62), (c.x, c.y - (.13 if v else .38), .62), .07, metal(YEL))


def scene():
    put = lambda f, x, y, k=1., z=0.: group(f, x, y, 0, k, z); C = {'log': ORG, 'con': GRN}
    put(silo, -5.3, .9); put(roboport, 1.75, 5.6); put(solar, 5.55, 5.8); put(lambda: accumulator(.7), 8.5, 5.9)
    put(radar, 1.5, .3); put(beacon, 4.85, .3); put(lambda: laser(.55), 7.25, 1.2); put(lambda: laser(-2.2, False), 9.0, 1.2)
    for k, (c, l) in enumerate(((RED, (1, .25, .1)), (OCH, (1, .7, .15)), (BLU, (.2, .6, 1)), (VIO, (.75, .3, 1)), (GRN, (.3, 1, .3)))): put(lambda: lchest(c, l), .75 + k * 1.1, -2.9)
    for k in range(4): put((lambda: gate()) if k == 2 else (lambda: walltile((2 if k < 3 else 0) + (8 if k else 0))), 6.3 + k, -1.5)
    put(lambda: track(20.4), 0, -5.6); put(lambda: station('2'), -1.0, -7.5); put(lambda: signal(False, 0), 2.6, -7.15); put(lambda: signal(True, 2), 4.2, -7.15); put(loco, -7.9, -5.6)
    for k, x, y, z, a, l in (('log', 6.9, -7.7, 1.2, .3, COPPER()), ('con', 8.8, -7.7, 1.2, -.3, None)): group(lambda: bot(k, x, l), x, y, a, 1.3, z)

if __name__ == '__main__':
    reset(4); a = sys.argv[2:]
    if a and a[0] in globals():
        w, h = {'silo': (10, 13), 'roboport': (5, 6), 'station': (4, 6), 'bot': (2, 2), 'signal': (2, 3)}.get(a[0], (4, 5)); globals()[a[0]](*map(eval, a[1:])); shoot(sys.argv[1], w, h, px=int(720 / w), pad=0, up=0, samples=10)
    else: scene(); shoot(sys.argv[1], 20, 17, px=90, pad=0, up=0, samples=12, crop=tuple(map(float, a)) if len(a) > 3 else None)

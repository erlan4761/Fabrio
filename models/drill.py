"""Электробур «Краб»: python drill.py body|rotor <папка>. Потом python pack.py собирает img/."""
import sys
from kit import *

DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]          # выдача: север, восток, юг, запад
FRAMES = 12                                        # ротор повторяется каждые 60 градусов


def build(d=1, pipes=False, turn=0.):
    c, i, y = metal((.06, .19, .2)), IRON(), metal((.5, .3, .035)); ux, uy = DIRS[d]; a0 = math.atan2(uy, ux); s = -1 if d == 3 else 1      # мотор уступает место лотку
    rubble((0, 0, 0), 1.0, 190)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k, p, e = V((sx * .72, sy * .6, .62)), V((sx * 1.22, sy * 1.2, .06)), V((sx * 1.18, sy * 1.0, .95)); cyl((p.x, p.y, 0), (p.x, p.y, .1), .23, i, n=24); bolts((p.x, p.y, .1), .16, 6, s=.024); cyl(k, e, .13, y, .1, n=20); cyl(e, p, .1, y, .07, n=20); ball(e, .15, i); piston(k + V((0, 0, .2)), e.lerp(p, .45), .055, STEEL())
    lathe((0, 0, .1), (0, 0, .75), [(0, .92), (.1, 1.0), (.55, 1.0), (.65, .92), (1, .88)], c); ring((0, 0, .72), (0, 0, .92), .94, .17, c); bolts((0, 0, .92), .86, 18, s=.03, a0=.17); cyl((0, 0, .74), (0, 0, .765), .78, VOID(), bev=0)
    for k in range(6):
        a = k / 6 * math.tau + .25 - turn; q = V((math.cos(a), math.sin(a), 0)); u = V((-q.y, q.x, 0)); cyl(q * .15 + V((0, 0, .84)), q * .66 + V((0, 0, .8)), .12, STEEL(), .09, n=16)
        for r in (.36, .52, .68): t = q * r + V((0, 0, .88)); cyl(t, t + V((0, 0, .1)) - u * .12, .06, BRASS(), .012, n=8, bev=.004)
    lathe((0, 0, .74), (0, 0, 1.12), [(0, .32), (.5, .3), (.7, .2), (1, .15)], y); gear((0, 0, 1.08), .17, .05, 6, STEEL(), a0=-turn, holes=6)
    skirt(1.0, .18, .56, 200, 340, 9, seed=6); lathe((.55 * s, .95, .1), (.55 * s, .95, .95), [(0, .15), (.85, .15), (1, .07)], metal((.42, .12, .03))); pipe([(.55 * s, .95, .95), (.55 * s, .95, 1.1), (.3 * s, .85, 1.1), (.25 * s, .8, .9)], .035, COPPER(), .08)
    cyl((-1.15 * s, -.28, .5), (-1.15 * s, .38, .5), .24, i)
    for q in (-.2, 0, .2): ring((-1.15 * s, q + .02, .5), (-1.15 * s, q + .08, .5), .27, .06, STEEL())
    hose([(-1.1 * s, .4, .6), (-.95 * s, .85, .8), (-.4 * s, .95, .9), (-.2 * s, .82, .85)], .075, COPPER())
    box((0, -1.02, .5), (.52, .12, .22), i, .02)
    for x in (-.13, .13): cyl((x, -1.08, .5), (x, -1.11, .5), .055, i, n=16, bev=.005); ball((x, -1.11, .5), .042, plain((.05, .05, .045), .3))
    if d != 2: box((0, -1.0, .27), (.7, .1, .12), hazard(), .01)
    # лоток и стрелка выдачи
    R = Matrix.Rotation(a0, 4, 'Z'); box(R @ V((1.26, 0, .26)), (.5, .62, .1), i, .02, (0, .3, a0))
    for t in (-.3, .3): box(R @ V((1.26, t, .34)), (.5, .05, .2), i, .01, (0, .3, a0))
    box(R @ V((.955, 0, .95)), (.36, .5, .07), IRON(), .025, (0, 0, a0)); poly([(.845, -.17), (1.095, 0), (.845, .17), (.905, 0)], .03, glow((1, .55, .04), 1.7), .985, .005, R)
    if pipes:
        for k in range(4):
            if k == d: continue
            x, w = DIRS[k]; q = V((x, w, 0)); z = V((0, 0, .16)); cyl(q * .9 + z, q * 1.5 + z, .15, RUST(), n=28); cyl(q * 1.38 + z, q * 1.5 + z, .23, STEEL(), n=28); bolts(q * 1.38 + z, .19, 6, -q, .022)


if __name__ == '__main__':
    what, out = sys.argv[1:3]; only = [int(q) for q in sys.argv[3:]]
    for k in only or range(8 if what == 'body' else FRAMES):
        reset(3)
        if what == 'body': build(k % 4, k > 3); shoot(f'{out}/body{k}.png', px=128, pad=.5, up=0, samples=24)
        else: build(1, turn=k / FRAMES * math.pi / 3); shoot(f'{out}/rotor{k:02}.png', px=128, pad=.5, up=0, samples=24, crop=(1.02, .3, 2.98, 2.3))

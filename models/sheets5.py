"""Листы пятой партии: атомные постройки, огнемёт, артиллерия на земле и на рельсах, машина, танк, лампа, динамик, мина. Все кадры лежат плотно, рамки в js/boxes.js."""
import wave5 as Q
from kit import *
from wave3 import group
from sheets3 import tight, stand

SPIN = 6                                           # кадров на шаг лопаток турбины
DRUM = 8                                           # кадров на треть оборота барабанов
NAMES = ('reactor', 'heat_pipe', 'exchanger', 'turbine', 'centrifuge', 'flame_base', 'flame_head', 'arty_base', 'arty_head', 'arty_wagon', 'car', 'car_gun', 'driver', 'tank_car', 'tank_head', 'lamp', 'speaker', 'landmine')


def add(S, TOP, SCALE):
    def new(n, w, h, cols, L, top=0, c=96): S[n] = (w, h, cols, L); TOP[n] = top; SCALE[n] = c
    turn = lambda f, d: group(f, 0, 0, -d * math.pi / 2); wheel = lambda n, f, c, k=1.: [lambda i=i: stand(n, f, i / c * math.tau, k) for i in range(c)]
    new('reactor', 5, 5, 2, [lambda o=o: Q.reactor(o) for o in (False, True)], .7, 88); new('heat_pipe', 1, 1, 8, [lambda m=m: Q.heat_pipe(m, False) for m in range(16)])
    new('exchanger', 3, 3, 4, [lambda o=o, d=d: turn(lambda: Q.exchanger(o), d) for o in (False, True) for d in range(4)], .3)
    new('turbine', 5, 5, 4, [lambda k=k, d=d: turn(lambda: Q.turbine(k / SPIN * math.tau / 20), d) for d in (0, 1) for k in range(SPIN)], .6, 88)
    new('centrifuge', 3, 3, 3, [lambda: Q.centrifuge(0, False)] + [lambda k=k: Q.centrifuge(k / DRUM * math.tau / 3) for k in range(DRUM)], .4)
    new('flame_base', 3, 3, 4, [lambda d=d: turn(Q.flame_base, d) for d in range(4)], .2); new('flame_head', 2, 2, 6, wheel('flame', Q.flame_head, 24), .8)
    new('arty_base', 3, 3, 1, [Q.arty_base]); new('arty_head', 4.4, 4.4, 6, wheel('gun', Q.arty_head, 24), 1.8, 76)
    new('arty_wagon', 3.2, 3.2, 8, [lambda k=k: stand('awagon', Q.arty_wagon, k / 32 * math.tau, .75) for k in range(16)], .5, 72)
    new('car', 2.4, 2.4, 8, wheel('car', Q.car, 32), .4, 80); new('car_gun', 1.6, 1.6, 6, wheel('mg', Q.car_gun, 24), 0, 80); new('driver', 1, 1, 8, wheel('driver', Q.driver, 16), .2, 80)
    new('tank_car', 3.2, 3.2, 8, wheel('tank', Q.tank_car, 32), .3, 76); new('tank_head', 3.4, 3.4, 6, wheel('thead', Q.tank_head, 24), .5, 76)
    new('lamp', 1, 1, 2, [lambda o=o: Q.lamp_post(o) for o in (False, True)], .3); new('speaker', 1.2, 1, 1, [Q.speaker], .4); new('landmine', 1, 1, 1, [Q.landmine])


def pack(have, cells, over, S, TOP, SCALE, to, boxes):
    for n in NAMES:
        if not have(n): continue
        L = cells(n); w, h, cols, F = S[n]; c = SCALE[n]; ax, ay = (w / 2 + .5) * c, (h / 2 + .5 + TOP[n]) * c
        if n in ('reactor', 'lamp'): L = [L[0], over(*L)]
        if n == 'exchanger': L = L[:4] + [over(a, b) for a, b in zip(L, L[4:])]
        if n == 'centrifuge': L = L[:1] + [over(L[0], q) for q in L[1:]]
        if n == 'turbine': L = [q for d in (0, 1) for B in [L[d * SPIN:(d + 1) * SPIN]] for q in B[:1] + [over(B[0], q) for q in B[1:]]]
        im, boxes[n] = tight(L, ax, ay, c); to(im, n, 80, 60)

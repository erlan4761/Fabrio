"""Листы четвёртой партии: шахта, станция, светофоры, лазер, роботы и их база, сундуки снабжения, энергия, радар, маяк, стены. Все кадры лежат плотно, рамки в js/boxes.js."""
import numpy as np
from PIL import Image
import wave4 as Z
from kit import *
from sheets3 import tight, stand, face

CHESTS = ((Z.RED, (1, .25, .1)), (Z.OCH, (1, .7, .15)), (Z.BLU, (.2, .6, 1)), (Z.VIO, (.75, .3, 1)), (Z.GRN, (.3, 1, .3)))
ARMS = 6                                           # кадров движения рук шахты
NAMES = ('silo', 'rocket', 'station', 'beam', 'slab', 'signals', 'laser_base', 'laser_head', 'bots', 'roboport', 'lchests', 'solar', 'accumulator', 'radar_base', 'radar_head', 'beacon', 'walls', 'gates')


def add(S, TOP, SCALE):
    def new(n, w, h, cols, L, top=0, c=96): S[n] = (w, h, cols, L); TOP[n] = top; SCALE[n] = c
    new('silo', 9, 9, 4, [lambda: Z.silo(0, None)] + [lambda k=k: Z.silo(0, k / ARMS) for k in range(ARMS)], 2.8, 72)
    new('rocket', 3, 3, 1, [lambda: Z.rocket(.2)], 4.2, 72)
    new('station', 2, 2, 1, [Z.booth], .5); new('beam', 6.4, 6.4, 2, [lambda d=d: Z.beam(d) for d in range(4)], 1.9, 80); new('slab', 2, 2, 2, [Z.slab, lambda: Z.slab(True)])
    new('signals', 1, 1, 2, [lambda c=c: Z.signal(c, -1) for c in (False, True)], 1); new('laser_base', 2, 2, 1, [Z.laser_base]); new('laser_head', 2, 2, 6, [lambda k=k: Z.laser_head(k / 24 * math.tau) for k in range(24)], .3)
    new('bots', 1.2, 1.2, 8, [lambda n=n, t=t, d=d: stand(f'{n}{t}', lambda: Z.bot(n, t * .5), face(d, 8)) for n in ('log', 'con') for t in range(2) for d in range(8)], .2)
    new('roboport', 4, 4, 3, [lambda k=k: Z.roboport(k / 4 * 1.1, False) for k in range(5)], .3, 88)
    new('lchests', 1, 1, 5, [lambda q=q: Z.lchest(*q) for q in CHESTS], .3); new('solar', 3, 3, 1, [Z.solar], .3); new('accumulator', 2, 2, 1, [lambda: Z.accumulator(.01)], .3)
    new('radar_base', 3, 3, 1, [Z.radar_base]); new('radar_head', 3, 3, 8, [lambda k=k: stand('dish', lambda: Z.radar_head(0), k / 24 * math.tau) for k in range(24)], .8, 80); new('beacon', 3, 3, 2, [lambda o=o: Z.beacon(o) for o in (False, True)], .6)
    new('walls', 1, 1, 8, [lambda m=m: Z.walltile(m) for m in range(16)], .3); new('gates', 1, 1, 4, [lambda o=o, v=v: Z.gate(o, v) for v in (False, True) for o in (0, 1)], .3)


def pack(have, cells, over, S, TOP, SCALE, to, boxes):
    for n in NAMES:
        if not have(n): continue
        L = cells(n); w, h, cols, F = S[n]; c = SCALE[n]; ax, ay = (w / 2 + .5) * c, (h / 2 + .5 + TOP[n]) * c
        if n == 'silo':                            # корпус, затем по четвертям: задняя левая, задняя правая с башней, передние
            y = round(ay - .75 * c); x = round(ax); R = [L[0]]
            for q in L[1:]:
                o = over(L[0], q)
                for b in ((0, 0, x, y), (x, 0, o.width, y), (0, y, x, o.height), (x, y, o.width, o.height)): p = Image.new('RGBA', o.size); p.paste(o.crop(b), b[:2]); R.append(p)
            L = R
        if n == 'roboport': L = L[:1] + [over(L[0], q) for q in L[1:]]
        if n == 'beacon': L = [L[0], over(*L)]
        im, boxes[n] = tight(L, ax, ay, c); to(im, n, 80, 60)

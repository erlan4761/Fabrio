"""Снимки природы из папки в img/*.webp: python natpack.py <папка>"""
import os, sys
from PIL import Image
to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); os.makedirs(to, exist_ok=True); all_ = 0
for n, q in [('soil0', 82), ('soil1', 82), ('soil2', 82), ('soil3', 82), ('water', 70), ('trees', 86), ('rocks', 88), ('ore', 88), ('decor', 88)]:
    f = f'{to}/{n}.webp'; Image.open(f'{sys.argv[1]}/{n}.png').save(f, quality=q, method=6, alpha_quality=80); s = os.path.getsize(f); all_ += s; print(n, s // 1024, 'КБ')
print('всего', all_ // 1024, 'КБ')

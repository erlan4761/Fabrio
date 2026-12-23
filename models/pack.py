"""Собирает снимки бура в полосы для игры: python pack.py <папка со снимками>."""
import sys
from math import tan
from PIL import Image, ImageDraw
from kit import ELEV

SRC, OUT, C = sys.argv[1], '../img', 96            # точек на клетку в игре
# корпус: 8 картинок 4×4 клетки (4 направления, потом они же с трубами); края тени гасим, чтобы не было среза
fade = Image.new('L', (512, 512), 0); f = fade.load()
for y in range(512):
    for x in range(512): f[x, y] = min(255, 14 * min(x, y, 511 - x, 511 - y))
strip = Image.new('RGBA', (8 * 4 * C, 4 * C))
for k in range(8):
    m = Image.open(f'{SRC}/body{k}.png').convert('RGBA'); a = m.getchannel('A'); m.putalpha(Image.composite(a, Image.eval(a, lambda q: 0), fade)); strip.paste(m.resize((4 * C, 4 * C), Image.LANCZOS), (k * 4 * C, 0))
strip.save(f'{OUT}/drill.webp', quality=88, method=6)
# ротор: 12 кадров, вырезан круг внутри обода
cx, cy, r = 256, (2 - .92 / tan(ELEV)) * 128, .75 * 128; n = 12; side = 152; S = 4
mask = Image.new('L', (512 * S, 512 * S), 0); ImageDraw.Draw(mask).ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=255); mask = mask.resize((512, 512), Image.LANCZOS)
strip = Image.new('RGBA', (n * side, side)); h = side * 128 / C / 2
for k in range(n):
    m = Image.open(f'{SRC}/rotor{k:02}.png').convert('RGBA'); full = Image.new('RGBA', (512, 512)); full.paste(m, (0, 0) if m.width == 512 else (round(1.02 * 128), round(.3 * 128))); full.putalpha(mask)
    strip.paste(full.resize((side, side), Image.LANCZOS, box=(cx - h, cy - h, cx + h, cy + h)), (k * side, 0))
strip.save(f'{OUT}/drill-rotor.webp', quality=88, method=6)

"""Colours the greyscale photographs and scans in the physics theory (physics/fig/t*.jpg used by physics/theory.json)
with a gradient map that suits each one: the light and dark of the picture are kept, only the colour is added.
A picture that already has colour is left alone, so this is safe to run again.
python tools/physics-photo-colour.py"""
import os
from PIL import Image

FIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'physics', 'fig')
WHITE = [(0, (12, 16, 40)), (.45, (40, 92, 170)), (.8, (150, 190, 235)), (1, (255, 255, 255))]  # a blue duotone
MAPS = {
    't204_01': [(0, (6, 4, 22)), (.25, (40, 22, 92)), (.5, (96, 60, 170)), (.72, (226, 128, 72)), (.9, (255, 214, 150)), (1, (255, 255, 255))],  # the Big Bang
    't204_07': [(0, (10, 30, 140)), (.3, (40, 120, 230)), (.5, (120, 220, 230)), (.65, (250, 225, 90)), (.82, (240, 110, 40)), (.96, (200, 30, 30)), (1, (255, 255, 255))],  # the CMB
    't196_07': [(0, (8, 0, 14)), (.4, (110, 20, 110)), (.75, (240, 110, 210)), (1, (255, 240, 255))],  # a glowing discharge tube
    't197_12': [(0, (10, 0, 0)), (.45, (120, 10, 10)), (.8, (250, 60, 50)), (1, (255, 235, 230))],  # red laser light
    't206_04': [(0, (4, 14, 6)), (.45, (30, 110, 50)), (.8, (120, 240, 120)), (1, (240, 255, 240))],  # green fluorescence
    't207_08': [(0, (2, 8, 20)), (.45, (20, 90, 150)), (.8, (100, 220, 240)), (1, (240, 255, 255))],  # diffraction rings
    't196_05': [(0, (6, 24, 34)), (.5, (40, 130, 160)), (.85, (170, 230, 240)), (1, (255, 255, 255))],  # a glass prism
}
NAMES = ['t190_09', 't195_08', 't196_05', 't196_07', 't197_12', 't199_03', 't199_06', 't204_01', 't204_07', 't206_04', 't207_08']

def lut(stops):
    out = []
    for i in range(256):
        f = i / 255
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if f <= b:
                t = (f - a) / (b - a) if b > a else 0; out.append(tuple(round(ca[k] + (cb[k] - ca[k]) * t) for k in range(3))); break
    return out

for n in NAMES:
    f = os.path.join(FIG, n + '.jpg')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB'); s = im.resize((48, 48)).load()
    if any(abs(s[x, y][0] - s[x, y][1]) > 14 or abs(s[x, y][1] - s[x, y][2]) > 14 for x in range(48) for y in range(48)):
        print(n, 'already in colour'); continue
    L = lut(MAPS.get(n, WHITE)); g = im.convert('L'); px = g.load(); out = Image.new('RGB', im.size); po = out.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            v = px[x, y]; po[x, y] = (255, 255, 255) if v > 247 else L[v]
    out.save(f, quality=88); print(n, 'coloured')

"""Cuts the toy-theatre pieces for the opening out of Champlain's 1613 map (src/img/map.webp).

Each piece is the map's own ink, sharpened, on a hand-tinted piece of paper with a cut edge.
Run: python scripts/cut-ships.py   (needs Pillow and numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

IMG = Path(__file__).resolve().parent.parent / 'src' / 'img'
K = 4  # work at four times the size of the map, save at `out` times
INK = (38, 27, 18)
PAPER = '#fbf4e4'
WOOD, WOOD_DARK, BLUE, RED, SEA = '#c79c66', '#8f6738', '#7fa9b3', '#b5353a', '#a9c6c9'
themap = Image.open(IMG / 'map.webp').convert('RGBA')


def curve(pts, steps=8):
    """A closed smooth line through the points, so the cut looks like scissors and not a ruler."""
    n, out = len(pts), []
    for i in range(n):
        a, b, c, d = (np.array(pts[(i + k) % n], float) for k in (-1, 0, 1, 2))
        for s in range(steps):
            t = s / steps
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)))
    return out


def cut(name, box, outline, washes, keep=None, drop=(), extra=None, out=3):
    """box: where on the map. outline: the scissors. washes: (colour, points). drop: ink to rub out."""
    w, h = box[2] - box[0], box[3] - box[1]
    size = (w * K, h * K)
    up = lambda pts: [(x * K, y * K) for x, y in pts]
    alpha = np.asarray(themap.crop(box).resize(size, Image.LANCZOS).split()[3], float)
    ink = Image.fromarray((np.clip((alpha - 70) / 90, 0, 1) * 255).astype('uint8'))
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon(up(curve(keep or outline)), fill=255)
    d = ImageDraw.Draw(mask)
    for pts in drop:
        d.polygon(up(pts), fill=0)
    ink = Image.composite(ink, Image.new('L', size, 0), mask)

    shape = Image.new('L', size, 0)
    ImageDraw.Draw(shape).polygon(up(curve(outline)), fill=255)
    art = Image.new('RGBA', size, PAPER)
    wash = Image.new('RGBA', size, (0, 0, 0, 0))
    d = ImageDraw.Draw(wash)
    for colour, pts in washes:
        d.polygon(up(pts), fill=colour)
    art.alpha_composite(wash.filter(ImageFilter.GaussianBlur(2)))
    if extra:
        extra(ImageDraw.Draw(art), K)
    art.paste(INK, (0, 0), ink)
    art.putalpha(shape)
    art = art.resize((w * out, h * out), Image.LANCZOS)
    art.save(IMG / f'{name}.webp', quality=86, method=6)
    print(name, art.size, (IMG / f'{name}.webp').stat().st_size // 1024, 'KB')


def keel(d, k):
    """The map's ship sits in the sea. Ours gets lifted out of it, so it needs a bottom."""
    hull = [(62, 297), (98, 299), (160, 300), (228, 296), (236, 284), (230, 308), (214, 324), (180, 333), (120, 333), (84, 325), (68, 312)]
    d.polygon([(x * k, y * k) for x, y in hull], fill=WOOD_DARK)
    for y, x0, x1 in ((305, 68, 228), (313, 74, 222), (321, 84, 212), (328, 104, 196)):
        pts = [(x * k, (y + 2.5 * np.sin((x - x0) / (x1 - x0) * np.pi)) * k) for x in range(x0, x1, 4)]
        d.line(pts, fill=INK, width=5)
    d.line([(x * k, y * k) for x, y in hull + hull[:1]], fill=INK, width=8, joint='curve')


cut('cut-ship', (140, 560, 490, 900),
    [(138, 4), (170, 5), (198, 6), (200, 50), (172, 52), (186, 64), (184, 78), (196, 82), (206, 86), (240, 88), (272, 92), (270, 100), (222, 107),
     (238, 126), (256, 116), (290, 118), (330, 120), (344, 140), (310, 145), (272, 145), (256, 146), (262, 160), (300, 182), (304, 202),
     (280, 194), (244, 180), (228, 180), (236, 212), (248, 246), (268, 242), (274, 250), (258, 264), (240, 272), (238, 296), (232, 312),
     (216, 328), (180, 338), (118, 338), (80, 329), (62, 312), (54, 296), (54, 262), (52, 234), (64, 224), (74, 200), (60, 180), (46, 152), (60, 150), (92, 160),
     (92, 142), (102, 142), (108, 152), (116, 128), (98, 124), (100, 112), (124, 96), (136, 60)],
    [(BLUE, [(149, 12), (167, 12), (167, 25), (149, 25)]), (BLUE, [(173, 13), (192, 13), (192, 27), (173, 26)]),
     (BLUE, [(149, 31), (167, 31), (167, 44), (149, 44)]), (BLUE, [(173, 32), (192, 32), (192, 46), (173, 45)]),
     (RED, [(250, 130), (264, 121), (280, 129), (295, 126), (308, 132), (326, 127), (336, 137), (326, 131), (308, 138), (290, 136), (278, 138), (266, 130)]),
     (RED, [(200, 93), (235, 92), (266, 95), (236, 97), (202, 101)]),
     (WOOD, [(58, 236), (70, 231), (82, 235), (86, 250), (132, 251), (140, 266), (180, 270), (196, 260), (236, 259), (266, 248), (262, 256), (240, 266), (236, 296), (62, 298)]),
     (WOOD, [(127, 127), (160, 127), (152, 143), (136, 143)]), (WOOD, [(188, 145), (209, 143), (203, 160), (194, 160)]),
     (SEA, [(108, 124), (102, 118), (178, 72), (170, 90), (158, 94), (140, 106)]),
     (SEA, [(170, 202), (256, 124), (248, 140), (236, 160), (216, 174), (190, 198)]),
     (SEA, [(56, 160), (70, 170), (118, 218), (100, 214), (78, 198), (64, 178)])],
    drop=[[(0, 298.5), (350, 298.5), (350, 340), (0, 340)], [(240, 268), (350, 256), (350, 340), (240, 340)],
          [(0, 258), (56, 258), (56, 340), (0, 340)], [(0, 100), (100, 100), (100, 116), (0, 121)], [(0, 60), (134, 60), (130, 76), (0, 76)]],
    extra=keel)

cut('cut-boat', (1540, 220, 1740, 440),
    [(88, 6), (118, 14), (119, 24), (102, 32), (116, 70), (132, 118), (158, 138), (168, 142), (166, 164), (158, 184), (162, 196), (146, 206), (110, 210),
     (60, 212), (26, 214), (30, 200), (22, 172), (38, 156), (60, 110), (66, 92), (38, 48), (48, 44), (76, 70), (86, 40)],
    [(RED, [(94, 16), (114, 19), (94, 23)]),
     (SEA, [(44, 52), (156, 148), (120, 152), (72, 162), (82, 130), (76, 96)]),
     (WOOD, [(28, 172), (40, 162), (58, 166), (68, 178), (92, 178), (140, 168), (160, 146), (162, 160), (138, 184), (116, 198), (60, 202), (38, 196)])])

cut('cut-serpent', (300, 365, 460, 460),
    [(14, 36), (26, 33), (36, 36), (56, 33), (68, 42), (100, 42), (110, 30), (104, 22), (92, 38), (80, 36), (74, 22), (90, 9), (108, 5), (126, 18), (130, 40), (126, 60), (144, 66), (100, 72), (40, 72), (14, 66)],
    [(SEA, [(22, 46), (40, 38), (56, 38), (62, 47), (80, 49), (102, 46), (114, 34), (112, 20), (98, 18), (108, 11), (122, 22), (124, 42), (116, 60), (40, 60), (24, 54)])],
    drop=[[(0, 63), (160, 63), (160, 95), (0, 95)], [(127, 40), (160, 40), (160, 95), (120, 95)], [(0, 44), (20, 44), (34, 56), (34, 64), (0, 64)]])

cut('cut-whale', (1535, 60, 1760, 160),
    [(4, 14), (20, 3), (44, 4), (62, 14), (72, 36), (100, 36), (140, 42), (164, 44), (158, 28), (172, 24), (186, 34), (206, 24), (222, 30), (204, 48), (198, 66), (214, 94), (170, 92), (110, 92), (60, 84), (40, 64), (32, 58), (12, 50)],
    [(SEA, [(46, 56), (58, 44), (76, 40), (110, 44), (150, 58), (176, 58), (184, 46), (168, 30), (188, 36), (212, 32), (196, 46), (190, 64), (170, 78), (120, 84), (70, 80), (48, 68)])])

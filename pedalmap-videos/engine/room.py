"""Bedroom wide shot, nightstand macro, window exterior POV."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import *

S = 2

def sc(pts, dx=0, dy=0):
    return [((x + dx) * S, (y + dy) * S) for x, y in pts]

def B(b):
    return [v * S for v in b]

RW, RH = 1440, 2560

def seg7(d, x, y, w, h, digit, color, th):
    """Seven-segment digit at logical coords (already scaled by caller)."""
    segs = {0: "abcfed", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg"}[digit]
    g = th * 0.15
    co = {"a": (x + g, y, x + w - g, y + th), "g": (x + g, y + h / 2 - th / 2, x + w - g, y + h / 2 + th / 2), "d": (x + g, y + h - th, x + w - g, y + h),
          "f": (x, y + g, x + th, y + h / 2 - g), "b": (x + w - th, y + g, x + w, y + h / 2 - g),
          "e": (x, y + h / 2 + g, x + th, y + h - g), "c": (x + w - th, y + h / 2 + g, x + w, y + h - g)}
    for s_ in segs:
        d.rounded_rectangle(co[s_], radius=th * 0.3, fill=color)

def clock_314(base, x, y, scale=1.0, color=(255, 50, 66, 255), digits=(3, 1, 4)):
    """Draw red digits 3:14 with glow. x,y logical top-left."""
    m = mask(base.size)
    d = ImageDraw.Draw(m)
    w, h, th = 70 * scale * S, 120 * scale * S, 16 * scale * S
    X, Y = x * S, y * S
    seg7(d, X, Y, w, h, digits[0], 255, th)
    d.ellipse((X + w + 18 * scale * S, Y + h * 0.28, X + w + 34 * scale * S, Y + h * 0.28 + 16 * scale * S), fill=255)
    d.ellipse((X + w + 18 * scale * S, Y + h * 0.62, X + w + 34 * scale * S, Y + h * 0.62 + 16 * scale * S), fill=255)
    seg7(d, X + w + 52 * scale * S, Y, w, h, digits[1], 255, th)
    seg7(d, X + 2 * w + 72 * scale * S, Y, w, h, digits[2], 255, th)
    paste_color(base, m, color, blur=22 * scale * S, opacity=0.9)
    paste_color(base, m, color)
    paste_color(base, m, (255, 170, 175, 255), opacity=0.35)

def small_lucia(L, cx, cy, look="phone"):
    """Tiny Lucía sitting in bed, phone in hands. cx,cy = head centre."""
    HAIR = hexc("#1E1628"); SK = hexc("#B49AA6"); PJ = hexc("#2C56C4")
    shape(L, sc([(cx - 70, cy - 40), (cx - 75, cy + 120), (cx - 95, cy + 200), (cx + 95, cy + 200), (cx + 75, cy + 120), (cx + 70, cy - 40), (cx, cy - 85)]), HAIR)
    body = [(cx - 150, cy + 420), (cx - 135, cy + 230), (cx - 90, cy + 150), (cx, cy + 130), (cx + 90, cy + 150), (cx + 135, cy + 230), (cx + 150, cy + 420)]
    bm = shape(L, sc(body), PJ)
    rng = np.random.default_rng(3)
    for i in range(16):
        x, y = rng.uniform(cx - 130, cx + 130), rng.uniform(cy + 170, cy + 410)
        ellipse(L, B((x - 5, y - 5, x + 5, y + 5)), hexc("#BFD3FF"), opacity=0.7)
    shape(L, sc([(cx - 22, cy + 60), (cx + 22, cy + 60), (cx + 22, cy + 140), (cx - 22, cy + 140)]), SK, smooth=False)
    hx = cx + (16 if look == "window" else 0)
    ellipse(L, B((hx - 58, cy - 72, hx + 58, cy + 78)), SK)
    # fringe
    shape(L, sc([(hx - 62, cy - 10), (hx - 55, cy - 60), (hx, cy - 85), (hx + 55, cy - 60), (hx + 62, cy - 10), (hx + 40, cy - 25), (hx + 20, cy - 8), (hx, cy - 24), (hx - 20, cy - 8), (hx - 40, cy - 25)]), HAIR)
    shape(L, sc([(hx - 62, cy - 20), (hx - 75, cy + 60), (hx - 60, cy + 160), (hx - 50, cy + 60)]), HAIR)
    shape(L, sc([(hx + 62, cy - 20), (hx + 75, cy + 60), (hx + 60, cy + 160), (hx + 50, cy + 60)]), HAIR)
    ex = 8 if look == "window" else 0
    ey = 6 if look == "phone" else 0
    for dx in (-22, 22):
        ellipse(L, B((hx + dx - 9 + ex, cy + 8 + ey - 7, hx + dx + 9 + ex, cy + 8 + ey + 7)), hexc("#E8EEF8"))
        ellipse(L, B((hx + dx - 5 + ex * 1.4, cy + 8 + ey - 5, hx + dx + 5 + ex * 1.4, cy + 8 + ey + 5)), hexc("#1A1228"))
        stroke(L, sc([(hx + dx - 12, cy - 14), (hx + dx + 12, cy - 18 if dx < 0 else cy - 14)]), HAIR, 4 * S)
    ellipse(L, B((hx - 9, cy + 46, hx + 9, cy + 58)), hexc("#3A1A2A"))
    # hands + phone
    px, py = cx, cy + 270
    shape(L, sc([(px - 45, py - 30), (px + 45, py - 30), (px + 52, py + 40), (px - 52, py + 40)]), hexc("#111628"), smooth=False)
    ellipse(L, B((px - 70, py - 10, px - 30, py + 40)), SK)
    ellipse(L, B((px + 30, py - 10, px + 70, py + 40)), SK)

def bedroom(look="phone", seed=5):
    w, h = RW * S, RH * S
    R = vgrad((w, h), hexc("#0B1330"), hexc("#0A1128"))
    # floor
    shape(R, sc([(0, 1760), (RW, 1760), (RW, RH), (0, RH)]), hexc("#0D1226"), smooth=False)
    for i in range(-12, 16):
        x0 = 720 + i * 120
        stroke(R, sc([(720 + i * 60, 1760), (x0 + i * 140, RH)]), hexc("#070A18"), 3 * S, smooth=False, opacity=0.7)
    for y in (1840, 1960, 2120, 2330):
        stroke(R, sc([(0, y), (RW, y)]), hexc("#080C1C"), 2 * S, smooth=False, opacity=0.5)
    # skirting
    rect(R, B((0, 1735, RW, 1770)), hexc("#151C3C"))
    # --- window (right) ---
    wx0, wy0, wx1, wy1 = 900, 330, 1330, 1130
    rect(R, B((wx0 - 30, wy0 - 30, wx1 + 30, wy1 + 50)), hexc("#1B2550"))
    sky = vgrad(((wx1 - wx0) * S, (wy1 - wy0) * S), hexc("#16285E"), hexc("#0A1636"))
    R.alpha_composite(sky, (wx0 * S, wy0 * S))
    R.alpha_composite(radial(R.size, (1180 * S, 470 * S), 160 * S, (170, 200, 255), 2.2, 0.7))
    ellipse(R, B((1145, 435, 1215, 505)), hexc("#E6EEFF"))
    ellipse(R, B((1160, 430, 1230, 500)), hexc("#16285E"))  # crescent bite
    # tree + rooftops silhouettes outside
    shape(R, sc([(wx0, 1130), (wx0, 900), (960, 860), (1010, 900), (1060, 820), (1120, 880), (1180, 840), (1240, 900), (wx1, 870), (wx1, 1130)]), hexc("#060B1C"))
    for (x, y, r) in [(950, 720, 90), (1010, 640, 80), (920, 600, 70), (1040, 760, 70)]:
        ellipse(R, B((x - r, y - r, x + r, y + r)), hexc("#050918"), opacity=0.95)
    # window frame bars
    rect(R, B((wx0, wy0, wx1, wy0 + 18)), hexc("#22305E"))
    rect(R, B(((wx0 + wx1) / 2 - 9, wy0, (wx0 + wx1) / 2 + 9, wy1)), hexc("#22305E"))
    rect(R, B((wx0, (wy0 + wy1) / 2 - 9, wx1, (wy0 + wy1) / 2 + 9)), hexc("#22305E"))
    rect(R, B((wx0 - 50, wy1 + 20, wx1 + 50, wy1 + 55)), hexc("#26336A"))
    # curtains
    for side in (0, 1):
        if side == 0:
            pts = [(wx0 - 80, 260), (wx0 + 60, 260), (wx0 + 40, 700), (wx0 + 70, 1200), (wx0 - 90, 1230)]
        else:
            pts = [(wx1 - 60, 260), (wx1 + 80, 260), (wx1 + 90, 1230), (wx1 - 70, 1200), (wx1 - 40, 700)]
        cm = shape(R, sc(pts), hexc("#28305E"))
        fl = layer(R.size)
        for k in range(5):
            xx = pts[0][0] + 25 + k * 28
            stroke(fl, sc([(xx, 270), (xx - 6, 700), (xx + 8, 1200)]), hexc("#121735"), 10 * S, blur=6 * S, opacity=0.8)
        fl.putalpha(ImageChops.multiply(fl.getchannel("A"), cm))
        R.alpha_composite(fl)
    rect(R, B((wx0 - 120, 245, wx1 + 120, 262)), hexc("#3A4270"), radius=8 * S)
    # moonlight beam on wall/floor
    shape(R, sc([(wx0, wy1), (wx1, wy1), (1250, 2560), (380, 2560)]), hexc("#5C82D8"), blur=50 * S, opacity=0.12, smooth=False)
    # --- door ajar (left) ---
    rect(R, B((40, 520, 400, 1745)), hexc("#1E2650"))
    rect(R, B((70, 550, 370, 1745)), hexc("#020308"))
    shape(R, sc([(70, 550), (300, 520), (300, 1790), (70, 1745)]), hexc("#1A2148"), smooth=False)  # door leaf open towards us
    for (y0, y1) in ((620, 1060), (1140, 1680)):
        shape(R, sc([(100, y0 + 5), (270, y0 - 15), (270, y1 + 10), (100, y1)]), hexc("#151A3A"), smooth=False)
    ellipse(R, B((272, 1140, 292, 1160)), hexc("#5B648F"))
    # gap: faint something in the dark hallway
    rect(R, B((300, 560, 370, 1745)), hexc("#000000"))
    R.alpha_composite(radial(R.size, (345 * S, 1300 * S), (20 * S, 60 * S), (255, 40, 60), 2, 0.18))
    # --- wall decor ---
    rect(R, B((470, 360, 650, 560)), hexc("#2A3260"), radius=4 * S)
    rect(R, B((485, 375, 635, 545)), hexc("#3E5A9A"))
    shape(R, sc([(485, 545), (530, 450), (570, 500), (600, 440), (635, 545)]), hexc("#1C2C58"), smooth=False)
    rect(R, B((680, 400, 800, 540)), hexc("#2A3260"), radius=4 * S)
    rect(R, B((692, 412, 788, 528)), hexc("#7A4A6A"), opacity=0.6)
    # fairy lights (off)
    pts = [(420, 300), (520, 340), (640, 320), (760, 350), (860, 310)]
    stroke(R, sc(pts), hexc("#2C3460"), 3 * S)
    for p in catmull(pts, False, 3)[::2]:
        ellipse(R, B((p[0] - 6, p[1], p[0] + 6, p[1] + 14)), hexc("#3E4A80"))
    # shelf with books + plant + ROUTER
    rect(R, B((420, 760, 880, 782)), hexc("#2A2F5A"))
    rect(R, B((420, 782, 880, 800)), hexc("#0E1230"), opacity=0.8)
    bx = 440
    for i, (bw, bh, c) in enumerate([(26, 120, "#5A3A6E"), (22, 100, "#2F4A8A"), (30, 130, "#7A3A4A"), (20, 90, "#3A6A7A"), (28, 115, "#4A4A8A")]):
        rect(R, B((bx, 760 - bh, bx + bw, 760)), hexc(c))
        bx += bw + 3
    shape(R, sc([(bx + 10, 760), (bx + 60, 700), (bx + 10, 690)]), hexc("#3A4A7A"), smooth=False)
    rect(R, B((610, 700, 660, 760)), hexc("#5A4A6A"), radius=6 * S)
    for a in (-0.6, -0.2, 0.3, 0.7):
        stroke(R, sc([(635, 705), (635 + 60 * np.sin(a), 640 - 40 * np.cos(a)), (635 + 90 * np.sin(a), 640 + 10)]), hexc("#2E5A50"), 10 * S)
    # router
    rect(R, B((720, 715, 860, 760)), hexc("#1A1F3C"), radius=8 * S)
    rect(R, B((722, 717, 858, 726)), hexc("#3A4270"), radius=4 * S)
    for x in (735, 845):
        stroke(R, sc([(x, 720), (x - 8 if x < 800 else x + 8, 640)]), hexc("#1A1F3C"), 8 * S, smooth=False)
    for i, c in enumerate(["#5CFF9A", "#5CFF9A", "#5CFF9A", "#FF3348"]):
        x = 750 + i * 24
        ellipse(R, B((x - 5, 738, x + 5, 748)), hexc(c))
        R.alpha_composite(radial(R.size, (x * S, 743 * S), 18 * S, hexc(c), 2, 0.6))
    # --- bed ---
    rect(R, B((380, 960, 1110, 1420)), hexc("#1A1D3E"), radius=40 * S)
    rect(R, B((410, 990, 1080, 1420)), hexc("#22284E"), radius=30 * S)
    for x in range(460, 1080, 90):
        rect(R, B((x, 1010, x + 8, 1400)), hexc("#171A38"))
    shape(R, sc([(420, 1180), (600, 1120), (900, 1120), (1070, 1190), (1080, 1330), (420, 1330)]), hexc("#4A5C96"))
    shape(R, sc([(460, 1200), (700, 1160), (1040, 1210), (1000, 1290), (480, 1290)]), hexc("#7086C4"), blur=20 * S, opacity=0.5)
    L = layer(R.size)
    small_lucia(L, 745, 1100, look)
    # blanket + mattress
    shape(L, sc([(300, 1490), (520, 1440), (745, 1470), (980, 1430), (1200, 1480), (1230, 1760), (1180, 1820), (320, 1820), (270, 1760)]), hexc("#27305E"))
    for pts in ([(420, 1520), (520, 1650), (500, 1800)], [(820, 1510), (900, 1640), (960, 1800)], [(1100, 1500), (1130, 1700)]):
        stroke(L, sc(pts), hexc("#151A3E"), 16 * S, blur=10 * S, opacity=0.8)
    shape(L, sc([(280, 1780), (1220, 1780), (1220, 1850), (280, 1850)]), hexc("#121735"), smooth=False)
    R.alpha_composite(L)
    # phone glow
    R = add_light(R, radial(R.size, (745 * S, 1370 * S), (520 * S, 560 * S), (130, 200, 255), 1.8, 0.6), "screen")
    R = add_light(R, radial(R.size, (745 * S, 1360 * S), (70 * S, 50 * S), (230, 248, 255), 1.5, 0.9), "screen")
    # --- nightstand + clock ---
    rect(R, B((1150, 1390, 1400, 1760)), hexc("#1A2046"), radius=8 * S)
    rect(R, B((1140, 1370, 1410, 1400)), hexc("#262E5E"), radius=6 * S)
    rect(R, B((1175, 1440, 1375, 1450)), hexc("#0E1230"))
    ellipse(R, B((1262, 1530, 1288, 1556)), hexc("#3A4270"))
    rect(R, B((1180, 1290, 1330, 1370)), hexc("#0D1024"), radius=12 * S)
    clock_314(R, 1192, 1305, 0.33)
    # lamp
    shape(R, sc([(1340, 1170), (1400, 1170), (1420, 1260), (1320, 1260)]), hexc("#30386A"), smooth=False)
    rect(R, B((1365, 1260, 1375, 1370)), hexc("#30386A"))
    # rug + slippers + chair with clothes (left foreground)
    ellipse(R, B((380, 1900, 1180, 2150)), hexc("#1C2450"), opacity=0.9)
    ellipse(R, B((420, 1925, 1140, 2125)), hexc("#283270"), opacity=0.5, blur=8 * S)
    for x in (640, 730):
        ellipse(R, B((x, 1960, x + 70, 2000)), hexc("#5A4C7A"))
    rect(R, B((40, 1600, 300, 1640)), hexc("#1A1F42"))
    for x in (60, 270):
        rect(R, B((x, 1640, x + 18, 1990)), hexc("#151935"))
    rect(R, B((40, 1300, 70, 1640)), hexc("#151935"))
    shape(R, sc([(30, 1320), (180, 1360), (260, 1600), (220, 1720), (120, 1700), (60, 1600)]), hexc("#6A3A5A"))
    # global light: red alarm glow + vignette
    R = add_light(R, radial(R.size, (1255 * S, 1330 * S), (260 * S, 200 * S), (255, 40, 60), 2, 0.35), "screen")
    R = texture(R, 0.07, seed)
    return downsample(R, S)

# ---------------------------------------------------------------- nightstand macro
def nightstand(notif=True, digits=(3, 1, 4)):
    w, h = 1300 * S, 2312 * S
    R = vgrad((w, h), hexc("#070B1C"), hexc("#0B1128"))
    # wall + table top in perspective
    shape(R, sc([(0, 1150), (1300, 1080), (1300, 2312), (0, 2312)]), hexc("#1A2046"), smooth=False)
    shape(R, sc([(0, 1150), (1300, 1080), (1300, 1120), (0, 1195)]), hexc("#2E386E"), smooth=False)
    for y in range(1300, 2312, 140):
        stroke(R, sc([(0, y + 40), (1300, y - 20)]), hexc("#141A3C"), 3 * S, smooth=False, opacity=0.6)
    # lamp base, glass of water, book
    rect(R, B((960, 420, 1040, 1110)), hexc("#262E5C"))
    ellipse(R, B((880, 1080, 1120, 1140)), hexc("#2A3266"))
    shape(R, sc([(820, 120), (1180, 120), (1260, 440), (740, 440)]), hexc("#2A3266"), smooth=False)
    rect(R, B((120, 820, 260, 1160)), hexc("#5A7AC4"), opacity=0.25, radius=10 * S)
    rect(R, B((130, 960, 250, 1150)), hexc("#8AB0FF"), opacity=0.18, radius=8 * S)
    stroke(R, sc([(140, 840), (150, 1140)]), hexc("#DDE8FF"), 5 * S, opacity=0.5, smooth=False)
    shape(R, sc([(60, 1500), (520, 1440), (560, 1560), (90, 1630)]), hexc("#4A2E4E"), smooth=False)
    # clock body
    rect(R, B((330, 700, 960, 1130)), hexc("#0A0C18"), radius=50 * S)
    rect(R, B((360, 730, 930, 1100)), hexc("#05060C"), radius=36 * S)
    clock_314(R, 405, 800, 1.6, digits=digits)
    # phone lying on the table (screen up, perspective)
    ph = [(330, 1560), (980, 1500), (1060, 2240), (300, 2300)]
    shape(R, sc(ph), hexc("#0C0F1C"), smooth=False)
    scr = [(352, 1584), (958, 1527), (1035, 2215), (325, 2272)]
    shape(R, sc(scr), hexc("#102044") if notif else hexc("#06080F"), smooth=False)
    if notif:
        R = add_light(R, radial(R.size, (680 * S, 1900 * S), (800 * S, 700 * S), (110, 170, 255), 1.6, 0.6), "screen")
    R = add_light(R, radial(R.size, (640 * S, 950 * S), (700 * S, 500 * S), (255, 40, 60), 1.8, 0.4), "screen")
    R = texture(R, 0.07, 4)
    return downsample(R, S)

def notif_card(img, quad_scale=1.0, sender="Número desconocido", body="¿Duermes?", t="3:14"):
    pass

# ---------------------------------------------------------------- exterior window POV
def exterior(look="phone"):
    w, h = 1440 * S, 2560 * S
    R = vgrad((w, h), hexc("#060A1A"), hexc("#0A1028"))
    # facade plaster with texture + bricks hint
    rng = np.random.default_rng(9)
    for i in range(120):
        x, y = rng.uniform(0, 1440), rng.uniform(0, 2560)
        rect(R, B((x, y, x + rng.uniform(60, 120), y + 30)), hexc("#0F1734"), opacity=0.5)
    # window opening
    wx0, wy0, wx1, wy1 = 260, 640, 1180, 1880
    rect(R, B((wx0 - 70, wy0 - 70, wx1 + 70, wy1 + 110)), hexc("#151C3A"))
    rect(R, B((wx0 - 90, wy1 + 40, wx1 + 90, wy1 + 110)), hexc("#202A54"))
    # inside room (dark) seen through glass
    inner = Image.new("RGBA", ((wx1 - wx0) * S, (wy1 - wy0) * S), hexc("#050816"))
    R.alpha_composite(inner, (wx0 * S, wy0 * S))
    # bed + Lucía inside, smaller
    L = layer(R.size)
    rect(L, B((380, 1250, 1080, 1600)), hexc("#151A38"), radius=30 * S)
    shape(L, sc([(400, 1400), (600, 1350), (900, 1360), (1060, 1420), (1060, 1500), (400, 1500)]), hexc("#3A4A80"))
    small_lucia(L, 720, 1330, look)
    shape(L, sc([(300, 1640), (520, 1600), (720, 1630), (940, 1590), (1160, 1630), (1180, 1880), (290, 1880)]), hexc("#202858"))
    R.alpha_composite(L)
    R = add_light(R, radial(R.size, (720 * S, 1600 * S), (420 * S, 460 * S), (130, 200, 255), 1.7, 0.65), "screen")
    R = add_light(R, radial(R.size, (720 * S, 1600 * S), (60 * S, 45 * S), (235, 250, 255), 1.5, 0.9), "screen")
    # half-drawn curtains inside
    shape(R, sc([(wx0, wy0), (wx0 + 200, wy0), (wx0 + 150, 1300), (wx0 + 220, wy1), (wx0, wy1)]), hexc("#1A2048"), opacity=0.92)
    shape(R, sc([(wx1, wy0), (wx1 - 180, wy0), (wx1 - 140, 1300), (wx1 - 200, wy1), (wx1, wy1)]), hexc("#1A2048"), opacity=0.92)
    # glass reflection + mullions
    shape(R, sc([(wx0, wy0), (wx0 + 260, wy0), (wx0 + 60, wy1), (wx0, wy1)]), hexc("#7090E0"), opacity=0.08, smooth=False)
    shape(R, sc([(wx0 + 420, wy0), (wx0 + 520, wy0), (wx0 + 330, wy1), (wx0 + 230, wy1)]), hexc("#7090E0"), opacity=0.06, smooth=False)
    rect(R, B(((wx0 + wx1) / 2 - 14, wy0, (wx0 + wx1) / 2 + 14, wy1)), hexc("#1A2250"))
    rect(R, B((wx0, wy0, wx1, wy0 + 24)), hexc("#1A2250"))
    rect(R, B((wx0, 1150, wx1, 1176)), hexc("#1A2250"))
    # condensation / rain streaks
    for i in range(40):
        x = rng.uniform(wx0, wx1); y = rng.uniform(wy0, wy1 - 100)
        stroke(R, sc([(x, y), (x + 2, y + rng.uniform(30, 90))]), hexc("#9AB4FF"), 2 * S, opacity=0.25, smooth=False)
    R = texture(R, 0.08, 6)
    R = downsample(R, S)
    return R

def branches_fg(size=(1440, 2560)):
    """Foreground branch/leaf silhouettes (to be blurred) as RGBA."""
    w, h = size
    L = Image.new("RGBA", size, (0, 0, 0, 0))
    S1 = 1
    rng = np.random.default_rng(21)
    def br(pts, wd):
        stroke(L, [(x, y) for x, y in pts], (3, 5, 12, 255), wd)
    br([(-50, 300), (200, 420), (380, 520), (520, 640)], 46)
    br([(200, 420), (260, 250), (330, 140)], 22)
    br([(1500, 2100), (1250, 2000), (1080, 2050), (940, 2150)], 50)
    br([(1250, 2000), (1180, 1820), (1220, 1700)], 22)
    for cx, cy, n in [(420, 560, 14), (300, 200, 10), (1100, 2030, 14), (1200, 1760, 10), (80, 330, 8)]:
        for i in range(n):
            x, y = cx + rng.normal(0, 90), cy + rng.normal(0, 70)
            a = rng.uniform(0, np.pi)
            l = rng.uniform(50, 90)
            pts = [(x, y), (x + l * 0.5 * np.cos(a) - 20 * np.sin(a), y + l * 0.5 * np.sin(a) + 20 * np.cos(a)), (x + l * np.cos(a), y + l * np.sin(a)),
                   (x + l * 0.5 * np.cos(a) + 20 * np.sin(a), y + l * 0.5 * np.sin(a) - 20 * np.cos(a))]
            shape(L, pts, (4, 7, 16, 255))
    return L

if __name__ == "__main__":
    import os, sys
    os.makedirs("__PROJ__/assets", exist_ok=True)
    what = sys.argv[1:]
    if "bedroom" in what:
        bedroom("phone").convert("RGB").save("__PROJ__/assets/bedroom_phone.png")
        bedroom("window").convert("RGB").save("__PROJ__/assets/bedroom_window.png")
    if "night" in what:
        nightstand(True).convert("RGB").save("__PROJ__/assets/night_on.png")
        nightstand(False).convert("RGB").save("__PROJ__/assets/night_off.png")
    if "ext" in what:
        exterior("phone").convert("RGB").save("__PROJ__/assets/ext_phone.png")
        exterior("window").convert("RGB").save("__PROJ__/assets/ext_window.png")
        b = branches_fg()
        b.save("__PROJ__/assets/branches.png")

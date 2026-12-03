"""Lucía close-up (chest up, holding phone, lit from below by the screen)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import *
from PIL import ImageDraw

CW, CH = 1200, 2134
S = 2

def sc(pts, dx=0, dy=0):
    return [((x + dx) * S, (y + dy) * S) for x, y in pts]

def B(box):
    return [v * S for v in box]

SKIN = hexc("#C9A79C")
SKIN_SH = hexc("#7D6378")
HAIR = hexc("#1E1628")
HAIR_HI = hexc("#4A3E66")
PJ = hexc("#2C56C4")
PJ_SH = hexc("#17327E")
PJ_HI = hexc("#5D8BF2")
GLOW = (150, 215, 255)
STYLE = dict(moons=True, piping="#DDE7FF", lapel="#3563D4", phone=True, glow=True, hair="long", glasses=False, beard=False, lashes=True, top="pajama", male=False)
def set_style(hair_c=None, hair_hi=None, pj=None, pj_sh=None, pj_hi=None, skin=None, skin_sh=None, **kw):
    global HAIR, HAIR_HI, PJ, PJ_SH, PJ_HI, SKIN, SKIN_SH
    if skin: SKIN = hexc(skin)
    if skin_sh: SKIN_SH = hexc(skin_sh)
    hair = hair_c
    if hair: HAIR = hexc(hair)
    if hair_hi: HAIR_HI = hexc(hair_hi)
    if pj: PJ = hexc(pj)
    if pj_sh: PJ_SH = hexc(pj_sh)
    if pj_hi: PJ_HI = hexc(pj_hi)
    STYLE.update(kw)

EXPR = {
    "sleepy":  dict(eo=0.55, pup=1.0, lx=0, ly=6, bi=0, bo=0, mouth="neutral", mo=0.0),
    "puzzled": dict(eo=0.85, pup=1.0, lx=0, ly=8, bi=-8, bo=6, mouth="neutral", mo=0.1, asym=True),
    "worried": dict(eo=0.95, pup=0.9, lx=0, ly=6, bi=-22, bo=8, mouth="open", mo=0.35),
    "scared":  dict(eo=1.18, pup=0.7, lx=0, ly=4, bi=-38, bo=10, mouth="open", mo=0.7),
    "terror":  dict(eo=1.32, pup=0.55, lx=0, ly=0, bi=-48, bo=14, mouth="fear", mo=1.0),
    "down":    dict(eo=0.62, pup=0.8, lx=0, ly=22, bi=-28, bo=8, mouth="open", mo=0.45),
    "smile":   dict(eo=0.95, pup=0.45, lx=0, ly=0, bi=6, bo=-4, mouth="smile", mo=0.0),
    "side":    dict(eo=1.15, pup=0.65, lx=26, ly=-2, bi=-40, bo=10, mouth="open", mo=0.6),
}

def background(seed=3):
    w, h = CW * S, CH * S
    bg = vgrad((w, h), hexc("#0A1028"), hexc("#060A18"))
    # moonlight patch from window on the wall (right)
    shape(bg, sc([(780, 0), (1200, 0), (1200, 900), (900, 1000)]), hexc("#2A4B92"), blur=40 * S, opacity=0.55, smooth=False)
    # window frame bars inside the patch
    for x in (940, 1080):
        shape(bg, sc([(x, 0), (x + 18, 0), (x + 10, 950), (x - 8, 930)]), hexc("#081024"), blur=6 * S, opacity=0.8, smooth=False)
    # headboard
    rect(bg, B((120, 700, 1080, 1600)), hexc("#1A1B36"), radius=60 * S)
    rect(bg, B((150, 730, 1050, 1600)), hexc("#22264A"), radius=50 * S, opacity=0.8)
    for x in range(200, 1050, 120):
        rect(bg, B((x, 760, x + 10, 1600)), hexc("#14152B"), opacity=0.7)
    # pillow
    shape(bg, sc([(150, 1250), (420, 1120), (800, 1110), (1060, 1220), (1100, 1500), (600, 1560), (120, 1520)]), hexc("#5A6EA6"))
    shape(bg, sc([(200, 1300), (500, 1190), (900, 1200), (1040, 1300), (900, 1420), (300, 1450)]), hexc("#7E92C8"), blur=30 * S, opacity=0.5)
    # shelf hint left with a tiny object
    rect(bg, B((0, 520, 300, 545)), hexc("#1C2244"))
    rect(bg, B((60, 430, 140, 520)), hexc("#2A2F55"), radius=8 * S)
    bg = texture(bg, 0.08, seed)
    return bg

def eye(base, cx, cy, e, flip=False):
    eo = e["eo"]
    w = 62
    up = 40 * eo
    lo = 22 * min(eo, 1.1)
    sgn = -1 if flip else 1
    tilt = 4 * sgn
    pts = [(cx - w, cy - 3), (cx - w * 0.55, cy - up * 0.95), (cx + w * 0.05, cy - up), (cx + w, cy + 5),
           (cx + w * 0.4, cy + lo), (cx - w * 0.4, cy + lo * 0.95)]
    if flip:
        pts = [(2 * cx - x, y) for x, y in pts]
    em = shape(base, sc(pts), hexc("#D9E2F2"))
    # iris + pupil
    ix, iy = cx + e["lx"] * 0.9, cy + e["ly"] * 0.6 - 2
    r = 31
    il = layer(base.size)
    ellipse(il, B((ix - r, iy - r, ix + r, iy + r)), hexc("#2A1F3E"))
    ellipse(il, B((ix - r * 0.8, iy - r * 0.8, ix + r * 0.8, iy + r * 0.8)), hexc("#57487E"), blur=4 * S)
    ellipse(il, B((ix - r * 0.6, iy, ix + r * 0.6, iy + r * 0.9)), hexc("#8A7FB8"), blur=6 * S, opacity=0.7)
    pr = 14 * e["pup"]
    ellipse(il, B((ix - pr, iy - pr, ix + pr, iy + pr)), hexc("#07050C"))
    # phone reflection (catchlight) + small dot
    rect(il, B((ix - 9, iy + 6, ix + 5, iy + 16)), hexc("#E8F6FF"), radius=2 * S)
    ellipse(il, B((ix + 10, iy - 14, ix + 16, iy - 8)), hexc("#FFFFFF"), opacity=0.9)
    # lid shadow on eyeball top
    shape(il, sc([(cx - w, cy - up), (cx + w, cy - up), (cx + w, cy - up * 0.35), (cx - w, cy - up * 0.35)]), hexc("#3B3256"), blur=8 * S, opacity=0.55, smooth=False)
    il.putalpha(ImageChops.multiply(il.getchannel("A"), em))
    base.alpha_composite(il)
    # upper lid line + lashes
    lid = [pts[0], pts[1], pts[2], pts[3]]
    taper_stroke(base, sc(lid), hexc("#120C1C"), (11 if STYLE["lashes"] else 7) * S, 4 * S)
    ox, oy = pts[0]
    d = 1 if not flip else -1
    if STYLE["lashes"]:
        taper_stroke(base, sc([(ox + 8 * d, oy - 2), (ox - 12 * d, oy - 12), (ox - 24 * d, oy - 14)]), hexc("#120C1C"), 5 * S, 2 * S)
    # crease
    crease = [(x, y - 16 - 6 * eo) for x, y in lid[1:3]]
    stroke(base, sc([(lid[0][0] + 14 * d, lid[0][1] - 16)] + crease + [(lid[3][0] - 10 * d, lid[3][1] - 16)]), hexc("#6E5670"), 3 * S, opacity=0.5)
    # lower lid soft + eyebag
    stroke(base, sc([pts[3], pts[4], pts[5], pts[0]]), hexc("#7B5E78"), 3 * S, opacity=0.6)
    bag = [(cx - 40 * d, cy + lo + 14), (cx, cy + lo + 22), (cx + 40 * d, cy + lo + 12)]
    stroke(base, sc(bag), hexc("#6A4F7C"), 6 * S, blur=3 * S, opacity=0.45)

def brow(base, cx, cy, e, flip=False):
    d = -1 if flip else 1
    inner = (cx + 50 * d, cy - 72 + e["bi"] * 0.8)
    peak = (cx - 8 * d, cy - 88 + e["bi"] * 0.35)
    outer = (cx - 70 * d, cy - 70 + e["bo"])
    if e.get("asym") and flip:
        peak = (peak[0], peak[1] - 14)
    taper_stroke(base, sc([inner, peak, outer]), hexc("#1A1222"), (20 if STYLE["male"] else 15) * S, (8 if STYLE["male"] else 5) * S)

def mouth(base, e):
    cx, cy = 600, 1080
    m, o = e["mouth"], e["mo"]
    if m == "smile":
        pts = [(cx - 62, cy - 14), (cx - 30, cy + 14), (cx, cy + 20), (cx + 30, cy + 14), (cx + 62, cy - 14), (cx + 30, cy + 26), (cx, cy + 32), (cx - 30, cy + 26)]
        shape(base, sc(pts), hexc("#2A1220"))
        tl = layer(base.size)
        shape(tl, sc([(cx - 50, cy - 6), (cx, cy + 12), (cx + 50, cy - 6), (cx + 30, cy + 10), (cx, cy + 18), (cx - 30, cy + 10)]), hexc("#D5DDEE"))
        base.alpha_composite(tl)
        stroke(base, sc([(cx - 66, cy - 18), (cx - 30, cy + 16), (cx, cy + 22), (cx + 30, cy + 16), (cx + 66, cy - 18)]), hexc("#5A3446"), 5 * S)
        return
    if m == "neutral":
        stroke(base, sc([(cx - 40, cy + 2), (cx - 10, cy - 2 + o * 6), (cx + 15, cy - 1), (cx + 38, cy + 3)]), hexc("#5A3446"), 6 * S)
        stroke(base, sc([(cx - 22, cy + 22), (cx, cy + 26), (cx + 22, cy + 22)]), hexc("#A87C93"), 8 * S, blur=3 * S, opacity=0.6)
    else:
        hh = 10 + 34 * o if m == "open" else 52
        ww = 34 + 6 * o if m == "open" else 40
        pts = [(cx - ww, cy), (cx - ww * 0.5, cy - hh * 0.35), (cx, cy - hh * 0.4), (cx + ww * 0.5, cy - hh * 0.35), (cx + ww, cy),
               (cx + ww * 0.55, cy + hh * 0.75), (cx, cy + hh * 0.85), (cx - ww * 0.55, cy + hh * 0.75)]
        shape(base, sc(pts, dy=0), hexc("#9A6A84"), blur=1)
        inner = [(x * 0.86 + cx * 0.14, y * 0.8 + cy * 0.2 + 2) for x, y in pts]
        mm = shape(base, sc(inner), hexc("#2A1220"))
        if m == "fear":
            tl = layer(base.size)
            rect(tl, B((cx - 26, cy - hh * 0.4, cx + 26, cy - hh * 0.4 + 12)), hexc("#D5DDEE"), radius=3 * S)
            tl.putalpha(ImageChops.multiply(tl.getchannel("A"), mm))
            base.alpha_composite(tl)

def character(expr="sleepy"):
    e = EXPR[expr]
    w, h = CW * S, CH * S
    L = layer((w, h))
    # back hair
    hs = STYLE["hair"]
    if hs == "long":
        shape(L, sc([(600, 420), (790, 460), (905, 600), (940, 820), (925, 1050), (960, 1300), (1010, 1520), (880, 1560), (600, 1500),
                     (320, 1560), (190, 1520), (240, 1300), (275, 1050), (260, 820), (295, 600), (410, 460)]), HAIR)
    elif hs == "bob":
        shape(L, sc([(600, 420), (790, 460), (900, 600), (930, 820), (920, 1060), (890, 1180), (600, 1150), (310, 1180), (280, 1060), (270, 820), (300, 600), (410, 460)]), HAIR)
    elif STYLE["top"] == "hoodie":
        shape(L, sc([(330, 1500), (360, 1250), (600, 1180), (840, 1250), (870, 1500)]), PJ_SH)
    # body / pajama
    body = [(150, 2134), (165, 1700), (230, 1500), (380, 1405), (520, 1370), (600, 1385), (680, 1370), (820, 1405), (970, 1500), (1035, 1700), (1050, 2134)]
    bm = shape(L, sc(body), PJ)
    pjl = layer((w, h))
    # shading folds
    shape(pjl, sc([(150, 2134), (170, 1700), (240, 1520), (330, 1460), (300, 1700), (330, 2134)]), PJ_SH, blur=25 * S, opacity=0.8)
    shape(pjl, sc([(1050, 2134), (1030, 1700), (960, 1520), (880, 1470), (900, 1700), (880, 2134)]), PJ_SH, blur=25 * S, opacity=0.8)
    for fx in (420, 760):
        stroke(pjl, sc([(fx, 1520), (fx + 20, 1700), (fx + 10, 1900)]), PJ_SH, 14 * S, blur=8 * S, opacity=0.6)
    # moon pattern
    rng = np.random.default_rng(7)
    for i in range(46 if STYLE["moons"] else 0):
        x, y = rng.uniform(170, 1030), rng.uniform(1440, 2120)
        r = rng.uniform(11, 15)
        mm = layer((w, h))
        ellipse(mm, B((x - r, y - r, x + r, y + r)), hexc("#BFD3FF"))
        ellipse(mm, B((x - r + 6, y - r - 4, x + r + 6, y + r - 4)), (0, 0, 0, 255))
        a = np.asarray(mm).copy()
        dark = (a[..., 0] < 10) & (a[..., 3] > 0)
        a[dark, 3] = 0
        pjl.alpha_composite(Image.fromarray(a, "RGBA"), (0, 0))
    pjl.putalpha(ImageChops.multiply(pjl.getchannel("A"), bm))
    L.alpha_composite(pjl)
    # neck
    shape(L, sc([(548, 1150), (652, 1150), (660, 1330), (636, 1420), (600, 1440), (564, 1420), (540, 1330)]), SKIN)
    # collar V opening (skin) + lapels with white piping
    if STYLE["top"] == "pajama":
        shape(L, sc([(500, 1385), (600, 1385), (700, 1385), (640, 1560), (600, 1600), (560, 1560)]), SKIN)
        lapL = [(470, 1380), (600, 1610), (560, 1640), (420, 1500), (390, 1410)]
        lapR = [(730, 1380), (600, 1610), (640, 1640), (780, 1500), (810, 1410)]
        for lap in (lapL, lapR):
            shape(L, sc(lap, ), hexc(STYLE["lapel"]), smooth=False)
            stroke(L, sc(lap[:2] + [lap[2]]), hexc(STYLE["piping"]), 7 * S, smooth=False)
    else:
        shape(L, sc([(520, 1385), (600, 1440), (680, 1385), (700, 1400), (600, 1475), (500, 1400)]), PJ_SH)
        if STYLE["top"] == "hoodie":
            shape(L, sc([(430, 1390), (520, 1380), (600, 1470), (680, 1380), (770, 1390), (700, 1470), (600, 1520), (500, 1470)]), PJ_SH, opacity=0.9)
            for x in (560, 640):
                stroke(L, sc([(x, 1500), (x + 4, 1640), (x, 1700)]), hexc(STYLE["piping"]), 6 * S)
    shape(L, sc([(535, 1240), (665, 1240), (650, 1330), (600, 1350), (550, 1330)]), SKIN_SH, blur=18 * S, opacity=0.55)
    # face
    face = [(600, 555), (722, 585), (805, 690), (830, 830), (818, 965), (782, 1085), (705, 1180), (600, 1218), (495, 1180), (418, 1085), (382, 965), (370, 830), (395, 690), (478, 585)]
    if STYLE["male"]:
        face = [(600, 550), (730, 580), (815, 690), (840, 830), (832, 975), (812, 1100), (730, 1195), (600, 1225), (470, 1195), (388, 1100), (368, 975), (360, 830), (385, 690), (470, 580)]
    fm = shape(L, sc(face), SKIN)
    fl = layer((w, h))
    # cheeks, temples shading, nose
    ellipse(fl, B((410, 950, 520, 1040)), hexc("#C77F96"), blur=22 * S, opacity=0.35)
    ellipse(fl, B((680, 950, 790, 1040)), hexc("#C77F96"), blur=22 * S, opacity=0.35)
    shape(fl, sc([(370, 700), (450, 640), (430, 900), (400, 1080), (360, 950)]), SKIN_SH, blur=30 * S, opacity=0.5)
    shape(fl, sc([(830, 700), (750, 640), (770, 900), (800, 1080), (840, 950)]), SKIN_SH, blur=30 * S, opacity=0.5)
    # hair shadow on forehead
    shape(fl, sc([(380, 600), (600, 560), (820, 600), (820, 760), (600, 700), (380, 760)]), hexc("#3A2C48"), blur=28 * S, opacity=0.7)
    ellipse(fl, B((440, 800, 590, 900)), hexc("#5A4266"), blur=20 * S, opacity=0.45)
    ellipse(fl, B((610, 800, 760, 900)), hexc("#5A4266"), blur=20 * S, opacity=0.45)
    shape(fl, sc([(430, 1100), (600, 1215), (770, 1100), (720, 1190), (600, 1240), (480, 1190)]), hexc("#F3E2EA"), blur=16 * S, opacity=0.35)
    # nose
    stroke(fl, sc([(612, 860), (622, 930), (630, 985)]), SKIN_SH, 6 * S, blur=4 * S, opacity=0.5)
    stroke(fl, sc([(575, 1000), (600, 1012), (628, 1000)]), hexc("#6B4E62"), 5 * S, opacity=0.8)
    ellipse(fl, B((582, 990, 618, 1010)), hexc("#F2E6F0"), blur=6 * S, opacity=0.5)
    fl.putalpha(ImageChops.multiply(fl.getchannel("A"), fm))
    L.alpha_composite(fl)
    # ears hint
    # features
    eye(L, 515, 885, e)
    eye(L, 685, 885, e, flip=True)
    brow(L, 515, 885, e)
    brow(L, 685, 885, e, flip=True)
    mouth(L, e)
    if STYLE["beard"]:
        bl = layer((w, h))
        shape(bl, sc([(390, 1000), (430, 1120), (520, 1200), (600, 1228), (680, 1200), (770, 1120), (810, 1000), (760, 1080), (680, 1140), (600, 1150), (520, 1140), (440, 1080)]), hexc("#3A2A2A"), blur=8 * S, opacity=0.55)
        shape(bl, sc([(530, 1035), (600, 1045), (670, 1035), (660, 1058), (600, 1062), (540, 1058)]), hexc("#3A2A2A"), blur=5 * S, opacity=0.6)
        rngb = np.random.default_rng(3)
        for i in range(260):
            x, y = rngb.uniform(420, 780), rngb.uniform(1040, 1215)
            ellipse(bl, B((x - 2.5, y - 2.5, x + 2.5, y + 2.5)), hexc("#1A1214"), opacity=0.7)
        bl.putalpha(ImageChops.multiply(bl.getchannel("A"), fm))
        L.alpha_composite(bl)
    if STYLE["glasses"]:
        for cx in (515, 685):
            rect(L, B((cx - 88, 830, cx + 88, 950)), hexc("#9FC4FF"), radius=34 * S, opacity=0.10)
            m_ = mask(L.size)
            ImageDraw.Draw(m_).rounded_rectangle(B((cx - 88, 830, cx + 88, 950)), radius=34 * S, outline=255, width=9 * S)
            paste_color(L, m_, hexc("#1A1418"))
            stroke(L, sc([(cx - 60, 845), (cx - 20, 845)]), hexc("#FFFFFF"), 4 * S, opacity=0.5)
        stroke(L, sc([(603, 880), (597, 880)]), hexc("#1A1418"), 9 * S)
        stroke(L, sc([(427, 860), (372, 850)]), hexc("#1A1418"), 8 * S)
        stroke(L, sc([(773, 860), (828, 850)]), hexc("#1A1418"), 8 * S)
    if hs in ("long", "bob"):
        # front hair: curtain bangs + side locks over shoulders
        shape(L, sc([(600, 470), (520, 540), (430, 640), (385, 780), (378, 900), (360, 1000), (330, 860), (340, 640), (430, 500)]), HAIR)
        shape(L, sc([(600, 470), (690, 545), (775, 650), (815, 780), (822, 900), (845, 1000), (870, 860), (860, 640), (770, 500)]), HAIR)
        fringe = [(385, 740), (372, 630), (430, 530), (520, 478), (600, 465), (690, 480), (775, 530), (828, 630), (818, 745),
                  (792, 700), (778, 752), (742, 690), (708, 748), (680, 700), (640, 735), (612, 680), (585, 742), (548, 690),
                  (515, 740), (478, 700), (448, 752), (420, 698)]
        shape(L, sc(fringe), HAIR)
        for x0 in (440, 500, 560, 620, 680, 740):
            stroke(L, sc([(x0 + 30, 520), (x0 + 14, 620), (x0 + 4, 690)]), hexc("#0C0814"), 3 * S, opacity=0.5)
            stroke(L, sc([(x0 + 48, 540), (x0 + 32, 640)]), HAIR_HI, 4 * S, blur=2 * S, opacity=0.45)
        shape(L, sc([(330, 900), (300, 1150), (330, 1400), (300, 1640), (420, 1560), (430, 1350), (380, 1150), (375, 980)]), HAIR)
        shape(L, sc([(870, 900), (900, 1150), (870, 1400), (900, 1640), (780, 1560), (770, 1350), (820, 1150), (825, 980)]), HAIR)
        # hair highlights (rim from window, right side) + strands
        for pts, op in [([(820, 620), (860, 760), (880, 940), (900, 1150), (885, 1400)], 0.8), ([(780, 540), (830, 640), (850, 760)], 0.6),
                        ([(450, 560), (400, 680), (365, 820)], 0.35), ([(560, 500), (520, 560)], 0.3)]:
            stroke(L, sc(pts), HAIR_HI, 7 * S, blur=3 * S, opacity=op)

        # stray strands over face
        stroke(L, sc([(800, 700), (812, 820), (830, 930)]), HAIR, 5 * S, opacity=0.9)
        stroke(L, sc([(400, 700), (388, 820), (372, 930)]), HAIR, 5 * S, opacity=0.9)

    elif hs == "short":
        shape(L, sc([(360, 820), (352, 640), (410, 500), (520, 430), (640, 425), (760, 470), (840, 580), (848, 820), (820, 700), (790, 640), (700, 600), (560, 610), (470, 640), (400, 720)]), HAIR)
        for x0 in (450, 540, 630, 720):
            stroke(L, sc([(x0, 470), (x0 + 30, 560), (x0 + 50, 620)]), HAIR_HI, 5 * S, blur=2 * S, opacity=0.5)
        shape(L, sc([(360, 760), (385, 740), (392, 900), (372, 900)]), HAIR)
        shape(L, sc([(840, 760), (815, 740), (808, 900), (828, 900)]), HAIR)
    elif hs == "curly":
        rngc = np.random.default_rng(11)
        pts = [(360, 760), (350, 600), (420, 450), (540, 380), (660, 380), (780, 440), (850, 600), (840, 760), (790, 650), (600, 600), (410, 650)]
        shape(L, sc(pts), HAIR)
        for i in range(70):
            ang = rngc.uniform(np.pi * 0.95, np.pi * 2.05)
            r = rngc.uniform(200, 250)
            x, y = 600 + np.cos(ang) * r * 1.12, 640 + np.sin(ang) * r * 1.05
            rr = rngc.uniform(32, 52)
            ellipse(L, B((x - rr, y - rr, x + rr, y + rr)), HAIR)
            stroke(L, sc([(x - rr * 0.5, y - rr * 0.2), (x, y - rr * 0.6), (x + rr * 0.4, y - rr * 0.3)]), HAIR_HI, 4 * S, opacity=0.5)
        for i in range(18):
            x = rngc.uniform(420, 780); y = rngc.uniform(600, 660)
            ellipse(L, B((x - 30, y - 30, x + 30, y + 30)), HAIR)
    elif hs == "buzz":
        shape(L, sc([(372, 780), (372, 640), (420, 520), (520, 470), (680, 470), (780, 520), (828, 640), (828, 780), (800, 680), (700, 620), (500, 620), (400, 680)]), HAIR, opacity=0.92)
        rngz = np.random.default_rng(5)
        for i in range(300):
            x, y = rngz.uniform(400, 800), rngz.uniform(490, 640)
            ellipse(L, B((x - 2, y - 2, x + 2, y + 2)), HAIR_HI, opacity=0.4)
    if STYLE["phone"]:
        # hands + phone
        phone = [(450, 1620), (750, 1620), (790, 2010), (410, 2010)]
        shape(L, sc([(380, 2134), (360, 1900), (400, 1780), (470, 1760), (470, 2134)]), SKIN)  # left hand
        shape(L, sc([(820, 2134), (840, 1900), (800, 1780), (730, 1760), (730, 2134)]), SKIN)
        rect(L, B((0, 0, 0, 0)), hexc("#000000"))
        shape(L, sc(phone), hexc("#151A2E"), smooth=False)
        shape(L, sc([(470, 1640), (730, 1640), (765, 1990), (435, 1990)]), hexc("#1E2540"), smooth=False)
        rect(L, B((480, 1660, 560, 1760)), hexc("#0B0E1A"), radius=18 * S)
        for (cx, cy) in [(505, 1690), (535, 1730)]:
            ellipse(L, B((cx - 14, cy - 14, cx + 14, cy + 14)), hexc("#2B3352"))
        # glowing top edge of phone (screen faces her)
        stroke(L, sc([(452, 1618), (748, 1618)]), hexc("#DFF4FF"), 6 * S, smooth=False)
        # fingers on phone sides
        for y in (1800, 1860, 1920):
            ellipse(L, B((395, y - 22, 470, y + 22)), SKIN)
            ellipse(L, B((730, y - 22, 805, y + 22)), SKIN)
            stroke(L, sc([(420, y + 18), (465, y + 20)]), SKIN_SH, 4 * S, opacity=0.6)
            stroke(L, sc([(735, y + 20), (780, y + 18)]), SKIN_SH, 4 * S, opacity=0.6)
        ellipse(L, B((440, 1700, 495, 1790)), SKIN)  # thumbs
        ellipse(L, B((705, 1700, 760, 1790)), SKIN)
        for (x0, x1) in ((380, 470), (730, 820)):
            shape(L, sc([(x0, 2134), (x0 - 10, 1960), ((x0 + x1) / 2, 1950), (x1, 1980), (x1, 2134)]), SKIN_SH, blur=14 * S, opacity=0.6)
        ellipse(L, B((448, 1705, 470, 1722)), hexc("#E6D6DE"), opacity=0.7)
        ellipse(L, B((730, 1705, 752, 1722)), hexc("#E6D6DE"), opacity=0.7)

    if not STYLE.get("blanket", True):
        pass
    # blanket at the bottom
    if STYLE.get('blanket', True):
        shape(L, sc([(0, 2010), (300, 1980), (600, 2030), (900, 1970), (1200, 2000), (1200, 2134), (0, 2134)]), hexc("#27305E"))
        shape(L, sc([(0, 2050), (400, 2040), (800, 2070), (1200, 2040), (1200, 2134), (0, 2134)]), hexc("#1A2148"), blur=10 * S, opacity=0.8)
    cmask = L.getchannel("A")
    # ---- lighting ----
    # darken towards the top (no top light)
    top = vgrad((w, h), (40, 50, 90), (255, 255, 255))
    top.putalpha(255)
    Lr = add_light(L, Image.fromarray(np.dstack([np.asarray(top)[..., :3], np.full((h, w), 160, np.uint8)]), "RGBA"), "multiply")
    # cool blue ambient tint
    Lr = add_light(Lr, Image.fromarray(np.dstack([np.full((h, w, 3), (60, 90, 170), np.uint8), np.full((h, w), 90, np.uint8)]), "RGBA"), "multiply")
    # phone glow from below
    g = radial((w, h), (600 * S, 1640 * S), (720 * S, 900 * S), GLOW, power=1.7, strength=0.7 if STYLE["glow"] else 0.25)
    Lr = add_light(Lr, g, "screen")
    g2 = radial((w, h), (600 * S, 1560 * S), (240 * S, 180 * S), (225, 245, 255), power=1.8, strength=0.35)
    if STYLE["glow"]:
        Lr = add_light(Lr, g2, "screen")
    # window rim light on the right edge of the character
    edge = cmask.filter(ImageFilter.GaussianBlur(10 * S))
    shifted = ImageChops.offset(cmask, -14 * S, 4 * S)
    rim = ImageChops.subtract(cmask, shifted).filter(ImageFilter.GaussianBlur(3 * S))
    rimL = Image.new("RGBA", (w, h), (110, 150, 240, 255))
    rimL.putalpha(rim.point(lambda v: int(v * 0.7)))
    Lr.alpha_composite(rimL)
    Lr.putalpha(cmask)
    Lr = texture(Lr, 0.05, 11)
    Lr.putalpha(cmask)
    return Lr

def closeup(expr="sleepy", bg=None):
    if bg is None:
        bg = background()
    bgb = bg.filter(ImageFilter.GaussianBlur(14 * S))
    # glow spilling on the background
    bgb = add_light(bgb, radial(bgb.size, (600 * S, 1500 * S), (900 * S, 1100 * S), (90, 150, 230), 2.0, 0.5), "screen")
    ch = character(expr)
    # soft shadow of character on pillow/headboard
    sh = Image.new("RGBA", bgb.size, (2, 4, 12, 255))
    sh.putalpha(ImageChops.offset(ch.getchannel("A"), -30 * S, -40 * S).filter(ImageFilter.GaussianBlur(30 * S)).point(lambda v: int(v * 0.55)))
    out = bgb.copy()
    out.alpha_composite(sh)
    out.alpha_composite(ch)
    return downsample(out, S)

CHARS = {
 "irene": dict(hair_c="#2A1A14", hair_hi="#6A4434", skin="#D8B4A4", skin_sh="#8A6474", pj="#6A4E8A", pj_sh="#3E2C5A", pj_hi="#9A7EC0", hair="long", glasses=True, top="crew", moons=False, piping="#E8E0F0"),
 "sara":  dict(hair_c="#B88C4C", hair_hi="#F2D290", skin="#E0BCA8", skin_sh="#9A7480", pj="#2C6E70", pj_sh="#174446", pj_hi="#5AA0A0", hair="bob", top="crew", moons=False, piping="#E8F0F0"),
 "dani":  dict(hair_c="#3A2618", hair_hi="#7A5236", skin="#CFA48E", skin_sh="#7E5A60", pj="#2E4A3A", pj_sh="#1A2E24", pj_hi="#5A8A6E", hair="short", beard=True, male=True, lashes=False, top="hoodie", moons=False, piping="#D8DCE0"),
 "hugo":  dict(hair_c="#141012", hair_hi="#4A3A40", skin="#8E5E46", skin_sh="#5A3A34", pj="#3A5A8A", pj_sh="#22385E", pj_hi="#6A8CC0", hair="curly", male=True, lashes=False, top="crew", moons=False, piping="#D8DCE0"),
 "nerea": dict(hair_c="#4A1E16", hair_hi="#8A4430", skin="#DDB6A2", skin_sh="#8E6670", pj="#7A3A4E", pj_sh="#4A2030", pj_hi="#B06A80", hair="long", top="crew", moons=False, piping="#F0E0E8"),
 "pablo": dict(hair_c="#2C1E16", hair_hi="#6A4A34", skin="#C89A80", skin_sh="#7A5658", pj="#3A4E6E", pj_sh="#22304A", pj_hi="#6A82A8", hair="buzz", beard=True, male=True, lashes=False, top="crew", moons=False, piping="#D8DCE0"),
 "javi":  dict(hair_c="#7A5A3A", hair_hi="#B89060", skin="#E2BEA6", skin_sh="#94707A", pj="#5A6A3A", pj_sh="#384422", pj_hi="#8A9A60", hair="short", glasses=True, male=True, lashes=False, top="hoodie", moons=False, piping="#E0E0E0"),
 "marta": dict(hair_c="#2A1A14", hair_hi="#6A4434", skin="#E0BCA6", skin_sh="#94707A", pj="#3A5A7A", pj_sh="#22384E", pj_hi="#6A8AAA", hair="bob", top="crew", moons=False, piping="#E0E8F0"),
 "iker":  dict(hair_c="#3A2A1C", hair_hi="#7A5A3C", skin="#D2A48A", skin_sh="#84606A", pj="#4A4A52", pj_sh="#2A2A32", pj_hi="#7A7A86", hair="short", beard=True, male=True, lashes=False, top="hoodie", moons=False, piping="#D0D0D8"),
 "lola":  dict(hair_c="#B8B4B0", hair_hi="#E8E4E0", skin="#DDB8A4", skin_sh="#94707A", pj="#6A4A6A", pj_sh="#432C43", pj_hi="#9A7A9A", hair="curly", glasses=True, top="crew", moons=False, piping="#E8D8E8"),
 "andres": dict(hair_c="#5A5550", hair_hi="#8A8580", skin="#C49880", skin_sh="#7A5658", pj="#2E4A3A", pj_sh="#1A2E22", pj_hi="#5A7A66", hair="buzz", beard=True, male=True, lashes=False, top="crew", moons=False, piping="#D0D8D0"),
 "alex":  dict(hair_c="#2A2420", hair_hi="#6A5E54", skin="#D2AA94", skin_sh="#86606A", pj="#5A5E6A", pj_sh="#363944", pj_hi="#8A90A0", hair="buzz", male=True, lashes=False, top="hoodie", moons=False, piping="#E0E0E0"),
}
if __name__ == "__main__":
    import sys, os
    who = sys.argv[1]
    phone = sys.argv[2] == "phone"
    set_style(**CHARS[who], phone=phone, glow=phone, blanket=False)
    for ex in sys.argv[3:]:
        character(ex).save(f"__PROJ__/assets/{who}_{ex}{'_p' if phone else ''}_char.png")

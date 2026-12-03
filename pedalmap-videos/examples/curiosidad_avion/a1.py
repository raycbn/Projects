import math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from ex import *
from engine import ease, ease_out, seg, lerp, cam
from prim import font, text_center, shape, stroke, ellipse, rect, hexc, radial

NAME = "a1"
TITLE = "yestopaso_agujerito_ventanilla_avion"
VT = json.load(open("__PROJ__/vo/vt.json"))["a1"]
DUR = json.load(open("__PROJ__/vo/durs.json"))
from lines import T
L = VT
DURATION = 58.5
GREEN = (46, 160, 90, 255)
SKY1 = hexc("#7FB6F0"); SKY2 = hexc("#D8ECFF")

def sky(w, h, t=0.0):
    im = Image.new("RGBA", (w, h))
    a = np.zeros((h, w, 4), np.float32)
    tt = np.linspace(0, 1, h)[:, None]
    for i in range(3):
        a[..., i] = SKY1[i] * (1 - tt) + SKY2[i] * tt
    a[..., 3] = 255
    im = Image.fromarray(a.astype(np.uint8), "RGBA")
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(3)
    for k in range(9):
        cx = (rng.uniform(0, w) - t * 40 * (1 + k % 3)) % (w + 400) - 200
        cy = rng.uniform(h * 0.45, h * 0.95)
        for j in range(5):
            r = rng.uniform(40, 90)
            d.ellipse((cx + j * 50 - r, cy - r * 0.6, cx + j * 50 + r, cy + r * 0.6), fill=(255, 255, 255, 230))
    return im

def window_view(t, zoom=1.0, fog=0.0, frost=0.0):
    """Full-frame airplane window seen from the seat."""
    c = Image.new("RGBA", (W, H), hexc("#E6E2DA"))
    d = ImageDraw.Draw(c)
    # cabin wall panel
    d.rounded_rectangle((60, 120, 1020, 1800), radius=160, fill=hexc("#F2EFE9"), outline=hexc("#C9C2B6"), width=8)
    wx0, wy0, wx1, wy1 = 200, 330, 880, 1500
    sk = sky(wx1 - wx0, wy1 - wy0, t)
    # wing
    sd = ImageDraw.Draw(sk)
    sd.polygon([(0, 760), (680, 560), (680, 640), (0, 900)], fill=hexc("#B8C0CC"))
    sd.polygon([(0, 900), (680, 640), (680, 660), (0, 930)], fill=hexc("#8A94A4"))
    m = Image.new("L", sk.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, sk.width - 1, sk.height - 1), radius=230, fill=255)
    sk.putalpha(m)
    c.alpha_composite(sk, (wx0, wy0))
    # inner pane frame
    d.rounded_rectangle((wx0 - 26, wy0 - 26, wx1 + 26, wy1 + 26), radius=250, outline=hexc("#D9D3C8"), width=34)
    d.rounded_rectangle((wx0 - 4, wy0 - 4, wx1 + 4, wy1 + 4), radius=232, outline=hexc("#A9A296"), width=6)
    # fog
    if fog > 0:
        fl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        fd = ImageDraw.Draw(fl)
        rng = np.random.default_rng(9)
        for k in range(160):
            x, y = rng.uniform(wx0 + 30, wx1 - 30), rng.uniform(wy0 + 30, wy1 - 30)
            r = rng.uniform(6, 22)
            fd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, int(150 * fog)))
        c.alpha_composite(fl.filter(ImageFilter.GaussianBlur(2)))
    # breather hole near the bottom of the (middle) pane
    hx, hy = 540, wy1 - 130
    d.ellipse((hx - 9, hy - 9, hx + 9, hy + 9), fill=hexc("#5A6070"))
    d.ellipse((hx - 5, hy - 5, hx + 5, hy + 5), fill=hexc("#22262E"))
    if frost > 0:
        for k in range(14):
            a = k / 14 * 2 * math.pi
            rr = 40 + 25 * (k % 3)
            x, y = hx + math.cos(a) * rr * frost, hy + math.sin(a) * rr * frost * 0.8
            sz = 10 + 6 * (k % 2)
            for j in range(3):
                b = a + j * math.pi / 3
                d.line((x - math.cos(b) * sz, y - math.sin(b) * sz, x + math.cos(b) * sz, y + math.sin(b) * sz), fill=(255, 255, 255, int(255 * frost)), width=3)
    # shade
    d.rounded_rectangle((wx0 + 20, wy0 - 120, wx1 - 20, wy0 - 60), radius=20, fill=hexc("#D6D0C4"))
    return c, (hx, hy)

def s0(t, tg, fi):
    c, (hx, hy) = window_view(t)
    z = lerp(1.0, 1.6, ease(seg(t, 2.0, 5.8)))
    fr = cam(c.convert("RGB"), lerp(540, hx, ease(seg(t, 2.0, 5.8))), lerp(960, hy - 100, ease(seg(t, 2.0, 5.8))), z).convert("RGBA")
    s = z
    cx = lerp(540, hx, ease(seg(t, 2.0, 5.8))); cy = lerp(960, hy - 100, ease(seg(t, 2.0, 5.8)))
    px, py = (hx - cx) * s + 540, (hy - cy) * s + 960
    ring(fr, px, py, 50, seg(t, 2.2, 2.7), RED, 12)
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle((90, 130, 990, 330), radius=40, fill=(244, 235, 221, 235))
    txt(fr, "¿UN AGUJERO EN", 150, 72, NAVY, seg(t, 0.05, 0.4))
    txt(fr, "LA VENTANILLA?", 240, 80, RED, seg(t, 0.3, 0.6))
    if t > 4.6:
        label(fr, "¿ESTÁ ROTO?", 540, py - 200, seg(t, 4.6, 5.0), bg=RED, size=60)
    return finish(punch(fr, t, [(2.2, 0.5)]), fi, fade=max(0, 1 - t / 0.15))

def s1(t, tg, fi):
    c = BG.copy()
    txt(c, "NO ESTÁ ROTO", 700, 120, GREEN, seg(t, 0.0, 0.3))
    p = seg(t, 1.0, 1.25)
    if p > 0:
        d = ImageDraw.Draw(c)
        sc = lerp(1.8, 1.0, ease(p))
        w_, h_ = 760 * sc, 170 * sc
        im = Image.new("RGBA", (int(w_ + 40), int(h_ + 40)), (0, 0, 0, 0))
        dd = ImageDraw.Draw(im)
        dd.rounded_rectangle((10, 10, w_ + 10, h_ + 10), radius=30, outline=RED, width=int(14 * sc))
        text_center(dd, (w_ + 20) / 2, h_ * 0.22, "A PROPÓSITO", font(int(88 * sc), "Black"), RED)
        place(c, im, 540, 1000, 1.0, -8)
    return finish(punch(c, t, [(0.0, 0.4), (1.25, 0.8)]), fi)

PANES = [("EXTERIOR", hexc("#5E8FD8")), ("MEDIO", hexc("#E0283A")), ("INTERIOR", hexc("#8AA2C4"))]
def pane(c, cx, cy, sc, col, alpha=1.0, hole=False, hl=False):
    w_, h_ = 360 * sc, 560 * sc
    im = Image.new("RGBA", (int(w_ + 60), int(h_ + 60)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((30, 30, 30 + w_, 30 + h_), radius=150 * sc, fill=(210, 230, 250, int(150 * alpha)), outline=col[:3] + (int(255 * alpha),), width=int((14 if hl else 9)))
    d.line((30 + w_ * 0.2, 30 + h_ * 0.15, 30 + w_ * 0.35, 30 + h_ * 0.1), fill=(255, 255, 255, int(200 * alpha)), width=8)
    if hole:
        hx, hy = 30 + w_ / 2, 30 + h_ - 80 * sc
        d.ellipse((hx - 12, hy - 12, hx + 12, hy + 12), fill=(20, 24, 34, int(255 * alpha)))
    # skew to fake perspective
    im = im.transform(im.size, Image.AFFINE, (1, 0.18, -0.18 * im.height / 2, 0, 1, 0), Image.BICUBIC)
    c.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
    return (cx - 0.0, cy + h_ / 2 - 80 * sc)

def s2(t, tg, fi):
    c = BG.copy()
    txt(c, "3 CAPAS", 230, 130, NAVY, seg(t, 0.0, 0.35))
    sep = ease(seg(t, 0.6, 2.2))
    xs = [540 + 260 * sep, 540, 540 - 260 * sep]
    ys = [960 - 120 * sep, 960, 960 + 120 * sep]
    times = [2.3, 3.4, 4.6]
    for i in range(3):
        name, col = PANES[i]
        pane(c, xs[i], ys[i], 0.95, col, 1.0, hole=(i == 1))
    for i in range(3):
        name, col = PANES[i]
        if t > times[i]:
            label(c, name, xs[i], ys[i] + 330 + (i - 1) * 0, seg(t, times[i], times[i] + 0.35), bg=col, size=44)
    return finish(c, fi)

def s3(t, tg, fi):
    c = BG.copy()
    xs = [800, 540, 280]; ys = [840, 960, 1080]
    for i in range(3):
        name, col = PANES[i]
        hp = pane(c, xs[i], ys[i], 0.95, col, 0.25 if i != 1 else 1.0, hole=(i == 1), hl=(i == 1))
        if i == 1:
            hx, hy = hp
    ring(c, hx + 30, hy + 30, 60, seg(t, 0.3, 0.8), RED, 12)
    txt(c, "SOLO LA DEL MEDIO", 240, 90, RED, seg(t, 0.2, 0.5))
    return finish(punch(c, t, [(0.3, 0.5)]), fi)

def s4(t, tg, fi):
    c = sky(W, H, t * 2).convert("RGBA")
    d = ImageDraw.Draw(c)
    # altitude ruler
    d.line((120, 300, 120, 1500), fill=NAVY, width=6)
    for k in range(6):
        y = 300 + k * 240
        d.line((100, y, 140, y), fill=NAVY, width=6)
    text_center(d, 210, 270, "10.000 m", font(44, "ExtraBold"), NAVY)
    place(c, spr("plane.png"), 600 + 30 * math.sin(t), 420, 1.2, 6)
    # outside vs inside
    rng = np.random.default_rng(1)
    d.rounded_rectangle((180, 760, 520, 1380), radius=30, fill=(255, 255, 255, 120), outline=NAVY, width=6)
    d.rounded_rectangle((580, 760, 920, 1380), radius=30, fill=(255, 255, 255, 200), outline=NAVY, width=6)
    for k in range(10):
        x, y = rng.uniform(210, 490), rng.uniform(800, 1350)
        y += 10 * math.sin(t * 2 + k)
        d.ellipse((x - 10, y - 10, x + 10, y + 10), fill=(60, 140, 255, 200))
    for k in range(70):
        x, y = rng.uniform(610, 890), rng.uniform(790, 1350)
        x += 4 * math.sin(t * 5 + k)
        d.ellipse((x - 10, y - 10, x + 10, y + 10), fill=(60, 140, 255, 230))
    label(c, "FUERA: casi nada", 350, 690, seg(t, 1.0, 1.4), bg=NAVY, size=34)
    label(c, "DENTRO: presurizada", 750, 620, seg(t, 3.2, 3.6), bg=RED, size=34)
    a = seg(t, 6.1, 6.5)
    if a > 0:
        for k in range(3):
            y = 880 + k * 180
            x0 = 600 - 60 * ((t * 1.5) % 1)
            d.line((x0, y, x0 - 230, y), fill=RED[:3] + (int(255 * a),), width=28)
            d.polygon([(x0 - 290, y), (x0 - 220, y - 45), (x0 - 220, y + 45)], fill=RED[:3] + (int(255 * a),))
        txt(c, "¡EMPUJA HACIA FUERA!", 1400, 66, RED, seg(t, 6.3, 6.7))
    return finish(punch(c, t, [(6.2, 0.5)]), fi)

def s5(t, tg, fi):
    c = BG.copy()
    d = ImageDraw.Draw(c)
    # side cross-section: cabin (left) | interior | middle(hole) | exterior | outside (right)
    d.rectangle((0, 420, 330, 1440), fill=(255, 236, 214, 255))
    text_center(d, 165, 440, "CABINA", font(44, "ExtraBold"), NAVY)
    d.rectangle((800, 420, W, 1440), fill=(200, 225, 250, 255))
    text_center(d, 940, 440, "FUERA", font(44, "ExtraBold"), NAVY)
    for i, (x, col) in enumerate(((380, PANES[2][1]), (560, PANES[1][1]), (740, PANES[0][1]))):
        d.rounded_rectangle((x - 18, 520, x + 18, 1380), radius=14, fill=col)
    d.rectangle((542, 1180, 578, 1220), fill=(244, 235, 221, 255))  # hole gap in middle pane
    ring(c, 560, 1200, 50, seg(t, 0.3, 0.8), RED, 10)
    # particles flowing cabin -> through hole -> between middle & outer panes
    for k in range(16):
        u = (t * 0.35 + k / 16) % 1
        if u < 0.4:
            x = lerp(120, 470, u / 0.4); y = 1200 + 60 * math.sin(k)
        elif u < 0.55:
            x = lerp(470, 650, (u - 0.4) / 0.15); y = 1200
        else:
            x = 650; y = lerp(1200, 600, (u - 0.55) / 0.45)
            x += 30 * math.sin(k * 1.7)
        d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(60, 140, 255, 230))
    a = seg(t, 3.8, 4.3)
    if a > 0:
        for k in range(3):
            y = 700 + k * 220
            d.line((760, y, 960, y), fill=RED[:3] + (int(255 * a),), width=30)
            d.polygon([(1010, y), (940, y - 45), (940, y + 45)], fill=RED[:3] + (int(255 * a),))
        label(c, "LA EXTERIOR AGUANTA", 540, 360, seg(t, 4.3, 4.7), bg=GREEN, size=50)
    txt(c, "IGUALA LA PRESIÓN", 240, 84, NAVY, seg(t, 0.1, 0.4))
    return finish(c, fi)

def s6(t, tg, fi):
    fog = 1 - ease(seg(t, 0.8, 3.0)) if t < 3.2 else 0.0
    frost = ease(seg(t, 4.0, 5.5))
    c, (hx, hy) = window_view(t, fog=max(0, 0.9 - 0.9 * ease(seg(t, 0.6, 3.0))), frost=frost)
    z = lerp(1.0, 2.0, ease(seg(t, 3.6, 5.5)))
    fr = cam(c.convert("RGB"), lerp(540, hx, ease(seg(t, 3.6, 5.5))), lerp(960, hy, ease(seg(t, 3.6, 5.5))), z).convert("RGBA")
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle((90, 130, 990, 330), radius=40, fill=(244, 235, 221, 235))
    if t < 3.8:
        txt(fr, "SIN EMPAÑAR", 190, 100, NAVY, seg(t, 0.3, 0.6))
    else:
        txt(fr, "CRISTALITOS DE HIELO", 190, 74, INK, seg(t, 3.9, 4.2))
    return finish(fr, fi)

def s7(t, tg, fi):
    c, (hx, hy) = window_view(t + 5)
    fr = cam(c.convert("RGB"), 540, 960, lerp(1.25, 1.0, ease(seg(t, 0, 5)))).convert("RGBA")
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle((90, 130, 990, 330), radius=40, fill=(244, 235, 221, 235))
    txt(fr, "TRABAJA PARA TI", 185, 80, RED, seg(t, 3.4, 3.8))
    return finish(fr, fi)

def s8(t, tg, fi):
    c = BG.copy()
    d = ImageDraw.Draw(c)
    txt(c, "¿LO", 500, 170, NAVY, seg(t, 0.1, 0.45))
    txt(c, "SABÍAS?", 680, 170, RED, seg(t, 0.3, 0.65))
    a2 = ease_out(seg(t, 0.8, 1.2)); a3 = ease_out(seg(t, 1.2, 1.6))
    cy = 1000 + 30 * (1 - a2)
    d.rounded_rectangle((200, cy, 880, cy + 130), radius=40, fill=(255, 255, 255, int(255 * a2)), outline=NAVY[:3] + (int(255 * a2),), width=6)
    d.polygon([(290, cy + 128), (330, cy + 128), (270, cy + 180)], fill=(255, 255, 255, int(255 * a2)))
    text_center(d, 540, cy + 32, "Te leo en comentarios", font(54, "ExtraBold"), NAVY[:3] + (int(255 * a2),))
    by = 1230 + 30 * (1 - a3)
    pulse = 1 + 0.04 * math.sin(t * 6) * (t > 1.6)
    bw, bh = 520 * pulse, 120 * pulse
    d.rounded_rectangle((540 - bw / 2, by, 540 + bw / 2, by + bh), radius=60, fill=RED[:3] + (int(255 * a3),))
    text_center(d, 540, by + bh / 2 - 34, "SÍGUEME", font(64, "ExtraBold"), (255, 255, 255, int(255 * a3)))
    txt(c, "@yestopaso", 1440, 64, NAVY, seg(t, 1.6, 2.0), weight="Bold")
    place(c, spr("plane.png"), lerp(-200, 1300, (t / 7) % 1), 1720, 0.6, 6)
    return finish(c, fi, fade=max(0, 1 - t / 0.2))

B_ = [0.0, L[1] - 0.1, L[2] - 0.1, L[4] - 0.1, L[5] - 0.1, L[7] - 0.1, L[8] - 0.1, L[10] - 0.1, L[11] - 0.2, DURATION]
B_ = [round(b, 2) for b in B_]
SHOTS = [(a, round(b - a, 3), f) for a, b, f in zip(B_, B_[1:], [s0, s1, s2, s3, s4, s5, s6, s7, s8])]
VO = [(t, f"__PROJ__/vo/a1_{i}.wav") for i, t in enumerate(L)]
SUBS = [(L[i], L[i] + DUR[f"a1_{i}"] + 0.12, T["a1"][i]) for i in range(len(L) - 1)]
SFX = [(0.05, "whoosh", {"d": 0.4, "vol": 0.6}), (2.2, "pop"), (4.6, "boom", {"vol": 0.3}),
       (B_[1], "ding", {"vol": 0.6}), (B_[1] + 1.25, "boom", {"vol": 0.45}),
       (B_[2], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[2] + 2.3, "pop"), (B_[2] + 3.4, "pop"), (B_[2] + 4.6, "pop"),
       (B_[3], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[3] + 0.3, "ding", {"vol": 0.6}),
       (B_[4], "whoosh", {"d": 0.5, "vol": 0.6}), (B_[4] + 1.0, "pop", {"vol": 0.5}), (B_[4] + 3.2, "pop", {"vol": 0.5}), (B_[4] + 6.2, "boom", {"vol": 0.4}),
       (B_[5], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[5] + 4.3, "ding", {"vol": 0.6}),
       (B_[6], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[6] + 4.0, "ding", {"vol": 0.5}),
       (B_[7], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[7] + 3.4, "pop"), (B_[8], "whoosh", {"d": 0.4, "vol": 0.6}), (B_[8] + 1.2, "pop")]
HEART = None
def INTENSITY(t):
    return 0.6

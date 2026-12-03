import math, json
import numpy as np
from PIL import Image, ImageDraw
from ex import *
from engine import ease, ease_out, seg, lerp, cam
from prim import font, text_center
import vaqart

NAME = "q1"
TITLE = "yestopaso_bolsillito_vaquero"
VT = json.load(open("__PROJ__/vo/vt.json"))["q1"]
DUR = json.load(open("__PROJ__/vo/durs.json"))
from lines import T
L = VT
DURATION = 66.5
JE = Image.open(A + "jeans.png").convert("RGBA")
GREEN = (46, 160, 90, 255)

def xmark(c, cx, cy, r, p, col=RED, w=26):
    if p <= 0:
        return
    d = ImageDraw.Draw(c)
    k = ease_out(min(1, p * 2))
    d.line((cx - r, cy - r, cx - r + 2 * r * k, cy - r + 2 * r * k), fill=col, width=w)
    if p > 0.5:
        k2 = ease_out((p - 0.5) * 2)
        d.line((cx + r, cy - r, cx + r - 2 * r * k2, cy - r + 2 * r * k2), fill=col, width=w)

def jeans_view(cx, cy, z):
    return cam(JE.convert("RGB"), cx, cy, z).convert("RGBA")

def s0(t, tg, fi):
    z = lerp(1.0, 1.55, ease(seg(t, 0.2, 3.0)))
    cx = lerp(540, 730, ease(seg(t, 0.2, 3.0))); cy = lerp(960, 620, ease(seg(t, 0.2, 3.0)))
    c = jeans_view(cx, cy, z)
    s = W / 1080 * z
    px, py = (730 - cx) * s + 540, (560 - cy) * s + 960
    ring(c, px, py, 260, seg(t, 1.0, 1.6), YEL, 16)
    d = ImageDraw.Draw(c)
    d.rounded_rectangle((80, 150, 1000, 470), radius=40, fill=(244, 235, 221, 235))
    txt(c, "ESTE BOLSILLO…", 190, 86, NAVY, seg(t, 0.05, 0.4))
    txt(c, "NO ES PARA MONEDAS", 300, 70, RED, seg(t, 2.6, 2.9))
    if t > 2.9:
        place(c, spr("coin.png"), 540, 620, 0.0001 + 0.6 * ease_out(seg(t, 2.9, 3.2)))
        xmark(c, 540, 620, 80, seg(t, 3.3, 3.7))
    return finish(punch(c, t, [(3.3, 0.6)]), fi, fade=max(0, 1 - t / 0.15))

def s1(t, tg, fi):
    c = BG.copy()
    for i, (nm, x) in enumerate((("coin.png", 230), ("lighter.png", 540), ("keys.png", 850))):
        ti = [0.0, 0.25, 1.25][i]
        if t > ti:
            place(c, spr(nm), x, 900, 1.0 * ease_out(seg(t, ti, ti + 0.25)) + 0.001)
            xmark(c, x, 900, 120, seg(t, ti + 0.3, ti + 0.6))
    txt(c, "NI MONEDAS, NI MECHERO,", 330, 66, NAVY, seg(t, 0.0, 0.3))
    txt(c, "NI LLAVES", 430, 86, RED, seg(t, 1.2, 1.5))
    return finish(punch(c, t, [(0.3, 0.4), (0.55, 0.4), (1.55, 0.5)]), fi)

def s2(t, tg, fi):
    c = BG.copy()
    ang = 18 * math.sin(t * 2.6) * math.exp(-t * 0.25)
    w = vaqart.watch(t * 0.2, t * 2.4, 520)
    w2 = w.rotate(ang, resample=Image.BICUBIC, center=(260, 60), expand=False)
    c.alpha_composite(w2, (540 - 260, 360))
    txt(c, "SU NOMBRE REAL:", 260, 70, NAVY, seg(t, 0.05, 0.35))
    txt(c, "BOLSILLO", 1170, 120, RED, seg(t, 1.4, 1.7))
    txt(c, "DEL RELOJ", 1300, 120, RED, seg(t, 1.6, 1.9))
    return finish(punch(c, t, [(1.4, 0.7)]), fi)

def s3(t, tg, fi):
    c = BG.copy()
    txt(c, "1873", 150, 140, RED, seg(t, 0.05, 0.4))
    place(c, spr("patent.png"), 540, 820, 0.72, -4 + 2 * math.sin(t * 0.6))
    label(c, "Jacob Davis · sastre", 540, 1270, seg(t, 1.6, 2.0), bg=NAVY, size=46)
    label(c, "Levi Strauss · comerciante", 540, 1380, seg(t, 3.6, 4.0), bg=INK, size=46)
    rp = seg(t, 7.0, 7.5)
    for k, (x, y) in enumerate(((480, 480), (680, 480), (600, 560))):
        fx = 540 + (x - 410) * 0.72; fy = 820 + (y - 500) * 0.72
        ring(c, fx, fy, 40, seg(t, 7.0 + k * 0.12, 7.5 + k * 0.12), RED, 10)
    if rp > 0:
        label(c, "REMACHES DE METAL", 540, 330, rp, bg=RED, size=52)
    return finish(c, fi)

def s4(t, tg, fi):
    c = BG.copy()
    names = ["MINEROS", "GRANJEROS", "CARPINTEROS", "FERROVIARIOS"]
    pos = [(300, 650), (780, 650), (300, 1150), (780, 1150)]
    for i in range(4):
        ti = 0.15 + i * 0.75
        if t > ti:
            k = ease_out(seg(t, ti, ti + 0.3))
            place(c, spr(f"work{i}.png"), pos[i][0], pos[i][1], 0.001 + 1.0 * k)
            txt(c, names[i], pos[i][1] + 190, 50, NAVY, seg(t, ti + 0.1, ti + 0.4), weight="ExtraBold", x=pos[i][0])
    txt(c, "¿QUIÉN LOS LLEVABA?", 250, 74, NAVY, seg(t, 0.0, 0.3))
    return finish(c, fi)

def s5(t, tg, fi):
    c = BG.copy()
    d = ImageDraw.Draw(c)
    for k in range(10):
        a = k / 10 * 2 * math.pi + t * 0.4
        r = 420 + 30 * math.sin(t * 3 + k)
        x, y = 540 + math.cos(a) * r, 1000 + math.sin(a) * r * 0.9
        d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=YEL)
    w = vaqart.watch(t * 0.2 + 1.0, t * 2.4 + 2.0, 600)
    c.alpha_composite(w, (540 - 300, 1000 - int(600 * 0.95)))
    txt(c, "SU OBJETO", 260, 90, NAVY, seg(t, 1.4, 1.7))
    txt(c, "MÁS VALIOSO", 370, 100, RED, seg(t, 1.7, 2.0))
    return finish(c, fi)

def s6(t, tg, fi):
    c = BG.copy()
    d = ImageDraw.Draw(c)
    d.rectangle((538, 300, 542, 1450), fill=NAVY)
    place(c, spr("suit.png"), 270, 850, 0.95)
    label(c, "CON TRAJE", 270, 1250, seg(t, 0.2, 0.5), bg=NAVY, size=48)
    ring(c, 270 - 230 * 0.95 + 125 * 0.95, 850 - 310 * 0.95 + 325 * 0.95, 60, seg(t, 0.8, 1.3), GREEN)
    if t > 2.6:
        a = ease_out(seg(t, 2.6, 3.0))
        d.rounded_rectangle((600, 560, 1000, 1140), radius=30, fill=(26, 22, 30, int(255 * a)))
        for k in range(5):
            d.line((600, 640 + k * 110, 1000, 600 + k * 110), fill=(60, 50, 50, int(255 * a)), width=6)
        place(c, spr("work0.png"), 800, 850, 0.8 * a + 0.001)
        label(c, "EN LA MINA", 800, 1250, seg(t, 2.7, 3.0), bg=RED, size=48)
        xmark(c, 800, 850, 150, seg(t, 3.6, 4.1))
    txt(c, "¿DÓNDE IBA EL RELOJ?", 230, 70, NAVY, seg(t, 0.0, 0.3))
    return finish(punch(c, t, [(3.7, 0.5)]), fi)

def s7(t, tg, fi):
    c = jeans_view(730, 620, 1.55)
    z = 1.55
    # watch descends into the coin pocket and shrinks
    p = ease(seg(t, 1.0, 4.5))
    wy = lerp(-300, 560, p)
    sc = lerp(0.9, 0.42, p)
    w = vaqart.watch(0.5, t * 2.4, int(500 * sc))
    px = 540 + (730 - 730) * z
    py = 960 + (wy - 620) * z
    alpha = 1.0 if p < 0.85 else max(0, 1 - (p - 0.85) / 0.15 * 0.7)
    w.putalpha(w.getchannel("A").point(lambda v: int(v * alpha)))
    c.alpha_composite(w, (int(px - w.width / 2), int(py - w.height * 0.63)))
    # redraw the pocket front edge over the watch bottom
    if p > 0.6:
        front = cam(JE.convert("RGB"), 730, 620, z).convert("RGBA")
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).rectangle((0, int(960 + (560 - 620) * z + 40), W, H), fill=255)
        front.putalpha(m)
        c.alpha_composite(front)
    label(c, "JUSTO A MEDIDA", 540, 300, seg(t, 4.6, 5.0), bg=RED, size=58)
    return finish(c, fi)

def s8(t, tg, fi):
    z = lerp(1.55, 2.4, ease(seg(t, 0.0, 1.5)))
    cx = lerp(730, 330, ease(seg(t, 0.0, 1.5))); cy = lerp(620, 420, ease(seg(t, 0.0, 1.5)))
    sh = 0
    if t > 4.6:
        sh = 8 * math.sin(t * 40) * math.exp(-(t - 4.6) * 1.5)
    c = jeans_view(cx + sh, cy, z)
    s = z
    rx, ry = (290 - cx) * s + 540, (380 - cy) * s + 960
    ring(c, rx, ry, 110, seg(t, 1.3, 1.8), YEL, 14)
    d = ImageDraw.Draw(c)
    a = seg(t, 4.0, 4.4)
    if a > 0:
        for k, (dx, dy) in enumerate(((-1, -0.3), (0.2, 1), (1, -0.2))):
            ln = 220 + 30 * math.sin(t * 8 + k)
            x0, y0 = rx + dx * 150, ry + dy * 150
            x1, y1 = rx + dx * (150 + ln), ry + dy * (150 + ln)
            d.line((x0, y0, x1, y1), fill=RED[:3] + (int(255 * a),), width=22)
            ang = math.atan2(y1 - y0, x1 - x0)
            d.polygon([(x1 + math.cos(ang) * 40, y1 + math.sin(ang) * 40), (x1 + math.cos(ang + 2.4) * 40, y1 + math.sin(ang + 2.4) * 40), (x1 + math.cos(ang - 2.4) * 40, y1 + math.sin(ang - 2.4) * 40)], fill=RED[:3] + (int(255 * a),))
    d.rounded_rectangle((80, 140, 1000, 330), radius=40, fill=(244, 235, 221, 235))
    txt(c, "REMACHES", 170, 110, NAVY, seg(t, 1.9, 2.2))
    if t > 5.0:
        label(c, "¡NO SE RASGA!", 540, 1300, seg(t, 5.0, 5.4), bg=GREEN, size=64)
    return finish(punch(c, t, [(1.9, 0.5)]), fi)

def s9(t, tg, fi):
    c = BG.copy()
    p = ease(seg(t, 0.6, 2.4))
    w = vaqart.watch(0.3, 1.2, 420)
    g = np.asarray(w).astype(np.float32)
    gray = g[..., :3].mean(axis=2, keepdims=True)
    g[..., :3] = g[..., :3] * (1 - p) + gray * p
    g[..., 3] *= (1 - p * 0.85)
    w = Image.fromarray(g.astype(np.uint8), "RGBA")
    c.alpha_composite(w, (540 - 210, int(380 + 300 * p)))
    pocket = JE.crop((520, 300, 940, 820)).resize((420, 520))
    if t > 2.2:
        place(c, pocket, 540, 1130, 0.8 * ease_out(seg(t, 2.2, 2.6)) + 0.001)
        label(c, "EL BOLSILLO SE QUEDÓ", 540, 1420, seg(t, 2.6, 3.0), bg=INK, size=52)
    txt(c, "ADIÓS, RELOJES…", 250, 86, NAVY, seg(t, 0.1, 0.4))
    return finish(c, fi)

def s10(t, tg, fi):
    c = BG.copy()
    yr = int(lerp(1873, 2026, ease(seg(t, 0.3, 2.6))))
    d = ImageDraw.Draw(c)
    d.rounded_rectangle((220, 380, 860, 680), radius=40, fill=(255, 255, 255, 255), outline=NAVY, width=8)
    d.rectangle((220, 380, 860, 460), fill=RED)
    text_center(d, 540, 470, str(yr), font(180, "Black"), NAVY)
    txt(c, "+150 AÑOS", 820, 130, RED, seg(t, 2.6, 2.9))
    place(c, JE.crop((520, 300, 940, 820)).resize((420, 520)), 540, 1250, 0.75)
    txt(c, "Y CASI NADIE SABE PARA QUÉ", 1580 - 140, 54, NAVY, seg(t, 3.0, 3.3), weight="ExtraBold")
    return finish(punch(c, t, [(2.6, 0.6)]), fi)

def s11(t, tg, fi):
    c = BG.copy()
    d = ImageDraw.Draw(c)
    txt(c, "¿QUÉ GUARDAS", 470, 104, NAVY, seg(t, 0.1, 0.45))
    txt(c, "TÚ EN EL TUYO?", 600, 104, RED, seg(t, 0.3, 0.65))
    a2 = ease_out(seg(t, 0.8, 1.2)); a3 = ease_out(seg(t, 1.2, 1.6))
    cy = 860 + 30 * (1 - a2)
    d.rounded_rectangle((200, cy, 880, cy + 130), radius=40, fill=(255, 255, 255, int(255 * a2)), outline=NAVY[:3] + (int(255 * a2),), width=6)
    d.polygon([(290, cy + 128), (330, cy + 128), (270, cy + 180)], fill=(255, 255, 255, int(255 * a2)))
    text_center(d, 540, cy + 32, "Te leo en comentarios", font(54, "ExtraBold"), NAVY[:3] + (int(255 * a2),))
    by = 1090 + 30 * (1 - a3)
    pulse = 1 + 0.04 * math.sin(t * 6) * (t > 1.6)
    bw, bh = 520 * pulse, 120 * pulse
    d.rounded_rectangle((540 - bw / 2, by, 540 + bw / 2, by + bh), radius=60, fill=RED[:3] + (int(255 * a3),))
    text_center(d, 540, by + bh / 2 - 34, "SÍGUEME", font(64, "ExtraBold"), (255, 255, 255, int(255 * a3)))
    txt(c, "@yestopaso", 1300, 64, NAVY, seg(t, 1.6, 2.0), weight="Bold")
    w = vaqart.watch(0.3, t * 2.4, 300)
    c.alpha_composite(w, (540 - 150, 1400))
    return finish(c, fi, fade=max(0, 1 - t / 0.2))

B_ = [0.0] + [L[i] - 0.1 for i in range(1, 9)] + [L[10] - 0.1, L[11] - 0.1, L[12] - 0.2, DURATION]
B_ = [round(b, 2) for b in B_]
SHOTS = [(a, round(b - a, 3), f) for a, b, f in zip(B_, B_[1:], [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11])]
VO = [(t, f"__PROJ__/vo/q1_{i}.wav") for i, t in enumerate(L)]
SUBS = [(L[i], L[i] + DUR[f"q1_{i}"] + 0.12, T["q1"][i]) for i in range(len(L) - 1)]
SFX = [(0.05, "whoosh", {"d": 0.4, "vol": 0.6}), (1.0, "pop"), (3.3, "boom", {"vol": 0.3}),
       (B_[1] + 0.3, "pop"), (B_[1] + 0.55, "pop"), (B_[1] + 1.55, "pop"),
       (B_[2], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[2] + 1.4, "ding", {"vol": 0.7}),
       (B_[3], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[3] + 1.6, "pop", {"vol": 0.6}), (B_[3] + 3.6, "pop", {"vol": 0.6}), (B_[3] + 7.0, "ding", {"vol": 0.5}),
       (B_[4], "whoosh", {"d": 0.35, "vol": 0.5})] + [(B_[4] + 0.15 + i * 0.75, "pop", {"vol": 0.6}) for i in range(4)] + \
      [(B_[5], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[5] + 1.4, "ding", {"vol": 0.6}),
       (B_[6], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[6] + 3.7, "boom", {"vol": 0.3}),
       (B_[7], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[7] + 4.4, "pop"), (B_[7] + 4.6, "ding", {"vol": 0.5}),
       (B_[8], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[8] + 1.9, "pop"), (B_[8] + 4.0, "riser", {"d": 0.8, "vol": 0.4}), (B_[8] + 5.0, "ding", {"vol": 0.6}),
       (B_[9], "whoosh", {"d": 0.35, "vol": 0.5}), (B_[9] + 2.2, "pop"),
       (B_[10], "whoosh", {"d": 0.35, "vol": 0.5})] + [(B_[10] + 0.3 + k * 0.16, "click", {"vol": 0.3}) for k in range(14)] + \
      [(B_[10] + 2.6, "ding"), (B_[11], "whoosh", {"d": 0.4, "vol": 0.6}), (B_[11] + 1.2, "pop")]
HEART = None
def INTENSITY(t):
    return 0.6

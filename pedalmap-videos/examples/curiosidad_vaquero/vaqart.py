"""Art: the tiny jeans pocket."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from prim import hexc, font, text_center, shape, stroke, rect, ellipse, layer, mask, paste_color, catmull
from bart import W, H, CREAM, NAVY, INK, RED, YEL, GREY
A = "__PROJ__/assets/"
S = 2
DEN = hexc("#2F5E9E"); DEN_D = hexc("#21446F"); DEN_L = hexc("#4A7BBE")
THREAD = hexc("#E3A13A"); COPPER = hexc("#B8733A"); COPPER_L = hexc("#E2A36A")
GOLD = hexc("#E2B23C"); GOLD_D = hexc("#9C7420")

def denim(w, h, seed=1):
    im = Image.new("RGBA", (w, h), DEN)
    d = ImageDraw.Draw(im)
    for k in range(-h, w, 7 * S):
        d.line((k, 0, k + h, h), fill=DEN_D + (0,) if False else (36, 74, 124, 120), width=2 * S)
    a = np.asarray(im).astype(np.float32)
    rng = np.random.default_rng(seed)
    a[..., :3] *= (1 + rng.normal(0, 0.05, (h, w, 1)))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a[..., :3] *= (0.9 + 0.2 * np.exp(-((xx - w * 0.4) ** 2 + (yy - h * 0.45) ** 2) / (2 * (w * 0.35) ** 2)))[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")

def stitch(L, pts, w=5, dash=18, gap=10, col=THREAD, smooth=True):
    poly = catmull(pts, False, 30) if smooth else pts
    d = ImageDraw.Draw(L)
    acc = 0.0; on = True
    for (x0, y0), (x1, y1) in zip(poly, poly[1:]):
        seglen = math.hypot(x1 - x0, y1 - y0)
        pos = 0.0
        while pos < seglen:
            step = min((dash if on else gap) * S - acc, seglen - pos)
            if on:
                a0 = pos / seglen; a1 = (pos + step) / seglen
                d.line((x0 + (x1 - x0) * a0, y0 + (y1 - y0) * a0, x0 + (x1 - x0) * a1, y0 + (y1 - y0) * a1), fill=col, width=w * S)
            pos += step; acc += step
            if acc >= (dash if on else gap) * S - 1e-6:
                acc = 0; on = not on

def rivet(L, x, y, r=26):
    ellipse(L, [(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], hexc("#6E4220"))
    ellipse(L, [(x - r + 5) * S, (y - r + 5) * S, (x + r - 5) * S, (y + r - 5) * S], COPPER)
    ellipse(L, [(x - r * 0.5) * S, (y - r * 0.6) * S, (x + r * 0.1) * S, (y - r * 0.05) * S], COPPER_L, opacity=0.8)

def jeans_pocket():
    """Front right pocket area of jeans, portrait 1080x1920 (drawn at 2x)."""
    w, h = W * S, H * S
    L = denim(w, h)
    def P(pts):
        return [(x * S, y * S) for x, y in pts]
    # waistband + button + belt loop
    shape(L, P([(0, 0), (1080, 0), (1080, 300), (0, 330)]), DEN_D, smooth=False)
    stitch(L, P([(0, 300), (1080, 270)]), smooth=False)
    stitch(L, P([(0, 40), (1080, 30)]), smooth=False)
    rect(L, [760 * S, 0, 850 * S, 380 * S], DEN, radius=14 * S)
    stitch(L, P([(775, 10), (775, 360)]), w=4, smooth=False); stitch(L, P([(835, 10), (835, 360)]), w=4, smooth=False)
    ellipse(L, [130 * S, 90 * S, 290 * S, 250 * S], hexc("#8A8F99")); ellipse(L, [150 * S, 110 * S, 270 * S, 230 * S], hexc("#B8BEC8"))
    # pocket scoop opening (curve from waistband to side seam)
    scoop = [(260, 330), (330, 620), (520, 900), (820, 1060), (1080, 1100)]
    shape(L, P([(260, 330)] + scoop + [(1080, 1100), (1080, 1920), (0, 1920), (0, 330)]), (0, 0, 0, 0), smooth=True)
    pocket_bg = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    m = mask((w, h)); ImageDraw.Draw(m).polygon(catmull(P(scoop + [(1080, 330)]), True, 30), fill=255)
    paste_color(L, m, hexc("#16243A"), opacity=0.55)  # pocket shadow inside
    # coin pocket (inside the scoop, sewn on the facing)
    cp = [(560, 330), (900, 330), (900, 760), (560, 760)]
    shape(L, P([(560, 330), (900, 330), (880, 770), (580, 790)]), DEN_L, smooth=False)
    shape(L, P([(560, 330), (900, 330), (895, 380), (565, 380)]), DEN, smooth=False)
    stitch(L, P([(575, 395), (885, 395)]), smooth=False)
    stitch(L, P([(585, 410), (600, 770)]), smooth=False); stitch(L, P([(875, 410), (865, 755)]), smooth=False)
    rivet(L, 580, 370, 22); rivet(L, 880, 370, 22)
    # scoop edge + double topstitch
    stroke(L, P(scoop), DEN_D, 22 * S)
    stitch(L, P([(x - 22, y + 20) for x, y in scoop]))
    stitch(L, P([(x - 44, y + 40) for x, y in scoop]))
    # side seam + rivets at pocket corners
    stitch(L, P([(1050, 1100), (1040, 1920)]), smooth=False)
    rivet(L, 290, 380); rivet(L, 1030, 1080)
    # soft shading/vignette
    out = L.resize((W, H), Image.LANCZOS)
    return out

def watch(angle_h=0.0, angle_m=0.0, size=520, chain=True):
    s = size * S
    L = Image.new("RGBA", (s, int(s * 1.5)), (0, 0, 0, 0))
    cx, cy, r = s / 2, s * 0.95, s * 0.42
    if chain:
        pts = [(cx, cy - r - 40 * S)] + [(cx - 120 * S + 30 * S * math.sin(k), cy - r - 60 * S - k * 28 * S) for k in range(1, 9)]
        for (x, y) in pts:
            ellipse(L, [x - 12 * S, y - 9 * S, x + 12 * S, y + 9 * S], GOLD_D)
            ellipse(L, [x - 7 * S, y - 5 * S, x + 7 * S, y + 5 * S], (0, 0, 0, 0))
    rect(L, [cx - 28 * S, cy - r - 60 * S, cx + 28 * S, cy - r + 10 * S], GOLD_D, radius=10 * S)
    ellipse(L, [cx - 36 * S, cy - r - 90 * S, cx + 36 * S, cy - r - 30 * S], GOLD)
    ellipse(L, [cx - r - 14 * S, cy - r - 14 * S, cx + r + 14 * S, cy + r + 14 * S], GOLD_D)
    ellipse(L, [cx - r, cy - r, cx + r, cy + r], GOLD)
    ellipse(L, [cx - r * 0.86, cy - r * 0.86, cx + r * 0.86, cy + r * 0.86], hexc("#FBF5E6"))
    d = ImageDraw.Draw(L)
    for k in range(12):
        a = k / 12 * 2 * math.pi
        x0, y0 = cx + math.sin(a) * r * 0.72, cy - math.cos(a) * r * 0.72
        x1, y1 = cx + math.sin(a) * r * 0.8, cy - math.cos(a) * r * 0.8
        d.line((x0, y0, x1, y1), fill=NAVY, width=6 * S)
    for ang, ln, wd in ((angle_h, 0.45, 12), (angle_m, 0.65, 8)):
        d.line((cx, cy, cx + math.sin(ang) * r * ln, cy - math.cos(ang) * r * ln), fill=NAVY, width=wd * S)
    ellipse(L, [cx - 14 * S, cy - 14 * S, cx + 14 * S, cy + 14 * S], RED)
    shape(L, [(cx - r * 0.7, cy - r * 0.4), (cx - r * 0.3, cy - r * 0.8), (cx - r * 0.2, cy - r * 0.7), (cx - r * 0.6, cy - r * 0.3)], (255, 255, 255, 255), opacity=0.35)
    return L.resize((size, int(size * 1.5)), Image.LANCZOS)

def icon_coin(sz=220):
    L = Image.new("RGBA", (sz * S, sz * S), (0, 0, 0, 0))
    ellipse(L, [0, 0, sz * S, sz * S], hexc("#B8963A")); ellipse(L, [14 * S, 14 * S, (sz - 14) * S, (sz - 14) * S], hexc("#E2C25C"))
    d = ImageDraw.Draw(L); text_center(d, sz * S / 2, sz * S * 0.22, "1€", font(int(sz * 0.45) * S, "Black"), hexc("#9C7420"))
    return L.resize((sz, sz), Image.LANCZOS)

def icon_lighter(sz=220):
    L = Image.new("RGBA", (sz * S, int(sz * 1.4) * S), (0, 0, 0, 0))
    rect(L, [sz * 0.2 * S, sz * 0.45 * S, sz * 0.8 * S, sz * 1.38 * S], RED, radius=20 * S)
    rect(L, [sz * 0.25 * S, sz * 0.25 * S, sz * 0.75 * S, sz * 0.5 * S], hexc("#B8BEC8"), radius=8 * S)
    shape(L, [(sz * 0.5 * S, 0), (sz * 0.62 * S, sz * 0.15 * S), (sz * 0.5 * S, sz * 0.25 * S), (sz * 0.38 * S, sz * 0.15 * S)], YEL)
    return L.resize((sz, int(sz * 1.4)), Image.LANCZOS)

def icon_keys(sz=240):
    L = Image.new("RGBA", (sz * S, sz * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    d.ellipse((sz * 0.05 * S, sz * 0.05 * S, sz * 0.45 * S, sz * 0.45 * S), outline=GREY, width=16 * S)
    for k, c in enumerate((hexc("#C8A050"), hexc("#A8AEB8"))):
        x0 = sz * (0.35 + 0.15 * k) * S
        d.rounded_rectangle((x0, sz * 0.3 * S, x0 + sz * 0.13 * S, sz * 0.95 * S), radius=8 * S, fill=c)
        d.rectangle((x0 + sz * 0.1 * S, sz * 0.75 * S, x0 + sz * 0.2 * S, sz * 0.82 * S), fill=c)
    return L.resize((sz, sz), Image.LANCZOS)

def patent():
    w, h = 820 * S, 1000 * S
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    rect(L, [20 * S, 20 * S, (820 - 20) * S, (1000 - 20) * S], hexc("#E9D9B4"))
    rect(L, [50 * S, 50 * S, (820 - 50) * S, (1000 - 50) * S], hexc("#F3E6C6"))
    d = ImageDraw.Draw(L)
    text_center(d, 410 * S, 90 * S, "PATENTE", font(96 * S, "Black"), NAVY)
    text_center(d, 410 * S, 215 * S, "Nº 139.121", font(54 * S, "Bold"), hexc("#6A5A40"))
    text_center(d, 410 * S, 290 * S, "20 · mayo · 1873", font(48 * S, "SemiBold"), hexc("#6A5A40"))
    for y in range(400, 900, 50):
        d.line((110 * S, y * S, (710 - (y % 150)) * S, y * S), fill=(150, 130, 100, 255), width=5 * S)
    # sketch of trousers with rivets
    shape(L, [(470 * S, 450 * S), (690 * S, 450 * S), (720 * S, 900 * S), (610 * S, 900 * S), (580 * S, 600 * S), (550 * S, 900 * S), (440 * S, 900 * S)], (90, 110, 150, 255), smooth=False)
    for (x, y) in ((480, 480), (680, 480), (600, 560)):
        ellipse(L, [(x - 12) * S, (y - 12) * S, (x + 12) * S, (y + 12) * S], COPPER)
    return L.resize((820, 1000), Image.LANCZOS)

def worker_icons():
    """4 round badges: pickaxe, pitchfork, hammer, train."""
    out = []
    for k in range(4):
        sz = 300
        L = Image.new("RGBA", (sz * S, sz * S), (0, 0, 0, 0))
        ellipse(L, [0, 0, sz * S, sz * S], [INK, hexc("#2E8A5A"), hexc("#B8733A"), RED][k])
        ellipse(L, [12 * S, 12 * S, (sz - 12) * S, (sz - 12) * S], CREAM)
        c = NAVY
        d = ImageDraw.Draw(L)
        u = S
        if k == 0:   # pickaxe
            d.line((90 * u, 220 * u, 200 * u, 110 * u), fill=hexc("#8A5A30"), width=22 * u)
            d.arc((90 * u, 60 * u, 260 * u, 190 * u), 200, 330, fill=c, width=26 * u)
        elif k == 1:  # pitchfork
            d.line((150 * u, 250 * u, 150 * u, 120 * u), fill=hexc("#8A5A30"), width=20 * u)
            d.line((100 * u, 120 * u, 200 * u, 120 * u), fill=c, width=16 * u)
            for x in (100, 150, 200):
                d.line((x * u, 120 * u, x * u, 50 * u), fill=c, width=14 * u)
        elif k == 2:  # hammer
            d.line((150 * u, 250 * u, 150 * u, 110 * u), fill=hexc("#8A5A30"), width=24 * u)
            d.rounded_rectangle((80 * u, 70 * u, 220 * u, 125 * u), radius=10 * u, fill=c)
        else:  # train
            d.rounded_rectangle((70 * u, 90 * u, 230 * u, 210 * u), radius=20 * u, fill=c)
            d.rectangle((95 * u, 110 * u, 150 * u, 150 * u), fill=CREAM)
            d.rectangle((180 * u, 60 * u, 210 * u, 95 * u), fill=c)
            for x in (105, 195):
                d.ellipse(((x - 22) * u, 200 * u, (x + 22) * u, 244 * u), fill=c)
        out.append(L.resize((sz, sz), Image.LANCZOS))
    return out

def suit():
    w, h = 460 * S, 620 * S
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    u = S
    shape(L, [(40 * u, 600 * u), (60 * u, 160 * u), (180 * u, 60 * u), (230 * u, 200 * u), (280 * u, 60 * u), (400 * u, 160 * u), (420 * u, 600 * u)], hexc("#2A2E3E"), smooth=False)
    shape(L, [(180 * u, 60 * u), (230 * u, 200 * u), (280 * u, 60 * u)], (240, 240, 240, 255), smooth=False)
    shape(L, [(215 * u, 70 * u), (245 * u, 70 * u), (240 * u, 200 * u), (220 * u, 200 * u)], RED, smooth=False)
    d = ImageDraw.Draw(L)
    d.arc((120 * u, 260 * u, 260 * u, 380 * u), 20, 160, fill=GOLD, width=8 * u)
    ellipse(L, [100 * u, 300 * u, 150 * u, 350 * u], GOLD)
    return L.resize((460, 620), Image.LANCZOS)

if __name__ == "__main__":
    jeans_pocket().save(A + "jeans.png")
    watch().save(A + "watch.png")
    icon_coin().save(A + "coin.png"); icon_lighter().save(A + "lighter.png"); icon_keys().save(A + "keys.png")
    patent().save(A + "patent.png")
    for i, ic in enumerate(worker_icons()):
        ic.save(A + f"work{i}.png")
    suit().save(A + "suit.png")
    from bart import bg
    o = bg(); o.alpha_composite(jeans_pocket().resize((540, 960)), (0, 0)); o.alpha_composite(watch().resize((260, 390)), (600, 0))
    o.alpha_composite(patent().resize((410, 500)), (560, 420)); o.alpha_composite(suit().resize((230, 310)), (60, 1000))
    for i in range(4):
        o.alpha_composite(Image.open(A + f"work{i}.png").resize((150, 150)), (320 + i * 170, 1000))
    o.alpha_composite(icon_coin(), (100, 1400)); o.alpha_composite(icon_lighter(), (400, 1400)); o.alpha_composite(icon_keys(), (700, 1400))
    o.convert("RGB").save("__PROJ__/pv.png")

"""Bright explainer style art for yestopaso: the two holes of the ballpoint pen."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import hexc, font, text_center, shape, stroke, rect, ellipse, layer, mask, paste_color, radial, catmull

W, H = 1080, 1920
CREAM = hexc("#F4EBDD"); CREAM2 = hexc("#EADCC8")
NAVY = hexc("#1A2340"); INK = hexc("#1F4FBF"); INK2 = hexc("#163A8E"); RED = hexc("#E0283A")
YEL = hexc("#F5B83D"); PINK = hexc("#F2A7A0"); GREY = hexc("#8C93A8")
A = "__PROJ__/assets/"
S = 2

def bg(seed=1, dots=True):
    im = Image.new("RGBA", (W, H), CREAM)
    a = np.asarray(im).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = 1 - 0.18 * np.clip(np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2) * 1.6 - 0.2, 0, 1)
    a[..., :3] *= v[..., None]
    rng = np.random.default_rng(seed)
    a[..., :3] += rng.normal(0, 3, (H, W, 1))
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    if dots:
        d = ImageDraw.Draw(im)
        for y in range(40, H, 80):
            for x in range(40 + (y // 80) % 2 * 40, W, 80):
                d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(220, 205, 185, 255))
    return im

# ------------------------------------------------------------------ pen sprites (horizontal, tip to the right)
def pen_sprite(cap_on=True, show_side_hole=True, cutaway=False):
    """Returns RGBA ~ 1700x260 (1x) of the pen, drawn at 2x."""
    w, h = 1700 * S, 260 * S
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    def P(pts):
        return [(x * S, y * S) for x, y in pts]
    cy = 130
    # body: hexagonal transparent barrel from x=150 to 1350
    bx0, bx1 = 150, 1330
    shape(L, P([(bx0, cy - 52), (bx1, cy - 52), (bx1, cy + 52), (bx0, cy + 52)]), (205, 222, 240, 170), smooth=False)
    shape(L, P([(bx0, cy - 52), (bx1, cy - 52), (bx1, cy - 30), (bx0, cy - 30)]), (255, 255, 255, 120), smooth=False)
    shape(L, P([(bx0, cy + 30), (bx1, cy + 30), (bx1, cy + 52), (bx0, cy + 52)]), (150, 170, 200, 120), smooth=False)
    stroke(L, P([(bx0, cy - 52), (bx1, cy - 52), (bx1, cy + 52), (bx0, cy + 52), (bx0, cy - 52)]), NAVY, 5 * S, smooth=False)
    stroke(L, P([(bx0, cy - 30), (bx1, cy - 30)]), (120, 140, 170, 200), 2 * S, smooth=False)
    stroke(L, P([(bx0, cy + 30), (bx1, cy + 30)]), (120, 140, 170, 200), 2 * S, smooth=False)
    # ink tube
    tx0, tx1 = 210, 1400
    shape(L, P([(tx0, cy - 12), (tx1, cy - 12), (tx1, cy + 12), (tx0, cy + 12)]), (240, 240, 245, 230), smooth=False)
    shape(L, P([(tx0 + 380, cy - 11), (tx1, cy - 11), (tx1, cy + 11), (tx0 + 380, cy + 11)]), INK, smooth=False)
    stroke(L, P([(tx0, cy - 12), (tx1, cy - 12)]), NAVY, 2 * S, smooth=False)
    stroke(L, P([(tx0, cy + 12), (tx1, cy + 12)]), NAVY, 2 * S, smooth=False)
    # tip cone + ball
    shape(L, P([(bx1, cy - 52), (bx1 + 120, cy - 18), (bx1 + 120, cy + 18), (bx1, cy + 52)]), (205, 222, 240, 200), smooth=False)
    stroke(L, P([(bx1, cy - 52), (bx1 + 120, cy - 18), (bx1 + 120, cy + 18), (bx1, cy + 52)]), NAVY, 5 * S, smooth=False)
    shape(L, P([(bx1 + 110, cy - 14), (bx1 + 190, cy - 6), (bx1 + 190, cy + 6), (bx1 + 110, cy + 14)]), hexc("#B8BEC8"), smooth=False)
    ellipse(L, [(bx1 + 182) * S, (cy - 7) * S, (bx1 + 196) * S, (cy + 7) * S], hexc("#6A707C"))
    # end plug (left)
    rect(L, [(bx0 - 50) * S, (cy - 44) * S, (bx0 + 10) * S, (cy + 44) * S], INK, radius=10 * S)
    stroke(L, P([(bx0 - 50, cy - 44), (bx0 + 10, cy - 44)]), NAVY, 4 * S, smooth=False)
    # side hole (on the body, centre-ish)
    if show_side_hole:
        ellipse(L, [(740 - 13) * S, (cy - 44) * S, (740 + 13) * S, (cy - 18) * S], NAVY)
        ellipse(L, [(740 - 8) * S, (cy - 39) * S, (740 + 8) * S, (cy - 23) * S], hexc("#0A0E1C"))
    if cap_on:
        cx0, cx1 = 1240, 1540
        shape(L, P([(cx0, cy - 62), (cx1 - 30, cy - 62), (cx1, cy - 40), (cx1, cy + 40), (cx1 - 30, cy + 62), (cx0, cy + 62)]), INK)
        shape(L, P([(cx0, cy - 62), (cx1 - 30, cy - 62), (cx1 - 10, cy - 48), (cx0, cy - 40)]), hexc("#4A7AE8"), smooth=False)
        stroke(L, P([(cx0, cy - 62), (cx1 - 30, cy - 62), (cx1, cy - 40), (cx1, cy + 40), (cx1 - 30, cy + 62), (cx0, cy + 62), (cx0, cy - 62)]), NAVY, 5 * S, smooth=False)
        # clip
        shape(L, P([(cx0 + 20, cy - 62), (cx0 + 260, cy - 62), (cx0 + 260, cy - 92), (cx0 + 40, cy - 86)]), INK2, smooth=False)
        stroke(L, P([(cx0 + 20, cy - 62), (cx0 + 40, cy - 86), (cx0 + 260, cy - 92), (cx0 + 260, cy - 62)]), NAVY, 4 * S, smooth=False)
        # cap hole at the very end (seen from side as a notch)
        ellipse(L, [(cx1 - 16) * S, (cy - 14) * S, (cx1 + 8) * S, (cy + 14) * S], hexc("#0A0E1C"))
    return L.resize((1700, 260), Image.LANCZOS)

def cap_big():
    """Vertical cap, top (with hole) up. ~520x1300."""
    w, h = 520 * S, 1300 * S
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    def P(pts):
        return [(x * S, y * S) for x, y in pts]
    shape(L, P([(110, 140), (160, 60), (360, 60), (410, 140), (410, 1260), (110, 1260)]), INK, smooth=False)
    shape(L, P([(130, 150), (200, 80), (250, 80), (210, 150), (200, 1250), (130, 1250)]), hexc("#4A7AE8"), smooth=False)
    stroke(L, P([(110, 140), (160, 60), (360, 60), (410, 140), (410, 1260), (110, 1260), (110, 140)]), NAVY, 10 * S, smooth=False)
    # clip
    shape(L, P([(410, 200), (470, 220), (480, 1000), (440, 1040), (410, 1000)]), INK2, smooth=False)
    stroke(L, P([(410, 200), (470, 220), (480, 1000), (440, 1040), (410, 1000)]), NAVY, 8 * S, smooth=False)
    # hole at the top (ellipse seen in 3/4)
    ellipse(L, [200 * S, 70 * S, 320 * S, 130 * S], NAVY)
    ellipse(L, [215 * S, 80 * S, 305 * S, 120 * S], hexc("#050812"))
    return L.resize((520, 1300), Image.LANCZOS)

def iso_stamp():
    w = 720 * S
    L = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    ellipse(L, [20 * S, 20 * S, 700 * S, 700 * S], RED)
    ellipse(L, [60 * S, 60 * S, 660 * S, 660 * S], CREAM)
    ellipse(L, [80 * S, 80 * S, 640 * S, 640 * S], RED)
    ellipse(L, [100 * S, 100 * S, 620 * S, 620 * S], CREAM)
    d = ImageDraw.Draw(L)
    text_center(d, 360 * S, 200 * S, "NORMA", font(60 * S, "ExtraBold"), RED)
    text_center(d, 360 * S, 280 * S, "ISO", font(130 * S, "Black"), RED)
    text_center(d, 360 * S, 430 * S, "11540", font(100 * S, "Black"), RED)
    out = L.resize((720, 720), Image.LANCZOS)
    a = np.asarray(out).copy()
    rng = np.random.default_rng(2)
    holes = rng.random(a.shape[:2]) < 0.06
    a[holes, 3] = (a[holes, 3] * 0.3).astype(np.uint8)
    return Image.fromarray(a, "RGBA").rotate(-12, resample=Image.BICUBIC, expand=True)

def kid_icon(color=NAVY, size=120):
    s = size
    L = Image.new("RGBA", (s * S, int(s * 1.6) * S), (0, 0, 0, 0))
    ellipse(L, [s * 0.3 * S, 0, s * 0.7 * S, s * 0.4 * S], color)
    shape(L, [(s * 0.15 * S, s * 1.5 * S), (s * 0.2 * S, s * 0.6 * S), (s * 0.5 * S, s * 0.48 * S), (s * 0.8 * S, s * 0.6 * S), (s * 0.85 * S, s * 1.5 * S)], color)
    return L.resize((s, int(s * 1.6)), Image.LANCZOS)

def head_profile():
    """Side profile silhouette with open airway. 1080x1300 RGBA."""
    w, h = 1080 * S, 1300 * S
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    def P(pts):
        return [(x * S, y * S) for x, y in pts]
    head = [(300, 1300), (320, 1000), (250, 900), (180, 800), (160, 600), (200, 380), (330, 220), (520, 160), (700, 200), (820, 320),
            (860, 470), (850, 560), (900, 640), (870, 680), (880, 720), (860, 760), (870, 800), (840, 840), (790, 860), (760, 950), (700, 1000), (640, 1050), (640, 1300)]
    shape(L, P(head), hexc("#2A3560"))
    # airway (mouth -> throat -> trachea) in pink
    air = [(860, 730), (760, 720), (640, 740), (560, 800), (520, 900), (510, 1300), (580, 1300), (590, 920), (620, 840), (700, 790), (860, 770)]
    shape(L, P(air), PINK)
    stroke(L, P([(860, 730), (760, 720), (640, 740), (560, 800), (520, 900), (510, 1300)]), hexc("#C46A66"), 8 * S)
    stroke(L, P([(580, 1300), (590, 920), (620, 840), (700, 790), (860, 770)]), hexc("#C46A66"), 8 * S)
    d = ImageDraw.Draw(L)
    for y in range(980, 1300, 50):
        stroke(L, P([(512, y), (582, y)]), hexc("#D9837D"), 6 * S, smooth=False)
    return L.resize((1080, 1300), Image.LANCZOS)

def plane_icon(w=420):
    L = Image.new("RGBA", (w * S, int(w * 0.6) * S), (0, 0, 0, 0))
    u = w * S / 420
    def P(pts):
        return [(x * u, y * u) for x, y in pts]
    shape(L, P([(20, 130), (360, 110), (410, 125), (360, 140), (20, 140)]), NAVY, smooth=False)
    shape(L, P([(150, 125), (260, 125), (180, 30), (140, 30)]), NAVY, smooth=False)
    shape(L, P([(150, 135), (260, 135), (180, 230), (140, 230)]), NAVY, smooth=False)
    shape(L, P([(20, 130), (70, 130), (40, 70), (20, 70)]), NAVY, smooth=False)
    return L.resize((w, int(w * 0.6)), Image.LANCZOS)

if __name__ == "__main__":
    pen_sprite().save(A + "pen.png")
    pen_sprite(cap_on=False).save(A + "pen_nocap.png")
    cap_big().save(A + "cap_big.png")
    iso_stamp().save(A + "iso.png")
    head_profile().save(A + "head.png")
    plane_icon().save(A + "plane.png")
    kid_icon().save(A + "kid.png")
    kid_icon(GREY).save(A + "kid_grey.png")
    o = bg()
    o.alpha_composite(pen_sprite().rotate(0), (-300, 300))
    o.alpha_composite(cap_big(), (60, 500))
    o.alpha_composite(head_profile().resize((540, 650)), (520, 700))
    o.alpha_composite(iso_stamp().resize((360, 360)), (600, 1300))
    o.convert("RGB").save("__PROJ__/pv.png")

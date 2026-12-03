"""Art for 'El grupo Casa Rural'."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import *
from lucia import CHARS

A = "__PROJ__/assets/"
S = 2

def sc(pts, dx=0, dy=0):
    return [((x + dx) * S, (y + dy) * S) for x, y in pts]

def B(b):
    return [v * S for v in b]

def C(name, key):
    return hexc(CHARS[name][key])

# ------------------------------------------------------------------ small people
def person(L, name, cx, cy, u=1.0, view="front", phone=False, seated=True, look=0):
    """cx,cy = head centre (logical). u = scale (head radius ~60*u). view: front|back."""
    st = CHARS[name]
    hair, skin, top = C(name, "hair_c"), C(name, "skin"), C(name, "pj")
    hs = st["hair"]
    def P(x, y):
        return (cx + x * u, cy + y * u)
    # back hair (long / bob)
    if hs == "long":
        shape(L, sc([P(-72, -40), P(0, -88), P(72, -40), P(80, 120), P(95, 200), P(-95, 200), P(-80, 120)]), hair)
    elif hs == "bob":
        shape(L, sc([P(-74, -40), P(0, -88), P(74, -40), P(80, 70), P(-80, 70)]), hair)
    # torso
    bot = 420 if seated else 700
    shape(L, sc([P(-150, bot), P(-140, 230), P(-95, 150), P(0, 132), P(95, 150), P(140, 230), P(150, bot)]), top)
    dark = tuple(int(c * 0.6) for c in top[:3]) + (255,)
    shape(L, sc([P(-150, bot), P(-140, 230), P(-110, 190), P(-100, bot)]), dark, opacity=0.6)
    if not seated:
        for dx in (-60, 20):
            shape(L, sc([P(dx, bot), P(dx + 40, bot), P(dx + 38, bot + 330), P(dx + 2, bot + 330)]), hexc("#1A1E30"), smooth=False)
    shape(L, sc([P(-22, 60), P(22, 60), P(22, 145), P(-22, 145)]), skin, smooth=False)
    if view == "front":
        hx = cx + look * 14 * u
        def Q(x, y):
            return (hx + x * u, cy + y * u)
        ellipse(L, B((hx - 58 * u, cy - 72 * u, hx + 58 * u, cy + 78 * u)), skin)
        # hair front by style
        if hs in ("long", "bob"):
            shape(L, sc([Q(-64, -6), Q(-56, -60), Q(0, -86), Q(56, -60), Q(64, -6), Q(40, -24), Q(20, -8), Q(0, -26), Q(-20, -8), Q(-40, -24)]), hair)
            if hs == "long":
                shape(L, sc([Q(-64, -20), Q(-76, 60), Q(-62, 170), Q(-50, 60)]), hair)
                shape(L, sc([Q(64, -20), Q(76, 60), Q(62, 170), Q(50, 60)]), hair)
            else:
                shape(L, sc([Q(-64, -20), Q(-72, 60), Q(-52, 70), Q(-50, 20)]), hair)
                shape(L, sc([Q(64, -20), Q(72, 60), Q(52, 70), Q(50, 20)]), hair)
        elif hs == "short":
            shape(L, sc([Q(-60, 0), Q(-56, -56), Q(0, -86), Q(58, -56), Q(60, 0), Q(40, -36), Q(-30, -40)]), hair)
        elif hs == "curly":
            for a_ in np.linspace(np.pi * 1.02, np.pi * 1.98, 9):
                x, y = np.cos(a_) * 60, np.sin(a_) * 66 - 6
                ellipse(L, B((hx + (x - 22) * u, cy + (y - 22) * u, hx + (x + 22) * u, cy + (y + 22) * u)), hair)
            shape(L, sc([Q(-58, -10), Q(-50, -62), Q(0, -84), Q(50, -62), Q(58, -10), Q(0, -40)]), hair)
        elif hs == "buzz":
            shape(L, sc([Q(-58, -4), Q(-54, -56), Q(0, -78), Q(54, -56), Q(58, -4), Q(0, -38)]), hair, opacity=0.9)
        ey = 8 if phone else 0
        for dx in (-22, 22):
            ellipse(L, B((hx + (dx - 9) * u, cy + (4 + ey - 7) * u, hx + (dx + 9) * u, cy + (4 + ey + 7) * u)), hexc("#E8EEF8"))
            ellipse(L, B((hx + (dx - 5 + look * 3) * u, cy + (4 + ey - 5) * u, hx + (dx + 5 + look * 3) * u, cy + (4 + ey + 5) * u)), hexc("#1A1228"))
            stroke(L, sc([Q(dx - 12, -18), Q(dx + 12, -18)]), hexc("#1A1222"), 4 * S * u)
        if st.get("glasses"):
            for dx in (-22, 22):
                m_ = mask(L.size)
                ImageDraw.Draw(m_).rounded_rectangle(B((hx + (dx - 17) * u, cy - 10 * u, hx + (dx + 17) * u, cy + 18 * u)), radius=8 * S * u, outline=255, width=max(2, int(4 * S * u)))
                paste_color(L, m_, hexc("#141016"))
        if st.get("beard"):
            shape(L, sc([Q(-50, 20), Q(-40, 60), Q(0, 80), Q(40, 60), Q(50, 20), Q(30, 50), Q(0, 60), Q(-30, 50)]), hexc("#3A2A2A"), opacity=0.5, blur=2 * S)
        ellipse(L, B((hx - 9 * u, cy + 44 * u, hx + 9 * u, cy + 54 * u)), hexc("#4A2030"))
    else:
        # back of head
        ellipse(L, B((cx - 58 * u, cy - 72 * u, cx + 58 * u, cy + 78 * u)), hair if hs not in ("buzz",) else skin)
        if hs == "buzz":
            ellipse(L, B((cx - 58 * u, cy - 72 * u, cx + 58 * u, cy + 40 * u)), hair, opacity=0.85)
        if hs == "curly":
            for a_ in np.linspace(0, np.pi * 2, 12):
                x, y = np.cos(a_) * 52, np.sin(a_) * 58
                ellipse(L, B((cx + (x - 24) * u, cy + (y - 30) * u, cx + (x + 24) * u, cy + (y + 18) * u)), hair)
        if hs == "long":
            shape(L, sc([P(-70, -20), P(70, -20), P(85, 200), P(-85, 200)]), hair)
    if phone:
        px, py = cx, cy + 250 * u
        shape(L, sc([P(-45, 220), P(45, 220), P(52, 290), P(-52, 290)]), hexc("#111628"), smooth=False)
        ellipse(L, B((px - 70 * u, py - 10 * u, px - 30 * u, py + 40 * u)), skin)
        ellipse(L, B((px + 30 * u, py - 10 * u, px + 70 * u, py + 40 * u)), skin)

def glow_at(R, x, y, r=420, s=0.5):
    return add_light(R, radial(R.size, (x * S, y * S), (r * S, r * 1.1 * S), (130, 200, 255), 1.8, s), "screen")

# ------------------------------------------------------------------ exterior: casa rural
def exterior(car=False, people=False, windows=True):
    w, h = 1440 * S, 2560 * S
    R = vgrad((w, h), hexc("#0A1636"), hexc("#060A1A"))
    rng = np.random.default_rng(4)
    for i in range(160):
        x, y = rng.uniform(0, 1440), rng.uniform(0, 1000)
        r = rng.uniform(1, 3)
        ellipse(R, B((x - r, y - r, x + r, y + r)), hexc("#C8D8FF"), opacity=rng.uniform(0.3, 0.9))
    R.alpha_composite(radial(R.size, (1120 * S, 380 * S), 220 * S, (170, 200, 255), 2.2, 0.6))
    ellipse(R, B((1070, 330, 1170, 430)), hexc("#E6EEFF"))
    shape(R, sc([(0, 1200), (200, 900), (420, 1050), (700, 820), (1000, 1000), (1240, 860), (1440, 1000), (1440, 1500), (0, 1500)]), hexc("#0C1430"))
    shape(R, sc([(0, 1350), (300, 1150), (600, 1300), (900, 1120), (1200, 1280), (1440, 1180), (1440, 1600), (0, 1600)]), hexc("#0A1028"))
    # pines
    for x, y, s_ in [(80, 1500, 1.4), (190, 1460, 1.1), (1290, 1480, 1.3), (1390, 1440, 1.0), (40, 1700, 1.8), (1400, 1720, 1.7)]:
        for k in range(4):
            yy = y - k * 110 * s_
            ww = (150 - k * 30) * s_
            shape(R, sc([(x - ww, yy), (x, yy - 170 * s_), (x + ww, yy)]), hexc("#050916"), smooth=False)
        rect(R, B((x - 10 * s_, y, x + 10 * s_, y + 60 * s_)), hexc("#050916"))
    # house
    hx0, hx1, hy0, hy1 = 300, 1140, 1240, 1900
    rect(R, B((hx0, hy0, hx1, hy1)), hexc("#2A2E44"))
    for i in range(60):
        x, y = rng.uniform(hx0, hx1 - 60), rng.uniform(hy0, hy1 - 40)
        rect(R, B((x, y, x + rng.uniform(40, 80), y + rng.uniform(26, 40))), hexc("#343A54"), radius=8 * S, opacity=0.8)
    shape(R, sc([(hx0 - 80, hy0 + 10), (720, 960), (hx1 + 80, hy0 + 10)]), hexc("#4A1E26"), smooth=False)
    for k in range(8):
        stroke(R, sc([(hx0 - 80 + k * 15, hy0 + 10 - k * 37), (hx1 + 80 - k * 15, hy0 + 10 - k * 37)]), hexc("#36141C"), 4 * S, smooth=False, opacity=0.6)
    rect(R, B((920, 980, 990, 1120)), hexc("#2A2E44"))
    # windows
    for (x0, y0) in [(380, 1340), (880, 1340), (380, 1600), (880, 1600)]:
        rect(R, B((x0, y0, x0 + 170, y0 + 170)), hexc("#1A1E30"))
        if windows:
            rect(R, B((x0 + 12, y0 + 12, x0 + 158, y0 + 158)), hexc("#E8A050"))
            R.alpha_composite(radial(R.size, ((x0 + 85) * S, (y0 + 85) * S), 220 * S, (240, 150, 70), 2, 0.35))
        stroke(R, sc([(x0 + 85, y0), (x0 + 85, y0 + 170)]), hexc("#1A1E30"), 8 * S, smooth=False)
        stroke(R, sc([(x0, y0 + 85), (x0 + 170, y0 + 85)]), hexc("#1A1E30"), 8 * S, smooth=False)
    # door + porch light
    rect(R, B((640, 1600, 800, 1900)), hexc("#3A2418"))
    ellipse(R, B((700, 1540, 740, 1580)), hexc("#FFD9A0"))
    R.alpha_composite(radial(R.size, (720 * S, 1560 * S), 300 * S, (255, 200, 140), 2, 0.5))
    rect(R, B((560, 1890, 880, 1930)), hexc("#3A3A50"))
    # ground + path
    shape(R, sc([(0, 1900), (1440, 1900), (1440, 2560), (0, 2560)]), hexc("#0A0E1E"), smooth=False)
    shape(R, sc([(640, 1930), (800, 1930), (1100, 2560), (300, 2560)]), hexc("#1A1E30"), smooth=False)
    L = layer(R.size)
    if car:
        # van parked
        shape(L, sc([(820, 2080), (860, 1960), (1000, 1920), (1340, 1920), (1400, 2000), (1420, 2180), (840, 2190)]), hexc("#2A3050"))
        shape(L, sc([(880, 1985), (1000, 1950), (1150, 1950), (1150, 2040), (870, 2050)]), hexc("#0A0E1A"))
        shape(L, sc([(1170, 1950), (1330, 1950), (1370, 2030), (1170, 2040)]), hexc("#0A0E1A"))
        for x in (930, 1310):
            ellipse(L, B((x - 55, 2140, x + 55, 2250)), hexc("#05070E"))
    if people:
        for i, (nm, x) in enumerate([("irene", 560), ("sara", 680), ("dani", 820), ("hugo", 960), ("alex", 1080)]):
            person(L, nm, x, 1920 + (i % 2) * 20, 0.55, view="back", seated=False)
    R.alpha_composite(L)
    R = texture(R, 0.07, 51)
    return downsample(R, S)

# ------------------------------------------------------------------ salón (wide)
SEATS = [("dani", 300, 1300, 0.9, 1), ("irene", 560, 1180, 0.85, 0), ("alex", 760, 1170, 0.85, 0), ("sara", 960, 1190, 0.85, 0), ("hugo", 1180, 1310, 0.9, -1)]

def salon(phones=False, alex_phone_down=True, missing=None):
    w, h = 1440 * S, 2560 * S
    R = vgrad((w, h), hexc("#1A1428"), hexc("#0E0C1A"))
    # wooden beams + stone wall
    for x in range(0, 1440, 260):
        rect(R, B((x, 0, x + 50, 900)), hexc("#22182A"))
    rect(R, B((0, 300, 1440, 340)), hexc("#2A1E2E"))
    rng = np.random.default_rng(8)
    for i in range(70):
        x, y = rng.uniform(0, 1400), rng.uniform(380, 1100)
        rect(R, B((x, y, x + rng.uniform(60, 120), y + 40)), hexc("#241C30"), radius=10 * S, opacity=0.8)
    # fireplace (left back)
    rect(R, B((60, 620, 420, 1100)), hexc("#2E2234"))
    rect(R, B((120, 760, 360, 1100)), hexc("#0A0608"))
    for i, (x, hgt, c) in enumerate([(170, 200, "#E0602A"), (230, 260, "#F0A040"), (290, 190, "#D84A28")]):
        shape(R, sc([(x - 40, 1090), (x, 1090 - hgt), (x + 40, 1090)]), hexc(c))
    R.alpha_composite(radial(R.size, (240 * S, 980 * S), (700 * S, 600 * S), (240, 120, 60), 1.8, 0.45))
    # window (right back) with night
    rect(R, B((1080, 520, 1360, 900)), hexc("#2A1E2E"))
    rect(R, B((1100, 540, 1340, 880)), hexc("#0C1636"))
    ellipse(R, B((1250, 580, 1300, 630)), hexc("#C8D8FF"), opacity=0.6)
    # floor
    shape(R, sc([(0, 1700), (1440, 1700), (1440, 2560), (0, 2560)]), hexc("#1C1420"), smooth=False)
    for y in range(1760, 2560, 90):
        stroke(R, sc([(0, y), (1440, y)]), hexc("#140E18"), 4 * S, smooth=False)
    L = layer(R.size)
    for nm, x, y, u, look in SEATS:
        if missing and nm in missing:
            continue
        ph = phones and not (nm == "alex")
        person(L, nm, x, y, u, phone=ph, look=look)
    # table (in front of seated people)
    shape(L, sc([(120, 1520), (1320, 1520), (1400, 1760), (40, 1760)]), hexc("#5A3A2A"), smooth=False)
    shape(L, sc([(40, 1760), (1400, 1760), (1400, 1800), (40, 1800)]), hexc("#3A2418"), smooth=False)
    for x in (100, 1340):
        rect(L, B((x, 1800, x + 40, 2200)), hexc("#2A1A12"))
    # cards on the table + candle
    for i in range(14):
        x, y = rng.uniform(300, 1100), rng.uniform(1560, 1720)
        a = rng.uniform(-0.6, 0.6)
        cw, ch = 50, 72
        pts = [(x + np.cos(a) * dx - np.sin(a) * dy, y + np.sin(a) * dx * 0.5 + np.cos(a) * dy * 0.5) for dx, dy in ((-cw / 2, -ch / 2), (cw / 2, -ch / 2), (cw / 2, ch / 2), (-cw / 2, ch / 2))]
        shape(L, sc(pts), hexc("#E8E4DA") if i % 3 else hexc("#B02A34"), smooth=False)
    rect(L, B((700, 1540, 730, 1610)), hexc("#E8E0D0"))
    ellipse(L, B((705, 1515, 725, 1545)), hexc("#FFD080"))
    if alex_phone_down:
        shape(L, sc([(730, 1640), (830, 1630), (840, 1700), (735, 1712)]), hexc("#0C0E16"), smooth=False)
    R.alpha_composite(L)
    R.alpha_composite(radial(R.size, (715 * S, 1530 * S), (500 * S, 400 * S), (255, 190, 110), 1.8, 0.35))
    if phones:
        for nm, x, y, u, look in SEATS:
            if nm != "alex" and not (missing and nm in missing):
                R = glow_at(R, x, y + 120 * u, 260, 0.45)
    R = texture(R, 0.07, 52)
    return downsample(R, S)

# ------------------------------------------------------------------ dinner table top-down
def dinner(plates=5):
    w, h = 1440 * S, 2560 * S
    R = Image.new("RGBA", (w, h), hexc("#0C0A14"))
    # table
    rect(R, B((240, 300, 1200, 2260)), hexc("#5A3A2A"), radius=30 * S)
    for x in range(260, 1200, 70):
        stroke(R, sc([(x, 310), (x, 2250)]), hexc("#4A2E22"), 4 * S, smooth=False, opacity=0.8)
    rect(R, B((620, 300, 820, 2260)), hexc("#7A2A30"), opacity=0.8)  # runner
    pos = [(420, 620), (1020, 620), (420, 1280), (1020, 1280), (420, 1940), (1020, 1940)][:plates]
    if plates == 5:
        pos = [(420, 620), (1020, 620), (420, 1280), (1020, 1280), (420, 1940)]
    for (x, y) in pos:
        ellipse(R, B((x - 170, y - 170, x + 170, y + 170)), hexc("#D8DCE6"))
        ellipse(R, B((x - 125, y - 125, x + 125, y + 125)), hexc("#C2C8D4"))
        stroke(R, sc([(x - 230 if x < 720 else x + 230, y - 120), (x - 230 if x < 720 else x + 230, y + 120)]), hexc("#B8BCC8"), 14 * S, smooth=False)
        ellipse(R, B((x + (130 if x < 720 else -200), y - 280, x + (200 if x < 720 else -130), y - 210)), hexc("#9AB0D0"), opacity=0.5)
    # candles + bread
    for y in (900, 1600):
        ellipse(R, B((690, y - 30, 750, y + 30)), hexc("#E8E0D0"))
        R.alpha_composite(radial(R.size, (720 * S, y * S), 360 * S, (255, 190, 110), 2, 0.45))
    ellipse(R, B((660, 1180, 780, 1380)), hexc("#C89A5A"))
    R = texture(R, 0.06, 53)
    return downsample(R, S)

# ------------------------------------------------------------------ kitchen
def kitchen(duo=True):
    w, h = 1440 * S, 2560 * S
    R = vgrad((w, h), hexc("#0A1022"), hexc("#06080F"))
    # tiles + counter + window
    for y in range(700, 1400, 80):
        for x in range(0, 1440, 80):
            rect(R, B((x + 3, y + 3, x + 77, y + 77)), hexc("#0E1630"), opacity=0.8)
    rect(R, B((520, 380, 920, 820)), hexc("#1A2244"))
    rect(R, B((540, 400, 900, 800)), hexc("#0E1A40"))
    ellipse(R, B((780, 450, 830, 500)), hexc("#C8D8FF"), opacity=0.6)
    stroke(R, sc([(720, 400), (720, 800)]), hexc("#1A2244"), 10 * S, smooth=False)
    shape(R, sc([(0, 1400), (1440, 1400), (1440, 1460), (0, 1460)]), hexc("#3A3040"), smooth=False)
    rect(R, B((0, 1460, 1440, 2000)), hexc("#1E1828"))
    for x in range(0, 1440, 360):
        rect(R, B((x + 20, 1500, x + 340, 1960)), hexc("#241C30"), radius=8 * S)
    # sink + tap + water
    rect(R, B((560, 1380, 880, 1420)), hexc("#8A92A8"))
    stroke(R, sc([(720, 1380), (720, 1200), (800, 1180), (810, 1220)]), hexc("#9AA2B8"), 22 * S)
    rect(R, B((802, 1222, 818, 1390)), hexc("#B8D8FF"), opacity=0.8)
    R.alpha_composite(radial(R.size, (810 * S, 1390 * S), (60 * S, 20 * S), (200, 230, 255), 2, 0.6))
    # fridge
    rect(R, B((1080, 760, 1380, 1990)), hexc("#2A3044"), radius=14 * S)
    stroke(R, sc([(1110, 1100), (1110, 1300)]), hexc("#5A6280"), 8 * S, smooth=False)
    # floor
    shape(R, sc([(0, 2000), (1440, 2000), (1440, 2560), (0, 2560)]), hexc("#14101C"), smooth=False)
    # flashlight beam towards the sink
    beam = layer(R.size)
    shape(beam, sc([(560, 2560), (900, 2560), (1000, 1300), (560, 1200)]), (255, 240, 200, 255), blur=40 * S, opacity=0.22, smooth=False)
    R.alpha_composite(beam)
    R.alpha_composite(radial(R.size, (780 * S, 1330 * S), (340 * S, 240 * S), (255, 240, 200), 1.8, 0.5))
    L = layer(R.size)
    if duo:
        person(L, "dani", 470, 1850, 1.3, view="back", seated=False)
        person(L, "hugo", 1000, 1870, 1.3, view="back", seated=False)
    R.alpha_composite(L)
    R = texture(R, 0.07, 54)
    return downsample(R, S)

# ------------------------------------------------------------------ phone face-down macro
def phone_down():
    w, h = 1300 * S, 2312 * S
    R = Image.new("RGBA", (w, h), hexc("#4A3020"))
    for x in range(0, 1300, 90):
        stroke(R, sc([(x, 0), (x + 30, 2312)]), hexc("#3A2418"), 5 * S, smooth=False, opacity=0.7)
    rng = np.random.default_rng(3)
    for i in range(10):
        x, y = rng.uniform(100, 1200), rng.uniform(150, 2200)
        if 350 < x < 950 and 700 < y < 1700:
            continue
        a = rng.uniform(-0.8, 0.8)
        cw, ch = 220, 320
        pts = [(x + np.cos(a) * dx - np.sin(a) * dy, y + np.sin(a) * dx + np.cos(a) * dy) for dx, dy in ((-cw / 2, -ch / 2), (cw / 2, -ch / 2), (cw / 2, ch / 2), (-cw / 2, ch / 2))]
        shape(R, sc(pts), hexc("#E8E4DA"), smooth=False)
        d = ImageDraw.Draw(R)
        from PIL import ImageFont
        fsu = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 90 * S)
        d.text(((x - 60) * S, (y - 120) * S), "\u2660" if i % 2 else "\u2665", font=fsu, fill=(30, 30, 40) if i % 2 else (176, 42, 52))
    rect(R, B((470, 740, 870, 1640)), (0, 0, 0, 255), blur=30 * S, opacity=0.7)
    rect(R, B((440, 700, 840, 1600)), hexc("#14161E"), radius=60 * S)
    rect(R, B((480, 740, 640, 900)), hexc("#0A0B10"), radius=30 * S)
    for (x, y) in ((530, 790), (590, 850)):
        ellipse(R, B((x - 30, y - 30, x + 30, y + 30)), hexc("#22252F"))
    R.alpha_composite(radial(R.size, (650 * S, 300 * S), (900 * S, 700 * S), (255, 190, 110), 1.8, 0.35))
    R = texture(R, 0.06, 55)
    return downsample(R, S)

# ------------------------------------------------------------------ van interior / rear-view mirror
def mirror(state="shadow"):
    """Rear-view mirror close-up. state: shadow|belt|full"""
    w, h = 1300 * S, 2312 * S
    R = vgrad((w, h), hexc("#060A18"), hexc("#0A1020"))
    # windshield: dark road + headlights cone
    shape(R, sc([(0, 1400), (1300, 1400), (1300, 2312), (0, 2312)]), hexc("#0A0E1A"), smooth=False)
    shape(R, sc([(560, 1400), (740, 1400), (1300, 2312), (0, 2312)]), hexc("#2A3050"), blur=20 * S, opacity=0.5, smooth=False)
    for y in range(1500, 2312, 180):
        rect(R, B((640, y, 660, y + 80)), hexc("#C8C8A0"), opacity=0.5)
    for x in (200, 1100):
        for k in range(3):
            shape(R, sc([(x - 60 + k * 10, 1400 - k * 90), (x, 1260 - k * 90), (x + 60 - k * 10, 1400 - k * 90)]), hexc("#04060E"), smooth=False)
    # mirror body
    mx0, my0, mx1, my1 = 120, 520, 1180, 1000
    stroke(R, sc([(650, 0), (650, 520)]), hexc("#1A1C24"), 40 * S, smooth=False)
    rect(R, B((mx0 - 20, my0 - 20, mx1 + 20, my1 + 20)), hexc("#14161E"), radius=60 * S)
    # reflection: back seats
    rw, rh = mx1 - mx0, my1 - my0
    ref = Image.new("RGBA", (rw * S, rh * S), hexc("#141A2C"))
    rS = layer(ref.size)
    # seat backs
    for i, x in enumerate((180, 530, 880)):
        rect(rS, (int((x - 150) * S), int(150 * S), int((x + 150) * S), int(rh * S)), hexc("#2A2E3E"), radius=40 * S)
        rect(rS, (int((x - 60) * S), int(70 * S), int((x + 60) * S), int(170 * S)), hexc("#2A2E3E"), radius=20 * S)
    # passengers (Dani left, Hugo right) small
    def pp(L_, name, x, y, u):
        tmp = layer(L_.size)
        global S
        person(tmp, name, x, y, u, look=0)
        L_.alpha_composite(tmp)
    pp(rS, "dani", 180, 230, 0.9)
    pp(rS, "hugo", 880, 230, 0.9)
    if state == "shadow":
        sh = layer(rS.size)
        person(sh, "alex", 530, 240, 0.95, view="front")
        a = np.asarray(sh).copy()
        a[..., :3] = (6, 6, 12)
        a[..., 3] = (a[..., 3] * 0.92).astype(np.uint8)
        rS.alpha_composite(Image.fromarray(a, "RGBA").filter(ImageFilter.GaussianBlur(6 * S)))
    if state in ("belt", "shadow"):
        # seatbelt across the middle seat, buckled
        stroke(rS, [((530 - 110) * S, 180 * S), ((530 + 30) * S, 330 * S), ((530 + 120) * S, 470 * S)], hexc("#08090C"), 26 * S)
        rect(rS, (int((530 + 100) * S), int(440 * S), int((530 + 150) * S), int(480 * S)), hexc("#8A8E98"))
    ref.alpha_composite(rS)
    ref = add_light(ref, radial(ref.size, (rw * S / 2, rh * S), (rw * S, rh * S), (120, 160, 220), 1.6, 0.35), "screen")
    m_ = mask(R.size)
    ImageDraw.Draw(m_).rounded_rectangle(B((mx0, my0, mx1, my1)), radius=50 * S, fill=255)
    big = layer(R.size)
    big.alpha_composite(ref, (mx0 * S, my0 * S))
    big.putalpha(ImageChops.multiply(big.getchannel("A"), m_))
    R.alpha_composite(big)
    shape(R, sc([(mx0 + 40, my0), (mx0 + 300, my0), (mx0 + 120, my1), (mx0, my1)]), (255, 255, 255, 255), opacity=0.05, smooth=False)
    # dashboard glow at bottom
    rect(R, B((0, 2150, 1300, 2312)), hexc("#0A0C14"))
    R.alpha_composite(radial(R.size, (300 * S, 2250 * S), (500 * S, 200 * S), (80, 200, 220), 1.6, 0.4))
    R = texture(R, 0.06, 56)
    return downsample(R, S)

def car_bg():
    """Interior background behind the driver close-up (dark, dashboard glow, side window)."""
    w, h = 1200, 2134
    R = vgrad((w, h), hexc("#060A16"), hexc("#0A0E1C"))
    shape(R, [(0, 200), (700, 150), (760, 900), (0, 1000)], hexc("#0E1630"), smooth=False)
    shape(R, [(40, 260), (660, 220), (700, 850), (40, 930)], hexc("#121E44"), smooth=False)
    for x, y in ((150, 600), (420, 520)):
        shape(R, [(x - 60, y + 300), (x, y), (x + 60, y + 300)], hexc("#060A18"), smooth=False)
    stroke(R, [(800, 0), (1200, 600)], hexc("#141820"), 60, smooth=False)
    R.alpha_composite(radial(R.size, (600, 2100), (900, 600), (80, 200, 220), 1.6, 0.35))
    return R.filter(ImageFilter.GaussianBlur(14))

# ------------------------------------------------------------------ WhatsApp-like group chat
GCOL = {"Irene": (200, 150, 255), "Dani": (110, 220, 150), "Sara": (90, 210, 220), "Hugo": (255, 180, 90), "Álex": (255, 120, 150), "?": (255, 80, 90)}

def screen_group(msgs, prog, typing=None, time="3:00", red_last=False):
    """msgs: list of (sender, text, own_bool). prog: visible messages (float)."""
    from ui import SW, SH, status_bar
    im = Image.new("RGBA", (SW, SH), hexc("#0B1124"))
    d = ImageDraw.Draw(im)
    for yy in range(200, SH, 90):
        for xx in range((yy // 90) % 2 * 45, SW, 90):
            d.ellipse((xx, yy, xx + 6, yy + 6), fill=(18, 26, 52))
    d.rectangle((0, 0, SW, 200), fill=(16, 24, 48))
    status_bar(d, SW, time, True)
    d.line((44, 140, 30, 125, 44, 110), fill=(120, 170, 255), width=6, joint="curve")
    d.ellipse((76, 92, 146, 162), fill=(60, 120, 90))
    d.polygon([(111, 106), (88, 128), (134, 128)], fill=(240, 240, 240))
    d.rectangle((94, 128, 128, 150), fill=(240, 240, 240))
    d.rectangle((106, 136, 116, 150), fill=(60, 120, 90))
    d.text((166, 92), "Casa Rural", font=font(36, "SemiBold"), fill=(240, 244, 252))
    d.text((166, 138), "Irene, Dani, Sara, Hugo, Álex", font=font(24, "Regular"), fill=(160, 170, 195))
    nvis = int(np.ceil(prog))
    items = msgs[:nvis]
    bubbles = []
    for i, (snd, txt, own) in enumerate(items):
        f = font(36, "Regular")
        bb = d.textbbox((0, 0), txt, font=f)
        sw_ = d.textbbox((0, 0), snd, font=font(26, "SemiBold"))[2]
        bw = max(bb[2] - bb[0] + 120, sw_ + 60, 200)
        bh = 128 if not own else 96
        bubbles.append((snd, txt, own, bw, bh))
    if typing:
        bubbles.append((typing, "…", False, 160, 128))
    y = SH - 170
    for i in range(len(bubbles) - 1, -1, -1):
        snd, txt, own, bw, bh = bubbles[i]
        y -= bh + 20
        if y < 210:
            break
        p = 1.0
        if i == nvis - 1 and prog < nvis and not (typing and i == len(bubbles) - 1):
            p = prog - (nvis - 1)
        e = 1 - (1 - max(0, min(1, p))) ** 3
        col = (36, 48, 82, 255) if not own else (32, 84, 66, 255)
        if red_last and i == len(items) - 1:
            col = (120, 22, 36, 255)
        b = layer((bw + 4, bh + 4))
        bd = ImageDraw.Draw(b)
        bd.rounded_rectangle((0, 0, bw, bh), radius=30, fill=col)
        ty = 18
        if not own:
            bd.text((28, 12), snd, font=font(26, "SemiBold"), fill=GCOL.get(snd, (255, 90, 100)) + (255,))
            ty = 50
        if txt == "…":
            for k in range(3):
                bd.ellipse((30 + k * 28, ty + 16, 46 + k * 28, ty + 32), fill=(200, 205, 220))
        else:
            bd.text((28, ty), txt, font=font(36, "Regular"), fill=(238, 241, 250))
            bd.text((bw - 76, bh - 30), time, font=font(18, "Regular"), fill=(150, 160, 190))
        sc_ = 0.6 + 0.4 * e
        b2 = b.resize((max(1, int(b.width * sc_)), max(1, int(b.height * sc_))), Image.BICUBIC)
        b2.putalpha(b2.getchannel("A").point(lambda v: int(v * e)))
        x = 30 if not own else SW - 30 - b2.width
        im.alpha_composite(b2, (x, int(y + (1 - sc_) * bh)))
    d.rectangle((0, SH - 130, SW, SH), fill=(16, 24, 48))
    d.rounded_rectangle((30, SH - 110, SW - 120, SH - 40), radius=35, fill=(32, 42, 72))
    d.text((64, SH - 95), "Mensaje", font=font(32, "Regular"), fill=(120, 130, 160))
    d.ellipse((SW - 100, SH - 112, SW - 28, SH - 40), fill=(60, 160, 110))
    return im

if __name__ == "__main__" and len(__import__("sys").argv) > 1:
    phone_down().convert("RGB").save(A + "phone_down.png")
elif __name__ == "__main__":
    exterior().convert("RGB").save(A + "ext.png")
    exterior(car=True, people=True).convert("RGB").save(A + "ext_car.png")
    salon(False).convert("RGB").save(A + "salon.png")
    salon(True).convert("RGB").save(A + "salon_phones.png")
    dinner(5).convert("RGB").save(A + "dinner5.png")
    dinner(6).convert("RGB").save(A + "dinner6.png")
    kitchen(True).convert("RGB").save(A + "kitchen_duo.png")
    kitchen(False).convert("RGB").save(A + "kitchen.png")
    phone_down().convert("RGB").save(A + "phone_down.png")
    mirror("shadow").convert("RGB").save(A + "mirror_shadow.png")
    mirror("belt").convert("RGB").save(A + "mirror_belt.png")
    car_bg().convert("RGB").save(A + "car_bg.png")

"""Art for 'La vecina del 4ºB'."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import *

A = "__PROJ__/assets/"
S = 2

def sc(pts, dx=0, dy=0):
    return [((x + dx) * S, (y + dy) * S) for x, y in pts]

def B(b):
    return [v * S for v in b]

RED = hexc("#B01E2C")
AUB = hexc("#4A1F1A")

# ------------------------------------------------------------------ figures
def figure_back(L, cx, top, h, coat=RED, hair=AUB, scale_shade=1.0):
    """Standing woman seen from behind, long hair, red coat. h = height (logical)."""
    u = h / 1000.0
    def P(x, y):
        return (cx + x * u, top + y * u)
    # legs
    for dx in (-45, 25):
        shape(L, sc([P(dx, 760), P(dx + 22, 760), P(dx + 20, 990), P(dx - 4, 990)]), hexc("#14182A"), smooth=False)
    # coat
    shape(L, sc([P(-95, 200), P(-130, 330), P(-150, 560), P(-160, 780), P(160, 780), P(150, 560), P(130, 330), P(95, 200), P(0, 175)]), coat)
    dark = tuple(int(c * 0.55) for c in coat[:3]) + (255,)
    shape(L, sc([P(-150, 560), P(-160, 780), P(-60, 780), P(-80, 560)]), dark, blur=6 * S * u, opacity=0.6)
    stroke(L, sc([P(0, 330), P(4, 780)]), dark, 6 * S * u, opacity=0.7)
    # arms
    shape(L, sc([P(-110, 220), P(-160, 300), P(-185, 560), P(-150, 570), P(-120, 330)]), coat)
    shape(L, sc([P(110, 220), P(160, 300), P(185, 560), P(150, 570), P(120, 330)]), coat)
    # head + hair from behind
    shape(L, sc([P(-70, 40), P(0, 0), P(70, 40), P(85, 150), P(95, 300), P(60, 360), P(-60, 360), P(-95, 300), P(-85, 150)]), hair)
    stroke(L, sc([P(-30, 60), P(-40, 200), P(-35, 330)]), hexc("#7A3A2E"), 5 * S * u, opacity=0.5)
    stroke(L, sc([P(25, 70), P(35, 220), P(30, 340)]), hexc("#7A3A2E"), 5 * S * u, opacity=0.5)

def figure_pj_back(L, cx, top, h):
    """Marta in pajamas seen from behind."""
    figure_back(L, cx, top, h, coat=hexc("#3A5674"))

# ------------------------------------------------------------------ apartment entrance (hall)
def hall(coat=True, marta=None, screen_on=False):
    """Marta's entrance hall: front door with peephole, videoportero, coat rack. 1440x2560.
    marta: None | 'at_screen' (standing in front of the videoportero, from behind)."""
    w, h = 1440 * S, 2560 * S
    R = vgrad((w, h), hexc("#0C1330"), hexc("#0A1028"))
    # floor
    shape(R, sc([(0, 1900), (1440, 1900), (1440, 2560), (0, 2560)]), hexc("#0E1428"), smooth=False)
    for i in range(-10, 14):
        stroke(R, sc([(720 + i * 70, 1900), (720 + i * 170, 2560)]), hexc("#080C1C"), 3 * S, smooth=False, opacity=0.7)
    rect(R, B((0, 1880, 1440, 1910)), hexc("#161E40"))
    # wainscot line
    stroke(R, sc([(0, 1300), (1440, 1300)]), hexc("#141B3A"), 6 * S, smooth=False)
    # front door (left-centre)
    dx0, dx1, dy0 = 160, 700, 620
    rect(R, B((dx0 - 40, dy0 - 40, dx1 + 40, 1900)), hexc("#1C2450"))
    rect(R, B((dx0, dy0, dx1, 1900)), hexc("#2A1E2E"))
    for (y0, y1) in ((680, 1180), (1260, 1840)):
        rect(R, B((dx0 + 50, y0, dx1 - 50, y1)), hexc("#22182A"), radius=6 * S)
        stroke(R, sc([(dx0 + 50, y0), (dx1 - 50, y0)]), hexc("#3A2C40"), 3 * S, smooth=False)
    ellipse(R, B(((dx0 + dx1) / 2 - 16, 900, (dx0 + dx1) / 2 + 16, 932)), hexc("#C8B070"))  # peephole
    ellipse(R, B(((dx0 + dx1) / 2 - 8, 908, (dx0 + dx1) / 2 + 8, 924)), hexc("#0A0A10"))
    rect(R, B((dx1 - 110, 1250, dx1 - 70, 1330)), hexc("#B8A060"), radius=8 * S)
    ellipse(R, B((dx1 - 115, 1200, dx1 - 65, 1250)), hexc("#B8A060"))
    # light under the door
    rect(R, B((dx0, 1888, dx1, 1900)), hexc("#3A4A80"), opacity=0.8)
    # videoportero panel (right of door)
    vx0, vy0, vx1, vy1 = 860, 900, 1120, 1280
    rect(R, B((vx0 + 10, vy0 + 14, vx1 + 10, vy1 + 14)), (0, 0, 0, 255), blur=12 * S, opacity=0.6)
    rect(R, B((vx0, vy0, vx1, vy1)), hexc("#C8CEDA"), radius=18 * S)
    rect(R, B((vx0 + 24, vy0 + 30, vx1 - 24, vy0 + 220)), hexc("#05070C") if not screen_on else hexc("#8090A0"), radius=8 * S)
    for i, x in enumerate((vx0 + 60, vx0 + 130, vx0 + 200)):
        ellipse(R, B((x - 20, vy0 + 270, x + 20, vy0 + 310)), hexc("#8A93A8"))
    ellipse(R, B((vx1 - 40, vy0 + 330, vx1 - 28, vy0 + 342)), hexc("#5CFF9A"))
    # coat rack (right)
    rx = 1280
    rect(R, B((rx - 8, 700, rx + 8, 1890)), hexc("#3A2C2A"))
    ellipse(R, B((rx - 80, 1870, rx + 80, 1910)), hexc("#2A201E"))
    for a in (-1, 1):
        stroke(R, sc([(rx, 760), (rx + 70 * a, 720), (rx + 90 * a, 735)]), hexc("#3A2C2A"), 10 * S)
    if coat:
        shape(R, sc([(rx + 60, 735), (rx + 120, 760), (rx + 150, 1000), (rx + 160, 1300), (rx + 40, 1310), (rx + 30, 1000), (rx + 45, 760)]), RED)
        stroke(R, sc([(rx + 90, 800), (rx + 100, 1290)]), hexc("#6E0F18"), 6 * S, opacity=0.7)
    # scarf + umbrella on the other hook
    shape(R, sc([(rx - 70, 735), (rx - 120, 760), (rx - 110, 1100), (rx - 80, 1100), (rx - 70, 800)]), hexc("#3E4A7A"))
    # small console table + keys bowl
    rect(R, B((780, 1500, 1160, 1530)), hexc("#2A2F55"))
    for x in (800, 1130):
        rect(R, B((x, 1530, x + 14, 1890)), hexc("#1E2346"))
    ellipse(R, B((900, 1470, 1000, 1505)), hexc("#5A4C7A"))
    # framed mirror
    rect(R, B((840, 380, 1120, 760)), hexc("#3A3050"), radius=8 * S)
    rect(R, B((858, 398, 1102, 742)), hexc("#16204A"))
    shape(R, sc([(870, 420), (960, 420), (880, 720), (870, 720)]), hexc("#6A84C8"), opacity=0.12, smooth=False)
    L = layer(R.size)
    if marta == "at_screen":
        figure_back(L, 990, 900, 1000, coat=hexc("#3A5674"))
    R.alpha_composite(L)
    # light from the screen
    if screen_on:
        R = add_light(R, radial(R.size, (990 * S, 1000 * S), (700 * S, 800 * S), (150, 200, 240), 1.7, 0.55), "screen")
    # moonlight from a side window (right edge)
    shape(R, sc([(1440, 200), (1440, 1100), (1100, 1900), (1300, 1900)]), hexc("#4A6AC0"), blur=40 * S, opacity=0.10, smooth=False)
    R = texture(R, 0.07, 31)
    return downsample(R, S)

HALL_SCREEN = (884, 930, 1096, 1120)  # logical rect of the videoportero screen in hall canvas

# ------------------------------------------------------------------ videoportero close-up device
def device(screen_img=None):
    """Close-up of the videoportero on the wall; 1300x2312 canvas. Returns (image, screen_rect)."""
    W_, H_ = 1300, 2312
    R = vgrad((W_, H_), hexc("#121A3A"), hexc("#0A1028"))
    x0, y0, x1, y1 = 170, 560, 1130, 1800
    rect(R, (x0 + 26, y0 + 40, x1 + 26, y1 + 40), (0, 0, 0, 255), blur=40, opacity=0.7)
    rect(R, (x0, y0, x1, y1), hexc("#C9CFDB"), radius=50)
    rect(R, (x0 + 8, y0 + 8, x1 - 8, y1 - 8), hexc("#D9DEE8"), radius=46)
    sr = (x0 + 70, y0 + 90, x1 - 70, y0 + 90 + int((x1 - x0 - 140) * 0.75))
    rect(R, (sr[0] - 14, sr[1] - 14, sr[2] + 14, sr[3] + 14), hexc("#1A1E28"), radius=20)
    rect(R, sr, hexc("#030407"))
    by = sr[3] + 150
    for i, (x, lab) in enumerate(((x0 + 210, "🔔"), ((x0 + x1) / 2, "key"), (x1 - 210, "mic"))):
        ellipse(R, (x - 80, by - 80, x + 80, by + 80), hexc("#AEB6C6"))
        ellipse(R, (x - 66, by - 66, x + 66, by + 66), hexc("#C2C9D6"))
    d = ImageDraw.Draw(R)
    # icons: door key, bell, phone
    d.rounded_rectangle((x0 + 190, by - 30, x0 + 230, by + 30), radius=8, outline=(80, 88, 110), width=8)
    d.ellipse(((x0 + x1) / 2 - 26, by - 40, (x0 + x1) / 2 + 26, by + 12), outline=(80, 88, 110), width=8)
    d.line(((x0 + x1) / 2, by + 10, (x0 + x1) / 2, by + 48), fill=(80, 88, 110), width=8)
    d.arc((x1 - 250, by - 40, x1 - 170, by + 40), 200, 340, fill=(80, 88, 110), width=10)
    ellipse(R, (x1 - 90, y1 - 120, x1 - 66, y1 - 96), hexc("#5CFF9A"))
    d.text((x0 + 60, y1 - 130), "4ºB", font=font(52, "Bold"), fill=(120, 128, 150))
    R = texture(R, 0.05, 32)
    return R, sr

# ------------------------------------------------------------------ camera feeds (colour, later filtered)
def feed_portal(who=None):
    """Building entrance seen by the street camera. 1200x900. who: None|'back'|'turn'."""
    w, h = 1200 * S, 900 * S
    R = vgrad((w, h), hexc("#1A2440"), hexc("#0E1424"))
    # building facade
    shape(R, sc([(0, 0), (1200, 0), (1200, 640), (0, 640)]), hexc("#2A3048"), smooth=False)
    for y in range(40, 640, 60):
        stroke(R, sc([(0, y), (1200, y)]), hexc("#22283E"), 3 * S, smooth=False)
    # glass door with frame
    rect(R, B((360, 120, 840, 660)), hexc("#3A4058"))
    rect(R, B((385, 145, 815, 660)), hexc("#0A0E1A"))
    rect(R, B((596, 145, 604, 660)), hexc("#3A4058"))
    shape(R, sc([(400, 150), (520, 150), (420, 650), (400, 650)]), hexc("#8090B0"), opacity=0.08, smooth=False)
    # inside lobby light + mailboxes
    rect(R, B((420, 360, 560, 520)), hexc("#3A3A40"))
    for i in range(4):
        for j in range(3):
            rect(R, B((428 + i * 33, 370 + j * 48, 456 + i * 33, 410 + j * 48)), hexc("#55565E"))
    R.alpha_composite(radial(R.size, (600 * S, 160 * S), (300 * S, 200 * S), (200, 200, 170), 2, 0.35))
    # intercom panel at right of door
    rect(R, B((880, 300, 990, 520)), hexc("#8A8E98"), radius=8 * S)
    for j in range(6):
        rect(R, B((898, 330 + j * 28, 972, 350 + j * 28)), hexc("#5A5E68"), radius=3 * S)
    rect(R, B((898, 330 + 3 * 28, 972, 350 + 3 * 28)), hexc("#D8E0A0"), radius=3 * S)  # 4ºB lit
    # sidewalk + step + puddles
    shape(R, sc([(0, 640), (1200, 640), (1200, 900), (0, 900)]), hexc("#1C2236"), smooth=False)
    rect(R, B((300, 640, 900, 680)), hexc("#30364C"))
    ellipse(R, B((150, 760, 520, 820)), hexc("#3A4462"), opacity=0.6)
    # street lamp light from the left
    R = add_light(R, radial(R.size, (100 * S, 300 * S), (700 * S, 800 * S), (255, 220, 160), 1.6, 0.35), "screen")
    L = layer(R.size)
    if who in ("back", "turn"):
        figure_back(L, 760, 200, 560)
    R.alpha_composite(L)
    R = texture(R, 0.06, 41)
    return downsample(R, S)

def feed_landing(empty=False):
    """Landing outside the door seen through the peephole (colour, unwarped). 1200x1200."""
    w, h = 1200 * S, 1200 * S
    R = vgrad((w, h), hexc("#2A2A30"), hexc("#14141A"))
    # back wall, elevator door, stairs rail, wall lamp
    rect(R, B((0, 0, 1200, 820)), hexc("#3A3630"))
    rect(R, B((380, 160, 820, 820)), hexc("#5A5C60"))
    rect(R, B((596, 160, 604, 820)), hexc("#2A2C30"))
    rect(R, B((850, 300, 900, 360)), hexc("#202020"))
    ellipse(R, B((862, 318, 888, 344)), hexc("#E0A040"))
    shape(R, sc([(0, 820), (1200, 820), (1200, 1200), (0, 1200)]), hexc("#4A4038"), smooth=False)
    for x in range(0, 1200, 120):
        stroke(R, sc([(x, 820), (x - 80, 1200)]), hexc("#3A322C"), 4 * S, smooth=False)
    stroke(R, sc([(40, 500), (260, 640), (300, 1100)]), hexc("#1A1A1A"), 14 * S)
    R.alpha_composite(radial(R.size, (600 * S, 40 * S), (700 * S, 600 * S), (255, 220, 160), 1.8, 0.45))
    R = texture(R, 0.06, 43)
    return downsample(R, S)

def feed_salon():
    """Living room from a high corner camera: sofa, lamp, girl in pajamas from behind facing the videoportero. 1200x900."""
    w, h = 1200 * S, 900 * S
    R = vgrad((w, h), hexc("#20283E"), hexc("#141A2A"))
    shape(R, sc([(0, 560), (1200, 520), (1200, 900), (0, 900)]), hexc("#2A2A36"), smooth=False)
    # sofa
    rect(R, B((80, 470, 560, 640)), hexc("#5A5E68"), radius=30 * S)
    rect(R, B((60, 430, 120, 650)), hexc("#4E525C"), radius=20 * S)
    rect(R, B((520, 430, 580, 650)), hexc("#4E525C"), radius=20 * S)
    rect(R, B((110, 380, 530, 500)), hexc("#62666F"), radius=24 * S)
    # lamp
    rect(R, B((660, 230, 672, 560)), hexc("#2A2A2A"))
    shape(R, sc([(610, 170), (720, 170), (750, 250), (580, 250)]), hexc("#D8C8A0"), smooth=False)
    R = add_light(R, radial(R.size, (665 * S, 240 * S), (360 * S, 340 * S), (255, 220, 160), 1.8, 0.45), "screen")
    # videoportero on the far wall + doorway
    rect(R, B((960, 260, 1030, 360)), hexc("#C8CEDA"), radius=6 * S)
    rect(R, B((968, 270, 1022, 312)), hexc("#9AB0D0"))
    rect(R, B((800, 140, 920, 530)), hexc("#0A0C14"))
    # girl from behind, in front of the videoportero
    L = layer(R.size)
    figure_back(L, 995, 300, 420, coat=hexc("#3A5674"))
    R.alpha_composite(L)
    R = texture(R, 0.06, 44)
    return downsample(R, S)

def add_double_behind(img, progress=1.0, hand=0.0):
    """Adds the red-coat double standing behind the girl in the salon feed."""
    w, h = img.size
    big = img.resize((w * S, h * S), Image.BICUBIC).convert("RGBA")
    L = layer(big.size)
    figure_back(L, 820, 250, 470)
    if hand > 0:
        sx, sy = 820 + 80, 400
        ex, ey = sx + (960 - sx) * hand, sy + (372 - sy) * hand
        stroke(L, sc([(sx, sy), ((sx + ex) / 2, min(sy, ey) - 10 * hand), (ex, ey)]), RED, 30 * S)
        ellipse(L, B((ex - 6, ey - 18, ex + 30, ey + 14)), hexc("#C9C6D0"))
    a = L.getchannel("A").point(lambda v: int(v * progress))
    L.putalpha(a)
    big.alpha_composite(L)
    return big.resize((w, h), Image.LANCZOS)

# ------------------------------------------------------------------ CCTV filter
def cctv(img, out_size, fi, stamp="CAM 01  PORTAL", time_str="02:22:14", keep_red=True, warp=0.18, rec=True, noise=0.06):
    """Grey-blue CCTV look with selective red, barrel distortion, scanlines, overlay text."""
    im = img.convert("RGB").resize(out_size, Image.BILINEAR)
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gray = 0.3 * r + 0.59 * g + 0.11 * b
    out = np.stack([gray * 0.85, gray * 0.95, gray * 1.05], -1)
    if keep_red:
        redness = np.clip((r - np.maximum(g, b)) / 80.0, 0, 1)[..., None]
        out = out * (1 - redness) + a * np.array([1.15, 0.8, 0.8]) * redness
    H_, W_ = out.shape[:2]
    if warp:
        yy, xx = np.mgrid[0:H_, 0:W_].astype(np.float32)
        nx, ny = (xx - W_ / 2) / (W_ / 2), (yy - H_ / 2) / (H_ / 2)
        rr = nx * nx + ny * ny
        f = 1 + warp * rr
        sx = np.clip((nx / f * 0.97 + 1) * W_ / 2, 0, W_ - 1).astype(np.int32)
        sy = np.clip((ny / f * 0.97 + 1) * H_ / 2, 0, H_ - 1).astype(np.int32)
        out = out[sy, sx]
    rng = np.random.default_rng(fi)
    out = out + rng.normal(0, 255 * noise, out.shape[:2])[..., None]
    out = out * (1 - 0.12 * ((np.arange(H_) % 3) == 0))[:, None, None]
    yy, xx = np.mgrid[0:H_, 0:W_].astype(np.float32)
    vig = 1 - 0.45 * np.clip(np.sqrt(((xx - W_ / 2) / (W_ * 0.6)) ** 2 + ((yy - H_ / 2) / (H_ * 0.6)) ** 2) - 0.4, 0, 1)
    out = out * vig[..., None]
    o = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(o)
    fs = max(14, W_ // 26)
    f = font(fs, "SemiBold")
    d.text((W_ * 0.04, H_ * 0.04), stamp, font=f, fill=(230, 235, 240))
    d.text((W_ * 0.04, H_ * 0.92 - fs), "01/12/2026  " + time_str, font=f, fill=(230, 235, 240))
    if rec and (fi // 15) % 2 == 0:
        d.ellipse((W_ * 0.86, H_ * 0.045, W_ * 0.86 + fs * 0.8, H_ * 0.045 + fs * 0.8), fill=(230, 40, 50))
        d.text((W_ * 0.86 + fs, H_ * 0.04), "REC", font=f, fill=(230, 235, 240))
    return o

def peephole(img, out_size, fi, strength=0.55):
    """Fisheye + circular vignette (peephole)."""
    W_, H_ = out_size
    src = np.asarray(img.convert("RGB").resize((W_, W_), Image.BILINEAR)).astype(np.float32)
    yy, xx = np.mgrid[0:H_, 0:W_].astype(np.float32)
    cx, cy = W_ / 2, H_ / 2
    R0 = W_ * 0.47
    nx, ny = (xx - cx) / R0, (yy - cy) / R0
    rr = np.sqrt(nx * nx + ny * ny)
    k = np.where(rr < 1, np.sin(rr * np.pi / 2 * 0.95) / np.maximum(rr, 1e-4), 1)
    sx = np.clip((nx * k * strength + nx * (1 - strength)) * W_ / 2 + W_ / 2, 0, W_ - 1).astype(np.int32)
    sy = np.clip((ny * k * strength + ny * (1 - strength)) * W_ / 2 + W_ / 2, 0, W_ - 1).astype(np.int32)
    out = src[sy, sx]
    out = out * np.array([1.0, 0.95, 0.85])
    edge = np.clip((rr - 0.82) / 0.18, 0, 1)
    out = out * (1 - edge[..., None]) * (1 - 0.35 * rr[..., None] ** 2)
    out = out + np.random.default_rng(fi).normal(0, 6, out.shape[:2])[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

# ------------------------------------------------------------------ conserjería monitor UI
def log_screen(highlight=False):
    W_, H_ = 1000, 1500
    im = Image.new("RGBA", (W_, H_), hexc("#101624"))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W_, 120), fill=(24, 34, 60))
    d.text((40, 36), "Registro · Videoportero", font=font(48, "Bold"), fill=(235, 240, 250))
    d.text((40, 160), "Noche del 30/11", font=font(36, "Medium"), fill=(150, 160, 190))
    rows = [("02:22", "Portal", "4ºB"), ("02:22", "4ºB", "4ºB"), ("02:23", "4ºB", "4ºB"), ("02:24", "4ºB", "4ºB"), ("02:24", "4ºB", "4ºB")]
    d.text((40, 240), "Hora", font=font(34, "SemiBold"), fill=(150, 160, 190))
    d.text((300, 240), "Origen", font=font(34, "SemiBold"), fill=(150, 160, 190))
    d.text((620, 240), "Destino", font=font(34, "SemiBold"), fill=(150, 160, 190))
    y = 310
    for i, (t, o, de) in enumerate(rows):
        hl = highlight and i >= 1
        d.rounded_rectangle((24, y, W_ - 24, y + 110), radius=20, fill=(110, 20, 34) if hl else (30, 38, 62))
        d.text((50, y + 30), t, font=font(44, "SemiBold"), fill=(240, 244, 252))
        d.text((300, y + 30), o, font=font(44, "Bold" if hl else "SemiBold"), fill=(255, 150, 160) if hl else (240, 244, 252))
        d.text((620, y + 30), de, font=font(44, "SemiBold"), fill=(240, 244, 252))
        y += 130
    return im

def monitor_scene(screen, glow=0.5):
    """Concierge desk: monitor occupying most of frame + keyboard + hand. 1300x2312."""
    W_, H_ = 1300, 2312
    R = vgrad((W_, H_), hexc("#1A2238"), hexc("#0E1424"))
    # window light (cold morning) top-left
    shape(R, [(0, 0), (500, 0), (300, 700), (0, 800)], hexc("#7A90C0"), blur=80, opacity=0.18, smooth=False)
    mx0, my0, mx1, my1 = 110, 380, 1190, 1240
    rect(R, (mx0 + 20, my0 + 30, mx1 + 20, my1 + 30), (0, 0, 0, 255), blur=30, opacity=0.6)
    rect(R, (mx0, my0, mx1, my1), hexc("#0C0E14"), radius=24)
    sr = (mx0 + 30, my0 + 30, mx1 - 30, my1 - 60)
    scr = screen.convert("RGB").resize((sr[2] - sr[0], sr[3] - sr[1]), Image.BILINEAR)
    R.paste(scr, (sr[0], sr[1]))
    rect(R, (600, my1, 700, 1420), hexc("#1A1C24"))
    rect(R, (420, 1400, 880, 1440), hexc("#1A1C24"), radius=12)
    # desk
    shape(R, [(0, 1520), (1300, 1480), (1300, 2312), (0, 2312)], hexc("#3A2E2A"), smooth=False)
    shape(R, [(0, 1520), (1300, 1480), (1300, 1510), (0, 1550)], hexc("#5A4A42"), smooth=False)
    # keyboard + mug + papers
    shape(R, [(260, 1700), (980, 1680), (1010, 1860), (230, 1880)], hexc("#202330"), smooth=False)
    for r_ in range(4):
        for c_ in range(12):
            x = 280 + c_ * 58 + r_ * 6
            y = 1712 + r_ * 38
            rect(R, (x, y, x + 46, y + 28), hexc("#2E3244"), radius=4)
    ellipse(R, (1060, 1640, 1200, 1700), hexc("#7A2A30"))
    rect(R, (1060, 1560, 1200, 1670), hexc("#8A3038"))
    shape(R, [(60, 1640), (220, 1620), (240, 1760), (70, 1780)], hexc("#C8C4B8"), opacity=0.8, smooth=False)
    # conserje's hand on mouse
    ellipse(R, (1000, 1900, 1110, 2000), hexc("#2A2C34"))
    shape(R, [(1020, 1930), (1100, 1910), (1180, 2000), (1300, 2100), (1300, 2312), (1120, 2312), (1040, 2060)], hexc("#A88A7A"))
    shape(R, [(1110, 2100), (1300, 2060), (1300, 2312), (1150, 2312)], hexc("#2A3A5A"))
    R = add_light(R, radial(R.size, (650, 800), (900, 1100), (140, 170, 220), 1.6, glow), "screen")
    R = texture(R, 0.05, 45)
    return R

if __name__ == "__main__":
    import sys
    hall(coat=True).convert("RGB").save(A + "hall_coat.png")
    hall(coat=False).convert("RGB").save(A + "hall_nocoat.png")
    hall(coat=True, marta="at_screen", screen_on=True).convert("RGB").save(A + "hall_marta_coat.png")
    hall(coat=False, marta="at_screen", screen_on=True).convert("RGB").save(A + "hall_marta_nocoat.png")
    dv, sr = device()
    dv.convert("RGB").save(A + "device.png")
    print("device screen", sr)
    for k in (None, "back"):
        feed_portal(k).convert("RGB").save(A + f"feed_portal_{k}.png")
    feed_landing().convert("RGB").save(A + "feed_landing.png")
    feed_salon().convert("RGB").save(A + "feed_salon.png")

"""Shared sources/shots for 'La vecina del 4ºB'."""
import math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from engine import *
from shots import Shot
from prim import radial, add_light, ellipse, shape, stroke, layer, hexc, font, text_center
import vart

AS = "__PROJ__/assets/"
VT = json.load(open("__PROJ__/vo/vt.json"))
DUR = json.load(open("__PROJ__/vo/durs.json"))
from lines import T as LINES_T
WHITE = (255, 255, 255, 255); REDC = (240, 50, 70, 255)

_c = {}
def img(name):
    if name not in _c:
        _c[name] = Image.open(AS + name).convert("RGB")
    return _c[name]

def imga(name):
    k = "A:" + name
    if k not in _c:
        _c[k] = Image.open(AS + name).convert("RGBA")
    return _c[k]

# ---------------------------------------------------------------- close-ups over the hall background
def closeup_hall(who_expr, lit=0.45):
    k = "ch:" + who_expr
    if k in _c:
        return _c[k]
    bg = img("hall_nocoat.png").crop((520, 500, 1440, 2136)).resize((2400, 4268), Image.BILINEAR).filter(ImageFilter.GaussianBlur(28)).convert("RGBA")
    bg = add_light(bg, radial(bg.size, (1700, 1500), (1400, 1800), (150, 200, 240), 1.6, lit), "screen")
    ch = imga(who_expr + "_char.png")
    sh = Image.new("RGBA", bg.size, (2, 4, 12, 255))
    sh.putalpha(ImageChops.offset(ch.getchannel("A"), -60, -80).filter(ImageFilter.GaussianBlur(60)).point(lambda v: int(v * 0.5)))
    bg.alpha_composite(sh)
    # screen light from the right on the character
    chl = add_light(ch, radial(ch.size, (2300, 1500), (1500, 1700), (170, 210, 245), 1.6, lit), "screen")
    chl.putalpha(ch.getchannel("A"))
    bg.alpha_composite(chl)
    out = bg.resize((1200, 2134), Image.LANCZOS).convert("RGB")
    _c[k] = out
    return out

# ---------------------------------------------------------------- CCTV sources
def feed_img(kind):
    if kind == "portal": return img("feed_portal_None.png")
    if kind == "back": return img("feed_portal_back.png")
    if kind == "salon": return img("feed_salon.png")
    if kind == "landing": return img("feed_landing.png")
    raise KeyError(kind)

def clock_str(tg, base=134):  # 02:22:14 + elapsed
    s = base + int(tg)
    return f"02:22:{s % 60:02d}"

def cctv_full(kind_fn, stamp="CAM 01  PORTAL", keep_red=True):
    """Full-frame CCTV source (1080x1920 portrait crop of a 4:3 feed, shown letterboxed on black, with zoom handled by Shot)."""
    def f(t):
        k = kind_fn(t)
        src = k if isinstance(k, Image.Image) else feed_img(k)
        fi = int(t * 30)
        o = vart.cctv(src, (1080, 810), fi, stamp=stamp, time_str=clock_str(t), keep_red=keep_red)
        out = Image.new("RGB", (1080, 1920), (4, 5, 8))
        out.paste(o, (0, 555))
        return out
    return f

def cctv_tall(kind_fn, stamp="CAM 01  PORTAL", keep_red=True, crop=None, cx=None):
    """CCTV feed cropped to fill the vertical frame (for immersive shots)."""
    def f(t):
        k = kind_fn(t)
        src = k if isinstance(k, Image.Image) else feed_img(k)
        if crop:
            src = src.crop(crop)
        fi = int(t * 30)
        w = src.height * 9 / 16
        c = cx if cx is not None else src.width / 2
        x0 = min(max(0, c - w / 2), src.width - w)
        src = src.crop((int(x0), 0, int(x0 + w), src.height))
        return vart.cctv(src, (1080, 1920), fi, stamp=stamp, time_str=clock_str(t), keep_red=keep_red, warp=0.12)
    return f

DEV_SR = (240, 650, 1060, 1265)
def device_src(screen_fn):
    """Videoportero close-up; screen_fn(t) -> PIL image (any size) or None (off)."""
    base = img("device.png")
    def f(t):
        out = base.copy()
        s = screen_fn(t)
        x0, y0, x1, y1 = DEV_SR
        if s is not None:
            sc_ = s.resize((x1 - x0, y1 - y0), Image.BILINEAR)
            out.paste(sc_, (x0, y0))
            out = add_light(out.convert("RGBA"), radial(out.size, ((x0 + x1) / 2, (y0 + y1) / 2), (900, 900), (150, 190, 230), 1.6, 0.35), "screen").convert("RGB")
        return out
    return f

def screen_feed(kind_fn, stamp="PORTAL", keep_red=True):
    def f(t):
        k = kind_fn(t)
        if k is None:
            return None
        if k == "static":
            n = np.random.default_rng(int(t * 30)).integers(0, 255, (120, 160), dtype=np.uint8)
            return Image.fromarray(n).resize((640, 480), Image.NEAREST).convert("RGB")
        src = k if isinstance(k, Image.Image) else feed_img(k)
        return vart.cctv(src, (640, 480), int(t * 30), stamp=stamp, time_str=clock_str(t), keep_red=keep_red, warp=0.1)
    return f

# ---------------------------------------------------------------- double's face on the feed / peephole
def double_face_feed():
    k = "dff"
    if k not in _c:
        ch = imga("double_smile_char.png").resize((1200, 2134), Image.LANCZOS)
        bg = feed_img("portal").resize((1200, 900)).crop((300, 0, 1200, 900)).resize((1200, 2134)).filter(ImageFilter.GaussianBlur(6)).convert("RGBA")
        bg.alpha_composite(ch)
        _c[k] = bg.crop((0, 300, 1200, 1500)).convert("RGB")  # face region 1200x1200
    return _c[k]

def landing_with_double(scale=1.0):
    k = f"lwd{scale}"
    if k not in _c:
        bg = feed_img("landing").copy().convert("RGBA")
        ch = imga("double_smile_char.png")
        w = int(1200 * 1.15 * scale); h = int(w * ch.height / ch.width)
        chs = ch.resize((w, h), Image.LANCZOS)
        warm = add_light(chs, radial(chs.size, (w / 2, 0), (w, h * 0.6), (255, 210, 150), 1.6, 0.35), "screen")
        warm.putalpha(chs.getchannel("A"))
        bg.alpha_composite(warm, (int(600 - w / 2), int(1200 - h * 0.62)))
        _c[k] = bg.convert("RGB")
    return _c[k]

def peephole_src(src_fn):
    def f(t):
        s = src_fn(t)
        return vart.peephole(s, (1080, 1920), int(t * 30), 0.6)
    return f

# ---------------------------------------------------------------- end card
def end_card2(bgimg, t, sub=None):
    img_ = bgimg.convert("RGBA")
    ov = Image.new("RGBA", img_.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    a1 = ease_out(seg(t, 0.1, 0.5)); a2 = ease_out(seg(t, 0.6, 1.0)); a3 = ease_out(seg(t, 1.0, 1.4))
    y1 = 600 + 40 * (1 - a1)
    f = font(112, "Black")
    from engine import rich_line
    rich_line(d, W / 2, y1, [("¿Y ", (255, 255, 255, int(255 * a1))), ("TÚ", (240, 50, 70, int(255 * a1))), (" QUÉ", (255, 255, 255, int(255 * a1)))], f)
    rich_line(d, W / 2, y1 + 130, [("HARÍAS?", (255, 255, 255, int(255 * a1)))], f)
    d.rectangle((W / 2 - 160 * a1, y1 + 285, W / 2 + 160 * a1, y1 + 291), fill=(240, 50, 70, int(255 * a1)))
    if sub:
        text_center(d, W / 2, y1 + 320, sub, font(46, "SemiBold"), (220, 228, 245, int(255 * a1)))
    cy = 1080 + 30 * (1 - a2)
    d.rounded_rectangle((200, cy, 880, cy + 130), radius=40, fill=(255, 255, 255, int(235 * a2)))
    d.polygon([(290, cy + 128), (330, cy + 128), (270, cy + 180)], fill=(255, 255, 255, int(235 * a2)))
    text_center(d, W / 2, cy + 32, "Te leo en comentarios", font(54, "ExtraBold"), (16, 20, 36, int(255 * a2)))
    by = 1290 + 30 * (1 - a3)
    pulse = 1 + 0.04 * math.sin(t * 6) * (t > 1.4)
    bw, bh = 520 * pulse, 120 * pulse
    d.rounded_rectangle((W / 2 - bw / 2, by, W / 2 + bw / 2, by + bh), radius=60, fill=(240, 50, 70, int(255 * a3)))
    text_center(d, W / 2, by + bh / 2 - 34, "SÍGUEME", font(64, "ExtraBold"), (255, 255, 255, int(255 * a3)))
    img_.alpha_composite(ov)
    return img_.convert("RGB")

def end_bg2(name, red=0.5):
    im = img(name).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(18))
    a = np.asarray(im).astype(np.float32) * 0.4
    a[..., 0] += red * 30
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def end_shot(bgname, sub=None):
    EB = end_bg2(bgname)
    def f(t, tg, fi):
        bg = cam(EB, 540, 960, 1 + 0.04 * t / 6)
        return post(end_card2(bg, t, sub), fi, red=0.25, grain=0.04, fade=max(0, 1 - t / 0.3))
    return f

def recap(clips):
    def f(t, tg, fi):
        acc = 0
        for fn, off, ln in clips:
            if t < acc + ln or (fn, off, ln) == clips[-1]:
                lt = t - acc
                fr = fn(off + lt, tg, fi)
                g = math.exp(-lt * 10)
                fr = post(fr, fi, vhs=1.0, chroma=10 * g + 2, flash=0.3 * g, grain=0.06)
                return label_prev(fr, t)
            acc += ln
    return f

def subs_for(p, texts=None):
    v = VT[p]
    L = LINES_T[p]
    out = []
    for i in range(len(L) - 1):  # no subs during end card
        out.append((v[i], v[i] + DUR[f"{p}_{i}"] + 0.12, (texts or {}).get(i, L[i])))
    return out

def vo_for(p):
    return [(t, f"__PROJ__/vo/{p}_{i}.wav") for i, t in enumerate(VT[p])]

def cuts(p, idxs, offs=None):
    """Return shot boundaries at line starts (minus small lead)."""
    v = VT[p]
    return [0.0] + [round(v[i] - 0.15, 2) for i in idxs] + [60.0]

def seq(bounds, shots):
    assert len(bounds) - 1 == len(shots), (len(bounds), len(shots))
    return [(a, round(b - a, 3), s) for a, b, s in zip(bounds, bounds[1:], shots)]

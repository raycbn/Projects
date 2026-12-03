"""Shot factories shared by the three parts."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from engine import *
from prim import shape, ellipse, stroke, rect, radial, add_light, texture, vgrad, layer, catmull
import ui

# ---------------------------------------------------------------- generic camera shot
class Shot:
    def __init__(self, src, keys, hits=(), blur=None, red=None, glow=None, overlay=None, vhs=0.0, hand=5, fade_in=0.0, fade_out=0.0,
                 grain=0.05, tint=None, flash=None):
        self.src, self.keys, self.hits = src, keys, list(hits)
        self.blur, self.red, self.glow, self.overlay = blur, red, glow, overlay
        self.vhs, self.hand, self.fi, self.fo, self.grain, self.tint, self.flashf = vhs, hand, fade_in, fade_out, grain, tint, flash
        self.dur = None

    def camera(self, t):
        ks = self.keys
        if t <= ks[0][0]:
            return ks[0][1:]
        for a, b in zip(ks, ks[1:]):
            if a[0] <= t <= b[0]:
                x = ease(seg(t, a[0], b[0]))
                return tuple(lerp(u, v, x) for u, v in zip(a[1:], b[1:]))
        return ks[-1][1:]

    def __call__(self, t, tg, fi):
        cx, cy, z = self.camera(t)
        hx, hy, hr = handheld(tg, self.hand)
        shx = shy = 0.0; chroma = 0.0; flash = 0.0; zm = 1.0
        for (th, s) in self.hits:
            if t >= th:
                k = t - th
                zm *= 1 + 0.22 * s * ease_out(seg(t, th, th + 0.09))
                a = 34 * s * math.exp(-k * 3.5)
                sx, sy = shake(tg, a, 2.2)
                shx += sx; shy += sy
                chroma += 9 * s * math.exp(-k * 7)
                flash += 0.28 * s * math.exp(-k * 14)
        img = self.src(t) if callable(self.src) else self.src
        z2 = z * zm
        s = W / img.width * z2
        fr = cam(img, cx + (hx + shx) / s, cy + (hy + shy) / s, z2, hr)
        if self.blur:
            fr = blur(fr, self.blur(t))
        if self.overlay:
            fr = self.overlay(t, fr)
        fade = 0.0
        if self.fi and t < self.fi:
            fade = 1 - t / self.fi
        if self.fo and self.dur and t > self.dur - self.fo:
            fade = max(fade, (t - (self.dur - self.fo)) / self.fo)
        if self.flashf:
            flash += self.flashf(t)
        return post(fr, fi, red=self.red(t) if self.red else 0, flash=min(1, flash), chroma=chroma, fade=min(1, fade),
                    grain=self.grain, glow=self.glow(t) if self.glow else None, vhs=self.vhs, tint=self.tint)

# ---------------------------------------------------------------- frame-sized dynamic sources
_pov = {}
def pov(newphone=False):
    if newphone not in _pov:
        p = ui.POV(newphone)
        base = p.bg.copy()
        base = add_light(base, radial(base.size, (p.px + p.pw / 2, p.py + p.ph / 2), (900, 1200), (110, 170, 255), 1.6, 0.5), "screen")
        base.alpha_composite(p.body)
        hand = add_light(p.hand, radial(base.size, (540, 900), (900, 1100), (150, 200, 255), 1.4, 0.45), "screen")
        hand.putalpha(p.hand.getchannel("A"))
        glare = layer(base.size)
        shape(glare, [(p.sx, p.sy), (p.sx + 420, p.sy), (p.sx + 60, p.sy + 900), (p.sx, p.sy + 1000)], (255, 255, 255, 255), opacity=0.035, smooth=False)
        top = glare.copy(); top.alpha_composite(p.hand_shadow); top.alpha_composite(hand)
        # phone-only layer (no background) for rack focus shots
        ph = layer(base.size)
        sh = layer(base.size)
        ph.alpha_composite(p.body)
        p.base, p.top, p.phone_only = base, top, ph
        _pov[newphone] = p
    return _pov[newphone]

def pov_src(screen_fn, newphone=False):
    p = pov(newphone)
    def f(t):
        out = p.base.copy()
        scr = screen_fn(t)
        scr.putalpha(ImageChops.multiply(scr.getchannel("A"), p.smask))
        out.alpha_composite(scr, (p.sx, p.sy))
        out.alpha_composite(p.top)
        return out.convert("RGB")
    return f

def phone_layer(screen, newphone=False):
    p = pov(newphone)
    out = p.phone_only.copy()
    scr = screen.copy()
    scr.putalpha(ImageChops.multiply(scr.getchannel("A"), p.smask))
    out.alpha_composite(scr, (p.sx, p.sy))
    out.alpha_composite(p.top)
    return out

_paj = None
def pajama_pov():
    global _paj
    if _paj is not None:
        return _paj
    S = 2
    w, h = W * S, H * S
    R = Image.new("RGBA", (w, h), hexc("#2C56C4"))
    def sp(pts):
        return [(x * S, y * S) for x, y in pts]
    # collar at top (we look down at our chest)
    shape(R, sp([(0, 0), (1080, 0), (1080, 120), (760, 260), (540, 420), (320, 260), (0, 120)]), hexc("#B48E9E"))
    shape(R, sp([(330, 230), (540, 420), (750, 230), (700, 380), (540, 520), (380, 380)]), hexc("#3563D4"))
    stroke(R, sp([(330, 240), (540, 430), (750, 240)]), hexc("#DDE7FF"), 9 * S)
    stroke(R, sp([(540, 430), (545, 1500)]), hexc("#1E3E92"), 10 * S, smooth=False)
    for y in (640, 900, 1160, 1420):
        ellipse(R, [v * S for v in (522, y - 18, 562, y + 18)], hexc("#DDE7FF"))
        ellipse(R, [v * S for v in (532, y - 8, 552, y + 8)], hexc("#9FB2E0"))
    for pts in ([(140, 300), (200, 800), (160, 1400)], [(900, 300), (850, 900), (930, 1500)], [(350, 700), (420, 1100)], [(700, 600), (650, 1200)]):
        stroke(R, sp(pts), hexc("#16307A"), 40 * S, blur=26 * S, opacity=0.75)
    for pts in ([(260, 400), (300, 900)], [(800, 450), (760, 1000)]):
        stroke(R, sp(pts), hexc("#6A95F5"), 26 * S, blur=20 * S, opacity=0.35)
    rng = np.random.default_rng(5)
    for i in range(70):
        x, y = rng.uniform(20, 1060), rng.uniform(450, 1700)
        r = rng.uniform(20, 26)
        m = Image.new("L", (w, h), 0)
        d = ImageDraw.Draw(m)
        d.ellipse([v * S for v in (x - r, y - r, x + r, y + r)], fill=255)
        d.ellipse([v * S for v in (x - r + 10, y - r - 6, x + r + 10, y + r - 6)], fill=0)
        col = Image.new("RGBA", (w, h), hexc("#C6D8FF"))
        col.putalpha(m.point(lambda v: int(v * 0.85)))
        R.alpha_composite(col)
    shape(R, sp([(0, 1640), (300, 1600), (700, 1660), (1080, 1600), (1080, 1920), (0, 1920)]), hexc("#27305E"))
    R = add_light(R, radial(R.size, (540 * S, 1900 * S), (1100 * S, 1500 * S), (150, 210, 255), 1.4, 0.55), "screen")
    top = vgrad((w, h), (30, 40, 80), (255, 255, 255))
    R = add_light(R, Image.fromarray(np.dstack([np.asarray(top)[..., :3], np.full((h, w), 140, np.uint8)]), "RGBA"), "multiply")
    R = texture(R, 0.06, 3)
    _paj = R.resize((W, H), Image.LANCZOS)
    return _paj

def perspective_coeffs(dst, src):
    """Coeffs for Image.transform PERSPECTIVE mapping output (dst quad) -> input (src quad)."""
    M = []
    for (x, y), (u, v) in zip(dst, src):
        M.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); M.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    A_ = np.array(M, float); b = np.array([c for p in src for c in p], float)
    return np.linalg.solve(A_, b).tolist()

_night = {}
def night_with_notif(text="¿Duermes?", sender_time="3:14"):
    if text in _night:
        return _night[text]
    base = asset("night_on.png").convert("RGBA")
    scr = ui.screen_lock([(text, "ahora")], time=sender_time).crop((0, 0, ui.SW, 900))
    q = [(352, 1584), (958, 1527), (1035, 2215), (325, 2272)]
    sw, sh = scr.size
    co = perspective_coeffs(q, [(0, 0), (sw, 0), (sw, sh), (0, sh)])
    warped = scr.transform(base.size, Image.PERSPECTIVE, co, Image.BICUBIC)
    m = Image.new("L", base.size, 0)
    ImageDraw.Draw(m).polygon(q, fill=255)
    warped.putalpha(ImageChops.multiply(warped.getchannel("A"), m))
    out = base.copy()
    out.alpha_composite(warped)
    out = add_light(out, radial(out.size, (680, 1900), (700, 600), (120, 180, 255), 1.6, 0.35), "screen")
    _night[text] = out.convert("RGB")
    return _night[text]

def router_src(leds_t):
    base = asset("router.png")
    def f(t):
        im = base.copy().convert("RGBA")
        on = leds_t(t)
        for i, (x, y) in enumerate(ui.ROUTER_LEDS):
            col = (90, 255, 150) if i < 3 else (255, 40, 60)
            lit = True if i < 3 else on
            if i < 3:
                lit = (math.sin(t * 9 + i * 2) > -0.6)
            if lit:
                im.alpha_composite(radial(im.size, (x, y), 60, col, 2, 0.9))
                ellipse(im, (x - 14, y - 14, x + 14, y + 14), col + (255,))
            else:
                ellipse(im, (x - 14, y - 14, x + 14, y + 14), (40, 30, 40, 255))
        return im.convert("RGB")
    return f

def hall_src(red_on, vib=None):
    base = asset("hallway.png")
    gx, gy = ui.HALL_GAP
    def f(t):
        im = base.copy().convert("RGBA")
        if red_on(t):
            im.alpha_composite(radial(im.size, (gx, gy), (90, 160), (255, 30, 50), 1.8, 0.8))
            ellipse(im, (gx - 6, gy - 6, gx + 6, gy + 6), (255, 80, 90, 255))
        if vib is not None:
            v = vib(t)
            if v > 0:
                im.alpha_composite(radial(im.size, (gx, gy + 260), (260 * v + 60, 380), (130, 200, 255), 1.6, 0.85 * v))
        return im.convert("RGB")
    return f

def ext_src():
    ext = asset("ext_phone.png")
    br = Image.open(A + "branches.png").convert("RGBA")
    brb = br.resize((720, 1280), Image.BILINEAR).filter(ImageFilter.GaussianBlur(9)).resize((1440, 2560), Image.BILINEAR)
    return ext, br, brb

def end_bg(name="bedroom_phone.png", red=0.0):
    im = asset(name).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(18))
    a = np.asarray(im).astype(np.float32) * 0.42
    a[..., 0] += red * 30
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

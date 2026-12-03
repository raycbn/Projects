import math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from engine import ease, ease_out, seg, lerp, shake, cam, subtitle
from prim import font, text_center, hexc, ellipse, stroke, shape
import bart
from bart import W, H, CREAM, NAVY, INK, INK2, RED, YEL, GREY, PINK

A = bart.A
GREEN = (46, 160, 90, 255)

_c = {}
def spr(name):
    if name not in _c:
        _c[name] = Image.open(A + name).convert("RGBA")
    return _c[name]

BG = bart.bg()

def place(canvas, sprite, cx, cy, scale=1.0, angle=0.0, alpha=1.0):
    s = sprite
    if scale != 1.0:
        s = s.resize((max(1, int(s.width * scale)), max(1, int(s.height * scale))), Image.BICUBIC)
    if angle:
        s = s.rotate(angle, resample=Image.BICUBIC, expand=True)
    if alpha < 1:
        s = s.copy(); s.putalpha(s.getchannel("A").point(lambda v: int(v * alpha)))
    canvas.alpha_composite(s, (int(cx - s.width / 2), int(cy - s.height / 2)))

def txt(canvas, s, y, size, color=NAVY, t=1.0, weight="Black", pop=True, x=W / 2):
    a = ease_out(min(1, max(0, t)))
    if a <= 0:
        return
    d = ImageDraw.Draw(canvas)
    sz = int(size * (1 + (0.35 * (1 - a) if pop else 0)))
    f = font(sz, weight)
    col = color[:3] + (int(255 * a),)
    bb = d.textbbox((0, 0), s, font=f)
    tx = x - (bb[2] - bb[0]) / 2 - bb[0]
    ty = y - sz * 0.15 * (1 - a)
    d.text((tx + 5, ty + 6), s, font=f, fill=(0, 0, 0, int(40 * a)))
    d.text((tx, ty), s, font=f, fill=col)

def ring(canvas, cx, cy, r, p, color=RED, w=12):
    if p <= 0:
        return
    d = ImageDraw.Draw(canvas)
    rr = r * (1 + 0.4 * (1 - ease_out(min(1, p * 1.5))))
    d.arc((cx - rr, cy - rr, cx + rr, cy + rr), -90, -90 + 360 * min(1, p * 1.4), fill=color, width=w)

def label(canvas, s, x, y, t, bg=NAVY, fg=(255, 255, 255, 255), size=52):
    a = ease_out(min(1, max(0, t)))
    if a <= 0:
        return
    d = ImageDraw.Draw(canvas)
    f = font(size, "ExtraBold")
    bb = d.textbbox((0, 0), s, font=f)
    w_, h_ = bb[2] - bb[0] + 60, size + 40
    y2 = y + 30 * (1 - a)
    d.rounded_rectangle((x - w_ / 2, y2 - h_ / 2, x + w_ / 2, y2 + h_ / 2), radius=h_ / 2, fill=bg[:3] + (int(255 * a),))
    d.text((x - (bb[2] - bb[0]) / 2 - bb[0], y2 - size / 2 - bb[1] * 0.5), s, font=f, fill=fg[:3] + (int(255 * a),))

def punch(fr, t, hits, k=0.12):
    z = 1.0; sx = sy = 0
    for th, s in hits:
        if t >= th:
            z *= 1 + k * s * math.exp(-(t - th) * 6)
            dx, dy = shake(t, 22 * s * math.exp(-(t - th) * 5), 2.0)
            sx += dx; sy += dy
    if z == 1.0 and sx == 0:
        return fr
    return cam(fr.convert("RGB"), 540 + sx, 960 + sy, z)

def finish(fr, fi, fade=0.0):
    a = np.asarray(fr.convert("RGB")).astype(np.float32)
    rng = np.random.default_rng(fi % 7)
    a += rng.normal(0, 4, a.shape[:2])[..., None]
    if fade:
        a = a * (1 - fade) + np.array([244, 235, 221]) * fade
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------- light music instead of the horror drone
import audio as _au
def music_light(d, intensity_fn, seed=0):
    SR = _au.SR
    tt = np.arange(int(d * SR)) / SR
    out = np.zeros_like(tt)
    bpm = 104; beat = 60 / bpm
    prog = [(261.63, 329.63, 392.0), (196.0, 246.94, 293.66), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63)]
    def pluck(f, dur, vol):
        n = int(dur * SR); x = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6 * np.pi * f * x)) * np.exp(-x * 7) * vol
    k = 0; t = 0.0
    while t < d:
        ch = prog[(k // 8) % 4]
        f = ch[[0, 1, 2, 1][k % 4]] * (2 if (k // 2) % 2 else 1)
        i = int(t * SR); p = pluck(f, 0.6, 0.12)
        m = min(len(p), len(out) - i); out[i:i + m] += p[:m]
        if k % 4 == 0:
            b = pluck(ch[0] / 2, 1.2, 0.18); m = min(len(b), len(out) - i); out[i:i + m] += _au.lp(b, 400)[:m]
        if k % 2 == 1:
            n = int(0.05 * SR); h = _au.hp(np.random.default_rng(k).normal(0, 1, n), 6000) * np.exp(-np.arange(n) / SR * 80) * 0.05
            m = min(n, len(out) - i); out[i:i + m] += h[:m]
        k += 1; t += beat / 2
    fo = int(1.0 * SR)
    out[-fo:] *= np.linspace(1, 0, fo)
    return out * 0.9
_au.music = music_light


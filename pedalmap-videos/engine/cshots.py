"""Shared helpers for 'El grupo Casa Rural'."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from engine import *
from shots import Shot, pov_src
from prim import radial, add_light, font, text_center, hexc
from vshots import img, imga, end_shot, recap, subs_for, vo_for, seq, VT, DUR, WHITE, REDC
import casart

_c = {}
BGS = {  # background crops (x0, y0, x1, y1) on assets, light colour, strength
    "salon": ("salon.png", (200, 700, 1240, 2550), (255, 170, 100), 0.35),
    "salon_phones": ("salon_phones.png", (200, 700, 1240, 2550), (130, 200, 255), 0.45),
    "kitchen": ("kitchen.png", (300, 600, 1340, 2450), (255, 240, 200), 0.35),
    "car": ("car_bg.png", (0, 0, 1200, 2134), (80, 200, 220), 0.3),
    "porch": ("ext.png", (300, 1100, 1140, 2560), (255, 200, 140), 0.3),
}

def closeup(char, bg="salon", label=None):
    """char e.g. 'irene_worried_p'. Returns 1200x2134 RGB."""
    k = (char, bg)
    if k in _c:
        return _c[k]
    name, crop, lc, ls = BGS[bg]
    src = img(name) if name != "car_bg.png" else Image.open(casart.A + name).convert("RGB")
    b = src.crop(crop).resize((2400, 4268), Image.BILINEAR).filter(ImageFilter.GaussianBlur(26)).convert("RGBA")
    ch = imga(char + "_char.png")
    sh = Image.new("RGBA", b.size, (2, 4, 12, 255))
    sh.putalpha(ImageChops.offset(ch.getchannel("A"), -60, -80).filter(ImageFilter.GaussianBlur(60)).point(lambda v: int(v * 0.5)))
    b.alpha_composite(sh)
    chl = add_light(ch, radial(ch.size, (300, 1400), (1500, 1800), lc, 1.6, ls), "screen")
    chl.putalpha(ch.getchannel("A"))
    b.alpha_composite(chl)
    out = b.resize((1200, 2134), Image.LANCZOS).convert("RGB")
    _c[k] = out
    return out

def name_tag(name, color=(240, 50, 70)):
    def ov(t, fr):
        a = ease_out(seg(t, 0.0, 0.12))
        fr = fr.convert("RGBA")
        o = Image.new("RGBA", fr.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(o)
        f = font(120, "Black")
        bb = d.textbbox((0, 0), name, font=f)
        x = 540 - (bb[2] - bb[0]) / 2
        y = 1250 + 40 * (1 - a)
        d.rectangle((x - 30, y + 10, x + (bb[2] - bb[0]) + 30, y + 150), fill=color + (int(230 * a),))
        d.text((x, y), name, font=f, fill=(255, 255, 255, int(255 * a)))
        fr.alpha_composite(o)
        return fr.convert("RGB")
    return ov

def stamp_ov(text, color=(240, 50, 70), y=230):
    def ov(t, fr):
        fr = fr.convert("RGBA")
        o = Image.new("RGBA", fr.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(o)
        a = ease_out(seg(t, 0.0, 0.2))
        f = font(96, "Black")
        text_center(d, 540, y, text, f, color + (int(255 * a),))
        fr.alpha_composite(o)
        return fr.convert("RGB")
    return ov

def chain(*ovs):
    def ov(t, fr):
        for o in ovs:
            fr = o(t, fr)
        return fr
    return ov

def multi(clips):
    """clips: list of (Shot or fn, length). Sequential within one shot slot."""
    def f(t, tg, fi):
        acc = 0
        for fn, ln in clips:
            if t < acc + ln or (fn, ln) == clips[-1]:
                if hasattr(fn, "dur"):
                    fn.dur = ln
                return fn(t - acc, tg, fi)
            acc += ln
    return f

def chat_src(msgs, prog_fn, typing_fn=lambda t: None, time="3:00", red_last_fn=lambda t: False):
    return pov_src(lambda t: casart.screen_group(msgs, prog_fn(t), typing_fn(t), time, red_last_fn(t)))

def appear(times, base=0):
    """prog function: messages appear at given local times (after `base` already visible)."""
    def f(t):
        p = base
        for i, ti in enumerate(times):
            if t >= ti:
                p = base + i + min(1, 0.001 + (t - ti) / 0.25)
        return p
    return f

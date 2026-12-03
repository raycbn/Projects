"""Camera, post FX, text overlays, per-shot rendering."""
import os, subprocess, math, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from prim import font, text_center, hexc, radial

W, H, FPS = 1080, 1920, 30
A = "__PROJ__/assets/"
_cache = {}

def asset(name):
    if name not in _cache:
        _cache[name] = Image.open(A + name).convert("RGB")
    return _cache[name]

def ease(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)

def ease_out(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3

def lerp(a, b, x):
    return a + (b - a) * x

def seg(t, t0, t1):
    return max(0.0, min(1.0, (t - t0) / max(1e-6, t1 - t0)))

def cam(img, cx, cy, zoom=1.0, rot=0.0):
    """View of img centred at (cx,cy) in img coords. zoom=1 -> view width = img width."""
    s = W / img.width * zoom
    vw, vh = W / s, H / s
    x0, y0 = cx - vw / 2, cy - vh / 2
    if rot:
        c, si = math.cos(rot), math.sin(rot)
        a = c / s; b = -si / s; d = si / s; e = c / s
        # rotate around frame centre
        cxw, cyw = W / 2, H / 2
        c0 = cx - (a * cxw + b * cyw)
        f0 = cy - (d * cxw + e * cyw)
        return img.transform((W, H), Image.AFFINE, (a, b, c0, d, e, f0), Image.BICUBIC)
    return img.transform((W, H), Image.AFFINE, (1 / s, 0, x0, 0, 1 / s, y0), Image.BICUBIC)

_rng = np.random.default_rng(42)
_ph = _rng.uniform(0, 100, 12)

def shake(t, amp, speed=1.0):
    """Smooth pseudo-random 2D offset."""
    x = sum(math.sin(t * speed * f + p) / (i + 1) for i, (f, p) in enumerate(zip((13.1, 23.7, 41.3), _ph[:3])))
    y = sum(math.sin(t * speed * f + p) / (i + 1) for i, (f, p) in enumerate(zip((11.3, 29.9, 37.7), _ph[3:6])))
    return x * amp * 0.6, y * amp * 0.6

def handheld(t, amp=6):
    x = math.sin(t * 0.9 + _ph[6]) * amp + math.sin(t * 2.3 + _ph[7]) * amp * 0.35
    y = math.sin(t * 0.7 + _ph[8]) * amp + math.sin(t * 1.9 + _ph[9]) * amp * 0.35
    r = math.sin(t * 0.5 + _ph[10]) * 0.004
    return x, y, r

def blur(img, r):
    if r < 0.4:
        return img
    if r > 6:
        sm = img.resize((W // 2, H // 2), Image.BILINEAR).filter(ImageFilter.GaussianBlur(r / 2))
        return sm.resize((W, H), Image.BILINEAR)
    return img.filter(ImageFilter.GaussianBlur(r))

# ---------------------------------------------------------------- post FX (numpy)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
_d = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.6)) ** 2)
VIGNETTE = np.clip(1 - 0.55 * np.clip(_d - 0.45, 0, 1) ** 1.4 * 1.6, 0.25, 1)[..., None]
RED_V = (np.clip(_d - 0.35, 0, 1) ** 1.3)[..., None]
_g = np.random.default_rng(7)
GRAIN = [(_g.normal(0, 1, (H // 2, W // 2)).astype(np.float32)) for _ in range(6)]
GRAIN = [np.asarray(Image.fromarray(np.clip(g * 40 + 128, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)).astype(np.float32)[..., None] / 128 - 1 for g in GRAIN]
SCAN = (1 - 0.18 * (np.arange(H) % 4 < 2)).astype(np.float32)[:, None, None]

def post(img, fi, red=0.0, flash=0.0, chroma=0, fade=0.0, grain=0.05, glow=None, vhs=0.0, tint=None):
    a = np.asarray(img.convert("RGB")).astype(np.float32)
    if glow is not None:  # (cx, cy, rx, ry, strength, color)
        cx, cy, rx, ry, st, col = glow
        g = np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1) ** 1.8 * st
        a = 255 - (255 - a) * (1 - g[..., None] * np.array(col, np.float32) / 255)
    if chroma:
        c = int(chroma)
        a[..., 0] = np.roll(a[..., 0], c, axis=1)
        a[..., 2] = np.roll(a[..., 2], -c, axis=1)
    a = a * VIGNETTE
    if red > 0:
        a = a * (1 - RED_V * red * 0.5) + RED_V * red * np.array([200, 10, 30], np.float32) * 0.9
    if vhs > 0:
        gray = a.mean(axis=2, keepdims=True)
        a = a * (1 - 0.55 * vhs) + gray * np.array([0.85, 0.95, 1.2], np.float32) * 0.55 * vhs
        a = a * (1 - vhs + vhs * SCAN)
        # tracking band
        band = int((fi * 37) % H)
        a[band:band + 40] = np.roll(a[band:band + 40], 18, axis=1) * 1.15
    if tint is not None:
        a = a * np.array(tint, np.float32)
    a = a + GRAIN[fi % 6] * 255 * grain
    if flash > 0:
        a = a * (1 - flash) + 255 * flash
    if fade > 0:
        a = a * (1 - fade)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")

# ---------------------------------------------------------------- text overlays
def subtitle(img, text, alpha=1.0):
    if not text or alpha <= 0:
        return img
    img = img.convert("RGBA")
    f = font(42, "SemiBold")
    d0 = ImageDraw.Draw(img)
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if d0.textbbox((0, 0), t, font=f)[2] > 820 and cur:
            lines.append(cur); cur = w_
        else:
            cur = t
    lines.append(cur)
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    y = 1590 - (len(lines) - 1) * 56
    for ln in lines:
        bb = d.textbbox((0, 0), ln, font=f)
        tw = bb[2] - bb[0]
        d.rounded_rectangle((W / 2 - tw / 2 - 18, y - 6, W / 2 + tw / 2 + 18, y + 52), radius=12, fill=(0, 0, 0, int(120 * alpha)))
        d.text((W / 2 - tw / 2 - bb[0], y), ln, font=f, fill=(255, 255, 255, int(240 * alpha)))
        y += 58
    img.alpha_composite(ov)
    return img.convert("RGB")

def rich_line(d, cx, y, parts, f):
    """parts: list of (text, color). Centered."""
    tot = sum(d.textbbox((0, 0), s, font=f)[2] for s, _ in parts)
    x = cx - tot / 2
    for s, c in parts:
        d.text((x + 4, y + 5), s, font=f, fill=(0, 0, 0, c[3] // 2 if len(c) > 3 else 140))
        d.text((x, y), s, font=f, fill=c)
        x += d.textbbox((0, 0), s, font=f)[2]

def hook_text(img, lines, t, t_end):
    """Big hook text at top. lines: list of parts lists."""
    a = min(1, seg(t, 0.0, 0.15)) * (1 - seg(t, t_end - 0.25, t_end))
    if a <= 0:
        return img
    img = img.convert("RGBA")
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    sc = 1 + 0.25 * (1 - ease_out(seg(t, 0, 0.2)))
    f = font(int(82 * sc), "ExtraBold")
    y = 250
    hh = int(100 * sc) * len(lines)
    bk = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(bk).rounded_rectangle((90, y - 30, W - 90, y + hh + 20), radius=40, fill=(0, 0, 0, int(150 * a)))
    img.alpha_composite(bk.filter(ImageFilter.GaussianBlur(18)))
    for parts in lines:
        rich_line(d, W / 2, y, [(s, c[:3] + (int(255 * a),)) for s, c in parts], f)
        y += int(100 * sc)
    img.alpha_composite(ov)
    return img.convert("RGB")

def label_prev(img, t):
    img = img.convert("RGBA")
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    blink = (int(t * 2.5) % 2 == 0)
    d.rounded_rectangle((60, 200, 620, 300), radius=16, fill=(0, 0, 0, 150))
    if blink:
        d.ellipse((88, 232, 124, 268), fill=(232, 44, 62, 255))
    d.text((146, 220), "ANTERIORMENTE…", font=font(52, "ExtraBold"), fill=(255, 255, 255, 240))
    d.text((70, 1700), "◀◀  REC  00:03:14", font=font(36, "SemiBold"), fill=(255, 255, 255, 170))
    img.alpha_composite(ov)
    return img.convert("RGB")

def end_card(bgimg, part, t, next_line):
    """bgimg: PIL RGB 1080x1920 already blurred/darkened."""
    img = bgimg.convert("RGBA")
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    a1 = ease_out(seg(t, 0.1, 0.5))
    a2 = ease_out(seg(t, 0.6, 1.0))
    a3 = ease_out(seg(t, 1.2, 1.6))
    y1 = 640 + 40 * (1 - a1)
    rich_line(d, W / 2, y1, [("PARTE ", (255, 255, 255, int(255 * a1))), (str(part), (240, 50, 70, int(255 * a1))), (" DE 3", (255, 255, 255, int(255 * a1)))], font(118, "Black"))
    d.rectangle((W / 2 - 160 * a1, y1 + 160, W / 2 + 160 * a1, y1 + 166), fill=(240, 50, 70, int(255 * a1)))
    if next_line:
        text_center(d, W / 2, y1 + 200, next_line, font(46, "SemiBold"), (220, 228, 245, int(255 * a1)))
    # follow button
    by = 1020 + 30 * (1 - a2)
    pulse = 1 + 0.04 * math.sin(t * 6) * (t > 1.0)
    bw, bh = 520 * pulse, 120 * pulse
    d.rounded_rectangle((W / 2 - bw / 2, by, W / 2 + bw / 2, by + bh), radius=60, fill=(240, 50, 70, int(255 * a2)))
    text_center(d, W / 2, by + bh / 2 - 34, "SÍGUEME", font(64, "ExtraBold"), (255, 255, 255, int(255 * a2)))
    # comment bubble
    cy = 1220 + 30 * (1 - a3)
    d.rounded_rectangle((170, cy, 910, cy + 150), radius=40, fill=(255, 255, 255, int(235 * a3)))
    d.polygon([(260, cy + 148), (300, cy + 148), (240, cy + 200)], fill=(255, 255, 255, int(235 * a3)))
    text_center(d, W / 2, cy + 22, "Comenta:", font(40, "SemiBold"), (90, 96, 120, int(255 * a3)))
    text_center(d, W / 2, cy + 70, "¿Qué harías tú?", font(56, "ExtraBold"), (16, 20, 36, int(255 * a3)))
    img.alpha_composite(ov)
    return img.convert("RGB")

# ---------------------------------------------------------------- rendering
FF = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS)]

def render_shot(path, dur, fn, start, subs, extra=None):
    """fn(t_local, t_global, fi) -> PIL RGB (already post-processed). subs: list (t0,t1,text) global."""
    n = int(round(dur * FPS))
    tmp = path[:-4] + ".tmp.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"] + FF + [tmp], stdin=subprocess.PIPE)
    for i in range(n):
        tl = i / FPS
        tg = start + tl
        fr = fn(tl, tg, int(tg * FPS))
        txt, al = None, 0
        for (a, b, s) in subs:
            if a - 0.05 <= tg < b:
                txt, al = s, min(1, (tg - a + 0.05) / 0.12, (b - tg) / 0.12)
        fr = subtitle(fr, txt, al)
        p.stdin.write(fr.tobytes())
    p.stdin.close()
    if p.wait() == 0:
        os.replace(tmp, path)
    else:
        raise RuntimeError("ffmpeg failed " + path)

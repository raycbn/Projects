"""Drawing primitives: splines, gradients, glows, soft shadows, textures."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont

FONT_DIR = "/usr/share/fonts/opentype/inter/"
def font(size, w="SemiBold"):
    return ImageFont.truetype(FONT_DIR + f"Inter-{w}.otf", int(size))

def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def catmull(pts, closed=True, n=16):
    """Smooth closed/open curve through points -> polygon list."""
    P = [np.array(p, float) for p in pts]
    if closed:
        P = [P[-1]] + P + [P[0], P[1]]
    else:
        P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(tuple(q))
    if not closed:
        out.append(tuple(P[-2]))
    return out

def layer(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))

def mask(size):
    return Image.new("L", size, 0)

def paste_color(base, m, color, blur=0, opacity=1.0):
    """Composite a solid color through mask m onto base (RGBA, in place)."""
    if blur:
        m = m.filter(ImageFilter.GaussianBlur(blur))
    if opacity != 1.0:
        m = m.point(lambda v: int(v * opacity))
    col = Image.new("RGBA", base.size, color[:3] + (255,))
    a = m if len(color) < 4 or color[3] == 255 else m.point(lambda v: v * color[3] // 255)
    col.putalpha(a)
    base.alpha_composite(col)
    return base

def shape(base, pts, color, blur=0, opacity=1.0, smooth=True, closed=True, clip=None):
    m = mask(base.size)
    d = ImageDraw.Draw(m)
    poly = catmull(pts, closed) if smooth else pts
    d.polygon(poly, fill=255)
    if clip is not None:
        m = ImageChops.multiply(m, clip)
    paste_color(base, m, color, blur, opacity)
    return m

def shape_mask(size, pts, smooth=True):
    m = mask(size)
    ImageDraw.Draw(m).polygon(catmull(pts) if smooth else pts, fill=255)
    return m

def stroke(base, pts, color, width, closed=False, blur=0, opacity=1.0, smooth=True):
    m = mask(base.size)
    d = ImageDraw.Draw(m)
    poly = catmull(pts, closed) if smooth else pts
    d.line(poly, fill=255, width=int(width), joint="curve")
    r = width / 2
    for p in (poly[0], poly[-1]):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)
    paste_color(base, m, color, blur, opacity)

def taper_stroke(base, pts, color, w0, w1, blur=0, opacity=1.0):
    """Brush-like stroke whose width goes from w0 to w1 along the curve."""
    poly = catmull(pts, closed=False, n=20)
    m = mask(base.size)
    d = ImageDraw.Draw(m)
    N = len(poly)
    for i, p in enumerate(poly):
        w = w0 + (w1 - w0) * (i / max(1, N - 1))
        r = max(0.5, w / 2)
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)
    paste_color(base, m, color, blur, opacity)

def ellipse(base, box, color, blur=0, opacity=1.0):
    m = mask(base.size)
    ImageDraw.Draw(m).ellipse(box, fill=255)
    paste_color(base, m, color, blur, opacity)
    return m

def rect(base, box, color, blur=0, opacity=1.0, radius=0):
    m = mask(base.size)
    if radius:
        ImageDraw.Draw(m).rounded_rectangle(box, radius=radius, fill=255)
    else:
        ImageDraw.Draw(m).rectangle(box, fill=255)
    paste_color(base, m, color, blur, opacity)
    return m

def radial(size, center, radius, color, power=2.0, strength=1.0):
    """RGBA radial glow layer."""
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    if isinstance(radius, (tuple, list)):
        rx, ry = radius
    else:
        rx = ry = radius
    d = np.sqrt(((xx - center[0]) / rx) ** 2 + ((yy - center[1]) / ry) ** 2)
    a = np.clip(1 - d, 0, 1) ** power * strength
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., 0], arr[..., 1], arr[..., 2] = color[0], color[1], color[2]
    arr[..., 3] = np.clip(a * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")

def vgrad(size, top, bottom):
    w, h = size
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    a = np.array(top[:3], np.float32)[None, None]
    b = np.array(bottom[:3], np.float32)[None, None]
    arr = (a * (1 - t) + b * t) * np.ones((1, w, 1), np.float32)
    return Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")

def add_light(base, light_rgba, mode="screen", clip=None):
    """Blend a light layer on base. mode screen or add, optionally masked."""
    b = np.asarray(base).astype(np.float32) / 255
    l = np.asarray(light_rgba).astype(np.float32) / 255
    a = l[..., 3:4]
    if clip is not None:
        a = a * (np.asarray(clip).astype(np.float32)[..., None] / 255)
    if mode == "screen":
        res = 1 - (1 - b[..., :3]) * (1 - l[..., :3] * a)
    elif mode == "add":
        res = b[..., :3] + l[..., :3] * a
    elif mode == "multiply":
        res = b[..., :3] * (1 - a + l[..., :3] * a)
    out = b.copy()
    out[..., :3] = np.clip(res, 0, 1)
    return Image.fromarray((out * 255).astype(np.uint8), "RGBA")

def texture(base, amount=0.06, seed=1, scale=1.0):
    """Painterly grain + soft mottling multiply."""
    rng = np.random.default_rng(seed)
    w, h = base.size
    fine = rng.normal(0, 1, (h, w)).astype(np.float32)
    small = Image.fromarray(((rng.random((max(2, int(h / 60 / scale)), max(2, int(w / 60 / scale)))) * 255).astype(np.uint8)), "L")
    mott = np.asarray(small.resize((w, h), Image.BICUBIC)).astype(np.float32) / 255 - 0.5
    arr = np.asarray(base).astype(np.float32)
    f = 1 + amount * (0.35 * fine + 1.2 * mott)
    arr[..., :3] = np.clip(arr[..., :3] * f[..., None], 0, 255)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")

def downsample(img, f):
    return img.resize((img.width // f, img.height // f), Image.LANCZOS)

def text_center(draw, cx, y, s, fnt, fill):
    bb = draw.textbbox((0, 0), s, font=fnt)
    draw.text((cx - (bb[2] - bb[0]) / 2 - bb[0], y), s, font=fnt, fill=fill)

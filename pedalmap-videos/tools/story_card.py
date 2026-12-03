#!/usr/bin/env python3
"""Tarjeta de Story de Instagram (1080x1920 PNG) a partir de un fotograma del vídeo.

Uso:
  python3 story_card.py VIDEO.mp4 SEGUNDO SALIDA.png "LÍNEA GRANDE" "línea pequeña"

Ejemplo:
  python3 story_card.py final/Canal_3_Parte_3.mp4 1.0 final/story_p3.png "EL FINAL YA ESTÁ" "Canal 3 · en el perfil"

El texto va dentro de la imagen (no como sticker), así Buffer la publica sola (los stickers
y el texto añadido en Instagram obligan a publicar a mano). Sin emojis: la fuente no los pinta.
"""
import subprocess, sys, tempfile, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
W, H = 1080, 1920


def wrap(d, text, font, width):
    out, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) <= width:
            cur = t
        else:
            out.append(cur); cur = w
    if cur:
        out.append(cur)
    return out


def main():
    video, t, out, big, small = sys.argv[1:6]
    tmp = os.path.join(tempfile.mkdtemp(), "f.png")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", t, "-i", video, "-frames:v", "1", tmp], check=True)
    im = Image.open(tmp).convert("RGB").resize((W, H))
    bg = im.filter(ImageFilter.GaussianBlur(14))
    dark = Image.new("RGB", (W, H), (0, 0, 0))
    im = Image.blend(bg, dark, 0.55)
    d = ImageDraw.Draw(im)
    # banda roja arriba
    d.rectangle([0, 210, W, 330], fill=(200, 20, 30))
    f0 = ImageFont.truetype(FONT, 64)
    lab = "NUEVO EN @YESTOPASO"
    d.text(((W - d.textlength(lab, font=f0)) / 2, 235), lab, font=f0, fill=(255, 255, 255))
    f1 = ImageFont.truetype(FONT, 108)
    lines = wrap(d, big.upper(), f1, W - 140)
    y = 1180 - len(lines) * 62
    for ln in lines:
        x = (W - d.textlength(ln, font=f1)) / 2
        d.text((x + 4, y + 4), ln, font=f1, fill=(0, 0, 0))
        d.text((x, y), ln, font=f1, fill=(255, 255, 255))
        y += 124
    f2 = ImageFont.truetype(FONT, 54)
    x = (W - d.textlength(small, font=f2)) / 2
    d.text((x, y + 30), small, font=f2, fill=(255, 214, 0))
    f3 = ImageFont.truetype(FONT, 44)
    tip = "Toca el perfil para verlo"
    d.text(((W - d.textlength(tip, font=f3)) / 2, 1640), tip, font=f3, fill=(230, 230, 230))
    im.save(out, optimize=True)
    print(out)


if __name__ == "__main__":
    main()

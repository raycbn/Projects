#!/usr/bin/env python3
"""Teaser de < 15 s a partir de la pieza principal (sin voz nueva).

Uso:
  python3 teaser.py PIEZA.mp4 DESDE HASTA SALIDA.mp4 "Texto final (2 líneas máx.)"

Corta [DESDE, HASTA] (≤ 12 s, normalmente el gancho y la primera escalada) y añade 2 s de tarjeta
con el texto, p. ej. "La historia completa ya está en el canal". Mismo tamaño 1080x1920 a 30 fps.
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
W, H = 1080, 1920


def run(*a):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)


def main():
    src, a, b, out, text = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
    assert b - a <= 12.5, "el corte debe durar 12 s como mucho"
    tmp = tempfile.mkdtemp()
    clip = os.path.join(tmp, "a.mp4")
    run("-ss", f"{a}", "-to", f"{b}", "-i", src, "-vf", "scale=1080:1920,fps=30,format=yuv420p",
        "-af", f"afade=t=out:st={b - a - 0.4}:d=0.4", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
        "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", clip)
    # tarjeta final con el último fotograma desenfocado
    last = os.path.join(tmp, "l.png")
    run("-sseof", "-0.1", "-i", clip, "-frames:v", "1", last)
    im = Image.open(last).convert("RGB").filter(ImageFilter.GaussianBlur(14))
    im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), 0.55)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 84)
    lines = text.split("\n")
    y = H // 2 - len(lines) * 55
    for ln in lines:
        x = (W - d.textlength(ln, font=f)) / 2
        d.text((x + 3, y + 3), ln, font=f, fill=(0, 0, 0))
        d.text((x, y), ln, font=f, fill=(255, 255, 255))
        y += 110
    f2 = ImageFont.truetype(FONT, 52)
    tag = "PedalMap"
    d.text(((W - d.textlength(tag, font=f2)) / 2, y + 40), tag, font=f2, fill=(255, 214, 0))
    card_png = os.path.join(tmp, "c.png")
    im.save(card_png)
    card = os.path.join(tmp, "c.mp4")
    run("-framerate", "30", "-i", card_png, "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo",
        "-vf", "format=yuv420p,loop=-1:1,trim=duration=2", "-t", "2", "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "22", "-c:a", "aac", "-b:a", "160k", "-shortest", card)
    lst = os.path.join(tmp, "l.txt")
    open(lst, "w").write(f"file '{clip}'\nfile '{card}'\n")
    part = out + ".part.mp4"
    run("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", part)
    os.replace(part, out)
    print(out)


if __name__ == "__main__":
    main()

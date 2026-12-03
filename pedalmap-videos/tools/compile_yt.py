#!/usr/bin/env python3
"""Compilación horizontal 1920x1080 para YouTube (vídeo normal, no Short).

Uso:
  python3 compile_yt.py SALIDA.mp4 "Título" parte1.mp4 parte2.mp4[:desde-hasta,...] ...

Cada parte puede llevar rangos (en segundos) que se QUITAN, p. ej. para el «Anteriormente»
y la tarjeta final de las partes intermedias:  t2.mp4:2.0-5.4,58.0-62.4
El vídeo vertical va centrado sobre un fondo desenfocado de sí mismo, con el título y
la marca «yestopasó» en los laterales. Al ser 16:9, YouTube lo trata como vídeo normal
(sus horas de visualización sí cuentan para el Programa de Partners).
"""
import os, subprocess, sys, tempfile, json
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
VW = 608  # 1080 * 9/16
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def dur(f):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "json", f], capture_output=True, text=True).stdout
    return float(json.loads(o)["format"]["duration"])


def keep_ranges(total, cuts):
    keep, t = [], 0.0
    for a, b in sorted(cuts):
        if a > t:
            keep.append((t, a))
        t = max(t, b)
    if t < total:
        keep.append((t, total))
    return keep


def wrap(draw, text, font, width):
    lines, cur = [], ""
    for w in text.split():
        test = (cur + " " + w).strip()
        if draw.textlength(test, font=font) <= width:
            cur = test
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def side_panel(title, out):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    side = (W - VW) // 2 - 80
    f1 = ImageFont.truetype(FONT, 64)
    f2 = ImageFont.truetype(FONT, 44)
    lines = wrap(d, title, f1, side)
    y = H // 2 - len(lines) * 40
    for ln in lines:
        d.text((40 + 2, y + 2), ln, font=f1, fill=(0, 0, 0, 200))
        d.text((40, y), ln, font=f1, fill=(255, 255, 255, 255))
        y += 80
    x2 = (W + VW) // 2 + 40
    d.text((x2 + 2, H // 2 - 28 + 2), "PedalMap", font=f2, fill=(0, 0, 0, 200))
    d.text((x2, H // 2 - 28), "PedalMap", font=f2, fill=(214, 255, 75, 255))
    d.text((x2, H // 2 + 30), "Suscríbete para más", font=ImageFont.truetype(FONT, 30), fill=(230, 230, 230, 255))
    im.save(out)


def main():
    out, title, parts = sys.argv[1], sys.argv[2], sys.argv[3:]
    tmp = tempfile.mkdtemp()
    panel = os.path.join(tmp, "panel.png")
    side_panel(title, panel)
    segs = []
    for i, spec in enumerate(parts):
        f, _, rng = spec.partition(":")
        cuts = [tuple(map(float, r.split("-"))) for r in rng.split(",") if r]
        for j, (a, b) in enumerate(keep_ranges(dur(f), cuts)):
            seg = os.path.join(tmp, f"s{i}_{j}.mp4")
            fc = (f"[0:v]split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
                  f"boxblur=30:3,eq=brightness=-0.25[bg];[b]scale={VW}:{H}[fg];"
                  f"[bg][fg]overlay=(W-w)/2:0[v1];[v1][1:v]overlay=0:0,format=yuv420p,fps=30[v]")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a}", "-to", f"{b}", "-i", f,
                            "-i", panel, "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                            "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", seg], check=True)
            segs.append(seg)
    lst = os.path.join(tmp, "list.txt")
    open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    part = out + ".part.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-c", "copy", "-movflags", "+faststart", part], check=True)
    os.replace(part, out)
    print(out, round(dur(out), 1), "s")


if __name__ == "__main__":
    main()

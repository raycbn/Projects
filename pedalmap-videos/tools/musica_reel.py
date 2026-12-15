"""Pone música propia (sintetizada, sin derechos) y efectos a un reel sin voz.

Uso:
  python3 tools/musica_reel.py entrada.mp4 salida.mp4 [t:efecto[:dur] ...]
Ejemplo:
  python3 tools/musica_reel.py v.mp4 v_audio.mp4 0:wind:2.6 2.6:whoosh 12.4:wind:3.6

Efectos: los de engine/audio.py (wind, whoosh, pop, ding, riser...). El vídeo no se recodifica.
Normaliza a -14 LUFS, como los reels con voz.
"""
import os, sys, subprocess, json
import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "engine"))
import audio as au

SR = au.SR


def music_light(d, seed=0):
    # misma base alegre que engine/ex.py (104 bpm, progresión I-V-vi-IV con pulsos)
    out = np.zeros(int(d * SR))
    beat = 60 / 104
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
            b = au.lp(pluck(ch[0] / 2, 1.2, 0.18), 400); m = min(len(b), len(out) - i); out[i:i + m] += b[:m]
        if k % 2 == 1:
            n = int(0.05 * SR)
            h = au.hp(np.random.default_rng(seed + k).normal(0, 1, n), 6000) * np.exp(-np.arange(n) / SR * 80) * 0.05
            m = min(n, len(out) - i); out[i:i + m] += h[:m]
        k += 1; t += beat / 2
    return out * 0.9


def main():
    src, dst, evs = sys.argv[1], sys.argv[2], sys.argv[3:]
    d = float(json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", src],
                                        capture_output=True, text=True).stdout)["format"]["duration"])
    n = int(d * SR)
    mix = music_light(d)
    for ev in evs:
        parts = ev.split(":")
        t0, name = float(parts[0]), parts[1]
        x = au.GEN[name](float(parts[2])) if len(parts) > 2 else au.GEN[name]()
        i = int(t0 * SR); m = min(len(x), n - i)
        mix[i:i + m] += x[:m] * 0.9
    fi, fo = int(0.15 * SR), int(0.6 * SR)
    mix[:fi] *= np.linspace(0, 1, fi); mix[-fo:] *= np.linspace(1, 0, fo)
    mix = np.tanh(mix * 1.1) * 0.9
    raw = dst + ".raw.wav"; norm = dst + ".wav"
    wavfile.write(raw, SR, (np.stack([mix, mix], 1) * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", str(SR), norm], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", norm, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", dst], check=True)
    os.remove(raw); os.remove(norm)


if __name__ == "__main__":
    main()

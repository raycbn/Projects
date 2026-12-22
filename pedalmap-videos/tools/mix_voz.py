"""Mezcla voz + música propia (por debajo de la voz) + efectos sobre un MP4 mudo. El vídeo no se recodifica.

Uso: python3 tools/mix_voz.py video.mp4 voz.wav salida.mp4 [t:efecto[:dur] ...]
La voz (ya acelerada) entra en el segundo 0,15. Normaliza a -14 LUFS.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(__file__))
from musica_reel import au, music_light, SR

OFF = 0.15
src, voz, dst, evs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
d = float(json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", src],
                                    capture_output=True, text=True).stdout)["format"]["duration"])
n = int(d * SR)
tmp = tempfile.mkdtemp()
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", voz, "-ac", "1", "-ar", str(SR), f"{tmp}/v.wav"], check=True)
v = wavfile.read(f"{tmp}/v.wav")[1].astype(float) / 32768
v *= 0.85 / np.abs(v).max()
voice = np.zeros(n); i = int(OFF * SR); m = min(len(v), n - i); voice[i:i + m] = v[:m]
# envolvente de la voz para agachar la música (con 0,25 s de margen)
w = int(0.25 * SR)
env = np.convolve((np.abs(voice) > 0.02).astype(float), np.ones(w) / w, "same")
music = music_light(d) * (0.75 - 0.53 * np.clip(env * 3, 0, 1))
fx = np.zeros(n)
for ev in evs:
    p = ev.split(":")
    x = au.GEN[p[1]](float(p[2])) if len(p) > 2 else au.GEN[p[1]]()
    i = int(float(p[0]) * SR); m = min(len(x), n - i)
    fx[i:i + m] += x[:m] * 0.3
mix = voice + music + fx
fo = int(0.6 * SR); mix[-fo:] *= np.linspace(1, 0, fo)
mix = np.tanh(mix) * 0.95
wavfile.write(f"{tmp}/mix.wav", SR, (np.stack([mix, mix], 1) * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", f"{tmp}/mix.wav", "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-af", "loudnorm=I=-14.6:TP=-1.5:LRA=11", "-ar", "44100", "-c:a", "aac", "-b:a", "160k",
                "-t", str(d), "-movflags", "+faststart", dst], check=True)
print("ok", dst)

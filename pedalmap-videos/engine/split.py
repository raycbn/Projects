"""Corta la narración el/<parte>.wav en frases (vo/<parte>_<i>.wav) y calcula cuándo suena cada una.

Uso: python3 split.py <parte> [<parte>...] [--target 60] [--print]
- Alinea frases (lines.T) con islas de voz contando sílabas (align.py).
- overrides.json opcional: {"t3": {"5": [22.70, null], "4": [null, 22.34]}}  (inicio/fin en segundos)
- --target 60: estira las pausas para que el CTA final empiece ~60 - dur_cta - 1.2 s (suspense).
  --target 0: deja las pausas naturales (curiosidades).
Escribe vo/vt.json y vo/durs.json (acumulando partes).
"""
import json, os, subprocess, sys, soundfile as sf, align

args = sys.argv[1:]
target = 60.0
if "--target" in args:
    i = args.index("--target"); target = float(args[i + 1]); del args[i:i + 2]
parts = args
OV = json.load(open("overrides.json")) if os.path.exists("overrides.json") else {}
vt = json.load(open("vo/vt.json")) if os.path.exists("vo/vt.json") else {}
durs = json.load(open("vo/durs.json")) if os.path.exists("vo/durs.json") else {}
os.makedirs("vo", exist_ok=True)
for p in parts:
    sg = align.align(p)
    for k, (a, b) in OV.get(p, {}).items():
        k = int(k); A, Bb = sg[k]
        sg[k] = (a if a is not None else A, b if b is not None else Bb)
    n = len(sg)
    x, sr = sf.read(f"el/{p}.wav")
    for k, (a, b) in enumerate(sg):
        print(f"{p} {k:2d} {a:6.2f}-{b:6.2f} syl={align.syl(align.spoken(p, k)):3d}  {align.T[p][k]}")
        a0 = max(0, a - 0.04); d = b - a0 + 0.08
        sf.write("/tmp/seg.wav", x[int(a0 * sr):int((a0 + d) * sr)], sr)
        o = f"vo/{p}_{k}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/seg.wav", "-af",
                        "highpass=f=70,afade=t=in:d=0.02,afade=t=out:st=%.3f:d=0.04,loudnorm=I=-16:TP=-1.5" % (d - 0.04),
                        "-ar", "44100", "-ac", "1", o], check=True)
        i = sf.info(o); durs[f"{p}_{k}"] = i.frames / i.samplerate
    ng = [max(0.12, sg[k + 1][0] - sg[k][1]) for k in range(n - 1)]
    ds = [durs[f"{p}_{k}"] for k in range(n)]
    natural_last = 0.3 + sum(ds[:-1]) + sum(ng)
    e = 0.0
    if target > 0:
        e = min(0.9, max(0, (target - ds[-1] - 1.2 - natural_last) / (n - 1)))
    t = 0.3; L = []
    for k in range(n):
        L.append(round(t, 2)); t += ds[k] + (ng[k] + e if k < n - 1 else 0)
    vt[p] = L
    print(p, "extra gap", round(e, 2), "CTA start", L[-1], "VO end", round(L[-1] + ds[-1], 2))
json.dump(vt, open("vo/vt.json", "w")); json.dump(durs, open("vo/durs.json", "w"))

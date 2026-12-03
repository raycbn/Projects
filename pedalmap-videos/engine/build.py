import os, sys, subprocess, json, importlib, time
from multiprocessing import Pool
import engine, audio

OUT = "__PROJ__/out/"
os.makedirs(OUT, exist_ok=True)
PART = None

def _render(i):
    start, dur, fn = PART.SHOTS[i]
    if hasattr(fn, "dur"):
        fn.dur = dur
    path = f"{OUT}{PART.NAME}_s{i:02d}.mp4"
    engine.render_shot(path, dur, fn, start, PART.SUBS)
    return path

def build(name, only=None, frames=None):
    global PART
    PART = importlib.import_module(name)
    tot = sum(d for _, d, _ in PART.SHOTS)
    print(name, "total", round(tot, 3))
    if frames is not None:  # preview stills at global times
        for tg in frames:
            for i, (s, d, fn) in enumerate(PART.SHOTS):
                if s <= tg < s + d:
                    if hasattr(fn, "dur"):
                        fn.dur = d
                    fr = fn(tg - s, tg, int(tg * 30))
                    txt = None
                    for (a, b, t) in PART.SUBS:
                        if a <= tg < b:
                            txt = t
                    fr = engine.subtitle(fr, txt)
                    fr.save(f"{OUT}{name}_f{tg:05.2f}.png")
        return
    idx = list(range(len(PART.SHOTS))) if only is None else only
    t0 = time.time()
    with Pool(2) as p:
        p.map(_render, idx, chunksize=1)
    print("shots", round(time.time() - t0, 1))
    lst = OUT + name + "_list.txt"
    with open(lst, "w") as f:
        for i in range(len(PART.SHOTS)):
            f.write(f"file '{OUT}{name}_s{i:02d}.mp4'\n")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", OUT + name + "_v.mp4"], check=True)
    wav = OUT + name + "_a.wav"
    audio.mix(wav, tot, PART.VO, [tuple([e[0], e[1], dict(e[2])]) if len(e) > 2 else e for e in PART.SFX], PART.INTENSITY, getattr(PART, "HEART", None), seed=hash(name) % 100)
    final = OUT + PART.TITLE + ".mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT + name + "_v.mp4", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final], check=True)
    print("done", final)

if __name__ == "__main__":
    name = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] == "frames":
        build(name, frames=[float(x) for x in sys.argv[3:]])
    elif len(sys.argv) > 2 and sys.argv[2] == "audio":
        PART = importlib.import_module(name)
        tot = sum(d for _, d, _ in PART.SHOTS)
        wav = OUT + name + "_a.wav"
        audio.mix(wav, tot, PART.VO, [tuple([e[0], e[1], dict(e[2])]) if len(e) > 2 else e for e in PART.SFX], PART.INTENSITY, getattr(PART, "HEART", None))
        final = OUT + PART.TITLE + ".mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT + name + "_v.mp4", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", final], check=True)
    elif len(sys.argv) > 2:
        build(name, only=[int(x) for x in sys.argv[2:]])
    else:
        build(name)

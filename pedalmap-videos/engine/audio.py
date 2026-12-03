"""Synthesised suspense music + SFX and the final mix."""
import numpy as np
import subprocess
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(3)

def t_(d):
    return np.arange(int(d * SR)) / SR

def lp(x, f, o=4):
    return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)

def hp(x, f, o=4):
    return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)

def bp(x, a, b, o=2):
    return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)

def env(n, a, r, curve=4.0):
    e = np.ones(n)
    na = max(1, int(a * SR))
    e[:na] = np.linspace(0, 1, na)
    tt = np.arange(n - na) / SR
    e[na:] = np.exp(-tt * curve / max(r, 1e-3))
    return e

_IR = None
def reverb(x, wet=0.3, dur=2.2):
    global _IR
    if _IR is None:
        n = int(dur * SR)
        ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR * 3.2)
        ir = lp(ir, 6000)
        _IR = ir / np.sqrt(np.sum(ir ** 2))
    y = fftconvolve(x, _IR)[: len(x) + int(dur * SR)]
    out = np.zeros(len(y)); out[: len(x)] += x * (1 - wet * 0.5)
    return out + y * wet

# ---------------------------------------------------------------- SFX
def vibrate(d=0.75, pulses=2):
    out = np.zeros(int(d * SR))
    pl = d / (pulses * 1.6)
    for k in range(pulses):
        st = int(k * pl * 1.6 * SR)
        tt = t_(pl)
        m = np.sign(np.sin(2 * np.pi * 165 * tt)) * 0.5 + np.sin(2 * np.pi * 330 * tt) * 0.3
        rattle = rng.normal(0, 1, len(tt)) * (np.sin(2 * np.pi * 41 * tt) > 0.3)
        s = lp(m, 900) * 0.8 + bp(rattle, 1500, 5000) * 0.25
        e = np.minimum(1, np.minimum(tt / 0.01, (pl - tt) / 0.02))
        out[st:st + len(tt)] += s * e
    return out * 0.5

def ding(vol=1.0):
    tt = t_(1.2)
    s = np.zeros_like(tt)
    for f0, st in ((1318.5, 0.0), (1975.5, 0.09)):
        k = tt >= st
        u = tt[k] - st
        s[k] += (np.sin(2 * np.pi * f0 * u) + 0.25 * np.sin(4 * np.pi * f0 * u)) * np.exp(-u * 7)
    return reverb(s * 0.35 * vol, 0.25, 1.0)

def heartbeat(vol=1.0):
    out = np.zeros(int(0.7 * SR))
    for st, a in ((0.0, 1.0), (0.24, 0.75)):
        tt = t_(0.18)
        f = 62 * np.exp(-tt * 6) + 38
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) * np.exp(-tt * 22) * a
        i = int(st * SR); out[i:i + len(s)] += s
    return lp(out, 200) * 1.3 * vol

def boom(vol=1.0):
    tt = t_(3.0)
    f = 90 * np.exp(-tt * 3) + 32
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.6)
    n = lp(rng.normal(0, 1, len(tt)), 400) * np.exp(-tt * 5) * 0.8
    return reverb((s + n) * 0.9 * vol, 0.35, 2.5)

def stinger(vol=1.0):
    tt = t_(2.4)
    s = np.zeros_like(tt)
    for f0 in (233.1, 246.9, 349.2, 370.0, 493.9, 523.3, 740, 784):
        vib = 1 + 0.004 * np.sin(2 * np.pi * 6.2 * tt + rng.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
        saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
        s += saw
    s = lp(s, 3500) / 8
    e = np.minimum(1, tt / 0.015) * np.exp(-tt * 1.4)
    return reverb(s * e * 0.8 * vol, 0.45, 2.5)

def whoosh(d=0.5, vol=1.0):
    tt = t_(d)
    n = rng.normal(0, 1, len(tt))
    out = np.zeros_like(tt)
    for i in range(0, len(tt), 512):
        pass
    fc = 300 + 3000 * (tt / d) ** 2
    # approximate sweep by blending band passes
    a = bp(n, 200, 800); b = bp(n, 800, 2500); c = bp(n, 2500, 7000)
    x = tt / d
    s = a * (1 - x) + b * np.sin(np.pi * x) + c * x
    e = np.sin(np.pi * np.clip(x, 0, 1)) ** 2
    return s * e * 0.35 * vol

def riser(d=1.5, vol=1.0):
    tt = t_(d)
    f = 120 * (1 + 3 * (tt / d) ** 2)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + bp(rng.normal(0, 1, len(tt)), 2000, 8000) * 0.4
    return s * (tt / d) ** 2 * 0.5 * vol

def knock(vol=1.0):
    tt = t_(0.5)
    n = hp(rng.normal(0, 1, len(tt)), 1500) * np.exp(-tt * 90)
    ring = np.sin(2 * np.pi * 2300 * tt) * np.exp(-tt * 40) * 0.5 + np.sin(2 * np.pi * 180 * tt) * np.exp(-tt * 30)
    return reverb((n + ring) * 0.7 * vol, 0.3, 0.8)

def click(vol=1.0):
    tt = t_(0.08)
    return hp(rng.normal(0, 1, len(tt)), 2000) * np.exp(-tt * 200) * 0.5 * vol

def glitch(d=0.35, vol=1.0):
    tt = t_(d)
    n = rng.normal(0, 1, len(tt)) * (np.sin(2 * np.pi * 23 * tt) > 0)
    s = bp(n, 800, 6000) * 0.4 + np.sign(np.sin(2 * np.pi * 60 * tt)) * 0.15
    return s * vol

def wind(d, vol=1.0):
    n = rng.normal(0, 1, int(d * SR))
    s = lp(n, 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t_(d)))
    e = np.minimum(1, np.minimum(t_(d) / 0.8, (d - t_(d)) / 0.6))
    return s * e * 0.5 * vol

def tape_stop(vol=1.0):
    tt = t_(0.6)
    f = 300 * (1 - tt / 0.6) + 20
    return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.12 * (1 - tt / 0.6) * vol

def buzzer(d=1.0, vol=1.0):
    tt = t_(d)
    f = np.where((tt * 6) % 1 < 0.5, 880, 660)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sign(np.sin(ph)) * 0.35 + np.sin(ph) * 0.3
    s = bp(s, 300, 3500)
    e = np.minimum(1, np.minimum(tt / 0.01, (d - tt) / 0.03))
    return reverb(s * e * 0.45 * vol, 0.25, 1.0)

def wood_knock(vol=1.0):
    tt = t_(0.6)
    s = np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 28) + lp(rng.normal(0, 1, len(tt)), 900) * np.exp(-tt * 60) * 0.8
    return reverb(s * 0.9 * vol, 0.3, 1.2)

def static(d=0.5, vol=1.0):
    tt = t_(d)
    return hp(rng.normal(0, 1, len(tt)), 1500) * 0.18 * vol * np.minimum(1, (d - tt) / 0.05)

def water(d=4.0, vol=1.0):
    tt = t_(d)
    n = rng.normal(0, 1, len(tt))
    s = bp(n, 900, 5000) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * tt + rng.uniform(0, 6)))
    e = np.minimum(1, np.minimum(tt / 0.3, (d - tt) / 0.3))
    return s * e * 0.12 * vol

def pop(vol=1.0):
    tt = t_(0.25)
    f = 900 + 600 * np.exp(-tt * 40)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 25)
    return s * 0.35 * vol

def crackle(d=4.0, vol=1.0):
    n = np.zeros(int(d * SR))
    for i in range(int(d * 25)):
        p = rng.integers(0, len(n) - 400)
        n[p:p + 300] += rng.normal(0, 1, 300) * np.exp(-np.arange(300) / 40) * rng.uniform(0.2, 1)
    return hp(n, 1200) * 0.15 * vol + lp(rng.normal(0, 1, len(n)), 300) * 0.05 * vol

def car_hum(d=4.0, vol=1.0):
    tt = t_(d)
    s = lp(rng.normal(0, 1, len(tt)), 180) * 0.5 + np.sin(2 * np.pi * 42 * tt) * 0.15
    e = np.minimum(1, np.minimum(tt / 0.5, (d - tt) / 0.5))
    return s * e * 0.5 * vol

def door_slam(vol=1.0):
    tt = t_(0.8)
    s = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 12) + lp(rng.normal(0, 1, len(tt)), 600) * np.exp(-tt * 25)
    return reverb(s * 0.8 * vol, 0.2, 0.6)

# ---------------------------------------------------------------- music bed
def music(d, intensity_fn, seed=0):
    r = np.random.default_rng(seed)
    tt = t_(d)
    inten = np.array([intensity_fn(x) for x in np.arange(0, d, 0.05)])
    inten = np.interp(tt, np.arange(len(inten)) * 0.05, inten)
    s = np.zeros_like(tt)
    for f0, a in ((55, 0.5), (55.4, 0.4), (82.4, 0.3), (110.3, 0.18), (116.5, 0.08)):
        s += np.sin(2 * np.pi * f0 * tt + r.uniform(0, 6)) * a * (0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * tt + r.uniform(0, 6)))
    s = lp(s, 300)
    pad = np.zeros_like(tt)
    for f0 in (440, 466.2, 659.3, 698.5):
        pad += np.sin(2 * np.pi * f0 * tt + r.uniform(0, 6)) * (0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(0.05, 0.15) * tt))
    pad = lp(pad, 2000) * 0.05
    air = bp(r.normal(0, 1, len(tt)), 300, 1200) * 0.08
    # slow ticking clock
    tick = np.zeros_like(tt)
    for k in np.arange(0.0, d, 1.0):
        i = int(k * SR); n = int(0.03 * SR)
        if i + n < len(tick):
            tick[i:i + n] += hp(r.normal(0, 1, n), 3000) * np.exp(-np.arange(n) / SR * 150) * 0.12
    out = s * (0.5 + 0.5 * inten) + pad * (0.3 + 1.2 * inten) + air * (0.5 + inten) + tick * (0.4 + 0.6 * inten)
    return out * 0.4

# ---------------------------------------------------------------- mix
def clink(vol=1.0):
    tt = t_(0.6)
    s = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) * a for f, d, a in ((2350, 9, 1), (3720, 14, 0.6), (5230, 20, 0.4), (1180, 7, 0.3)))
    return s * 0.22 * vol

def brew(d=3.0, vol=1.0):
    tt = t_(d)
    n = rng.normal(0, 1, len(tt))
    g = (np.sin(2 * np.pi * 3.3 * tt) > 0.3).astype(float) * 0.7 + 0.3
    s = lp(n, 500) * g + bp(n, 2000, 6000) * 0.15
    e = np.minimum(1, np.minimum(tt / 0.4, (d - tt) / 0.4))
    return s * e * 0.25 * vol

def marker(vol=1.0):
    tt = t_(0.9)
    n = rng.normal(0, 1, len(tt))
    g = np.abs(np.sin(2 * np.pi * 2.2 * tt))
    return bp(n, 2500, 7000) * g * np.minimum(1, (0.9 - tt) / 0.1) * 0.12 * vol


def musicbox(d=4.0, vol=1.0, detune=0.0):
    """Creepy music-box lullaby (slightly detuned), for baby monitors / toys."""
    notes = [76, 74, 71, 74, 76, 76, 76, 74, 74, 74, 76, 79, 79]
    out = np.zeros(int(SR * d))
    step = 0.32
    for i, n in enumerate(notes * 3):
        st = i * step
        if st >= d - 0.05:
            break
        f = 440 * 2 ** ((n - 69 + detune * np.sin(i)) / 12)
        tt = t_(min(1.2, d - st))
        tone = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * 2 * f * tt) + 0.2 * np.sin(2 * np.pi * 3.01 * f * tt)) * np.exp(-tt * 3.2)
        a = int(st * SR); out[a:a + len(tone)] += tone[:len(out) - a]
    return out * 0.12 * vol


GEN = dict(vibrate=vibrate, ding=ding, heartbeat=heartbeat, boom=boom, stinger=stinger, whoosh=whoosh, riser=riser,
           knock=knock, click=click, buzzer=buzzer, wood_knock=wood_knock, static=static, water=water, pop=pop, crackle=crackle, car_hum=car_hum, door_slam=door_slam, glitch=glitch, wind=wind, tape_stop=tape_stop, clink=clink, brew=brew, marker=marker, musicbox=musicbox)

def load_vo(f):
    sr, x = wavfile.read(f)
    x = x.astype(np.float32) / 32768
    if x.ndim > 1:
        x = x.mean(1)
    assert sr == SR
    return x

def mix(out_wav, dur, vo, sfx, intensity_fn, heart=None, music_vol=1.0, seed=0):
    n = int(dur * SR)
    bus_m = music(dur, intensity_fn, seed) * music_vol
    bus_s = np.zeros(n + SR * 4)
    bus_v = np.zeros(n + SR * 4)
    for (t0, f) in vo:
        x = load_vo(f)
        i = int(t0 * SR); bus_v[i:i + len(x)] += x
    for ev in sfx:
        t0, name = ev[0], ev[1]
        kw = ev[2] if len(ev) > 2 else {}
        vol = kw.pop("vol", 1.0)
        x = GEN[name](**kw) * vol
        i = int(t0 * SR)
        m = min(len(x), len(bus_s) - i)
        bus_s[i:i + m] += x[:m]
    if heart:
        for (t0, t1, bpm0, bpm1, vol) in heart:
            t = t0
            while t < t1:
                x = heartbeat(vol)
                i = int(t * SR); bus_s[i:i + len(x)] += x[: len(bus_s) - i]
                bpm = bpm0 + (bpm1 - bpm0) * (t - t0) / max(1e-3, t1 - t0)
                t += 60 / bpm
    bus_s, bus_v = bus_s[:n], bus_v[:n]
    # duck music under voice
    venv = lp(np.abs(bus_v), 8, 2)
    duck = 1 - 0.55 * np.clip(venv / 0.05, 0, 1)
    mixd = bus_m * duck + bus_s * 0.9 + bus_v * 1.0
    fo = int(0.3 * SR)
    mixd[-fo:] *= np.linspace(1, 0, fo)
    mixd = np.tanh(mixd * 1.1) * 0.9
    st = np.stack([mixd, mixd], 1)
    wavfile.write(out_wav + ".raw.wav", SR, (st * 32767).astype(np.int16))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_wav + ".raw.wav", "-af", "loudnorm=I=-14:TP=-1.0:LRA=11", "-ar", str(SR), out_wav], check=True)

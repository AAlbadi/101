# "The Flagpole War" soundtrack: an original light comedic march score + synthesized SFX, mixed under the voice.
# Picture times come from the frame plan in src/videos/flagpole/story.ts (30 fps); the voice is flagpole/voice/voice.wav.
# Mix rule: voice unchanged, music +3 dB, SFX -6 dB (from their reference levels), music ducked under the words.
import json, os, sys
import numpy as np
from dsp import (SR, ns, tt, rng, lp, hp, bp, pan, st, place, fades, dbg, make_ir, convolve_st, integrated, momentary_max,
                 true_peak, read_wav, write_wav, colored, smooth_noise, phase, modal)
import instruments as I
import sfx_gen as G

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FPS = 30
TOTAL = 2058
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS
F = I.m2f
R = rng(1953)


class Bus:
    def __init__(self):
        self.x = np.zeros((2, N))

    def add(self, y, t, p=0.0, g=1.0):
        y = np.asarray(y, float)
        place(self.x, pan(y, p) if y.ndim == 1 else y, t, g)


mus, sfx, amb = Bus(), Bus(), Bus()

# ======================================================================= music
Q = 0.5
CH = {  # (bass root midi, chord tones midi)
    "F": (41, [57, 60, 65]), "C": (36, [55, 60, 64]), "C7": (36, [58, 60, 64]), "Bb": (34, [58, 62, 65]),
    "Dm": (38, [57, 62, 65]), "Gm": (43, [58, 62, 67]), "A": (33, [57, 61, 64]), "Am": (33, [57, 60, 64]),
}


def oompah(t0, bars, chords, vel=0.55, pah=True, snare=False):
    for b in range(bars):
        ch = chords[b % len(chords)]
        root, tones = CH[ch]
        for beat in range(4):
            t = t0 + (b * 4 + beat) * Q
            if t >= DUR:
                return
            if beat % 2 == 0:
                mus.add(I.brass(F(root + (0 if beat == 0 else 7)), 0.32, vel, R, "tuba"), t, -0.1)
            elif pah:
                for m in tones:
                    mus.add(I.pluck(F(m), 0.33 * vel, R, 0.5, 0.4), t, 0.25)
            if snare and beat in (1, 3):
                mus.add(I.snare(0.35 * vel, R), t, 0.15)


def line(t0, notes, fn="glock", vel=0.5, p=0.2, transpose=0):
    """notes: (beat offset, length in beats, midi)"""
    for (b, d, m) in notes:
        t = t0 + b * Q
        if t >= DUR:
            continue
        f = F(m + transpose)
        if fn == "glock":
            y = I.glock(f, vel, R, 1.2)
        elif fn == "pluck":
            y = I.pluck(f, vel, R, 0.7, 0.6)
        elif fn == "fife":
            y = I.fife(f, d * Q * 0.92, vel, R)
        elif fn == "horn":
            y = I.brass(f, d * Q * 0.9, vel, R, "horn")
        elif fn == "vibes":
            y = I.vibes(f, vel, R, 1.6)
        else:
            y = I.brass(f, d * Q * 0.95, vel, R, "tuba")
        mus.add(y, t, p)


# our tune (F major): a bouncy 4-bar phrase
TUNE = [(0, 1, 72), (1, .5, 72), (1.5, .5, 74), (2, 1, 76), (3, 1, 72), (4, 1, 77), (5, .5, 76), (5.5, .5, 74), (6, 2, 72),
        (8, 1, 70), (9, .5, 70), (9.5, .5, 72), (10, 1, 74), (11, 1, 70), (12, 1, 72), (13, 1, 67), (14, 2, 65)]
TUNE_MINOR = [(b, d, m - (1 if m in (76, 69, 81) else 0)) for (b, d, m) in TUNE]

# --- hook: drum roll, "war..." hit, "flagpoles" fanfare, flash
for t, v in I.snare_roll(0.15, 1.85, 0.12, 0.55, R):
    mus.add(I.snare(v, R, 0.2, buzz=True), t, 0.1)
mus.add(I.timpani(F(38), 0.9, R), fr(56), 0)
for m in (50, 53, 57):
    mus.add(I.brass(F(m), 0.6, 0.6, R, "stab"), fr(56), -0.2)
for k, (m, d) in enumerate([(60, 0.18), (65, 0.55)]):
    for o in (0, 4, 7):
        mus.add(I.brass(F(m + o), d, 0.7, R, "stab"), fr(78) + k * 0.2, 0.1)
mus.add(I.cymbal(0.7, R, 2.6), fr(112), 0)
# --- setting: the band strolls in (F major)
oompah(fr(112), 7, ["F", "F", "C7", "F", "Bb", "F", "C7"], 0.42)
line(fr(112) + 2 * Q * 4, TUNE, "glock", 0.38)
line(fr(112) + 2 * Q * 4, TUNE, "pluck", 0.28, -0.2, -12)
# --- farmers: pastoral (no tuba)
for k in range(10):
    t = fr(392) + k * Q * 0.75
    m = [65, 69, 72, 77, 72, 69][k % 6]
    mus.add(I.pluck(F(m), 0.35, R, 1.0, 0.4), t, 0.3 * ((k % 3) - 1))
line(fr(392) + 1.0, [(0, 1, 77), (1, 1, 76), (2, 2, 72), (4, 1, 74), (5, 1, 72)], "vibes", 0.3)
# --- North village: same tune, minor, heavier band with snare
oompah(fr(480), 3, ["Dm", "Gm", "A"], 0.55, snare=True)
line(fr(480), TUNE_MINOR[:9], "horn", 0.4, 0.15, -12)
for k, m in enumerate([84, 88, 91, 96]):  # lights on: sparkle
    mus.add(I.glock(F(m), 0.4, R, 1.4), fr(552) + k * 0.06, 0.4 - 0.25 * k)
# --- the pole war: march restarts, rising slide on each pole, huge hits when they top out
oompah(fr(663), 3, ["F", "C7", "F"], 0.5, snare=True)
line(fr(663), TUNE[:7], "fife", 0.32, 0.2)


def riser(t0, t1, m0, m1, vel, kind="fife"):
    n = int((t1 - t0) / 0.06)
    for k in range(n):
        m = m0 + (m1 - m0) * k / max(1, n - 1)
        mus.add(I.fife(F(m), 0.07, vel * (0.6 + 0.4 * k / n), R) if kind == "fife" else I.brass(F(m), 0.08, vel, R, "horn"), t0 + k * 0.06, 0.1)


riser(fr(706), fr(754), 60, 84, 0.35)
mus.add(I.timpani(F(41), 0.9, R), fr(756), 0)
for m in (53, 57, 60, 65):
    mus.add(I.brass(F(m), 0.7, 0.7, R, "stab"), fr(756), 0)
mus.add(I.cymbal(0.55, R, 2.0), fr(756), 0.2)
oompah(fr(771), 1, ["Dm"], 0.6, snare=True)
riser(fr(784), fr(842), 50, 86, 0.45, "brass")
for t, v in I.snare_roll(fr(784), fr(843), 0.2, 0.8, R):
    mus.add(I.snare(v, R, 0.2, buzz=True), t, -0.1)
mus.add(I.timpani(F(38), 1.0, R), fr(844), 0)
mus.add(I.timpani(F(31), 0.9, R), fr(844) + 0.02, 0)
for m in (38, 50, 53, 57, 62):
    mus.add(I.brass(F(m), 1.1, 0.85, R, "stab"), fr(844), 0)
mus.add(I.cymbal(0.85, R, 2.8), fr(844), -0.2)
# haul: plodding tuba, one note per heave
for k in range(6):
    t = fr(858) + k * 0.6
    mus.add(I.brass(F([38, 36, 34, 33, 31, 29][k]), 0.45, 0.6, R, "tuba", fall=0.4), t, -0.1)
mus.add(I.timpani(F(29), 1.0, R), fr(927), 0)
# --- telescope: mysterious pizzicato + vibes
for k, m in enumerate([62, 65, 69, 68, 62, 65, 69, 70, 62, 65, 69, 68, 62, 65, 69, 70]):
    t = fr(951) + k * 0.5
    if t < fr(1190):
        mus.add(I.pluck(F(m - 12), 0.35, R, 0.6, 0.3), t, -0.2)
for t, m in [(fr(1017), 81), (fr(1071), 80), (fr(1122), 81)]:
    mus.add(I.vibes(F(m), 0.3, R, 2.0), t, 0.3)
# --- golden: proud swell on "Luckily", sad trombone on "Unluckily"
for m in (41, 53, 57, 60, 65):
    mus.add(I.brass(F(m), 2.4, 0.42, R, "soft"), fr(1228), 0)
mus.add(I.glock(F(84), 0.4, R, 2.0), fr(1230), 0.3)
for k, m in enumerate([58, 57, 56, 55]):
    mus.add(I.brass(F(m - 12), 0.5 if k < 3 else 1.3, 0.55, R, "horn", fall=0.5 if k == 3 else 0.15), fr(1325) + 0.12 + k * 0.48, 0)
# --- explanation: light pizzicato walking theme
oompah(fr(1403), 5, ["F", "Dm", "Gm", "C7", "F"], 0.32)
line(fr(1403) + 2.0, TUNE[:12], "pluck", 0.35, 0.2)
mus.add(I.glock(F(96), 0.35, R, 1.0), fr(1605), 0.3)
line(fr(1662), [(0, 1, 77), (1, 1, 81), (2, 1, 84), (3, 1, 89)], "glock", 0.35)
# --- the South relaxes: lazy vibes
for k, m in enumerate([65, 69, 72, 76, 74, 72]):
    mus.add(I.vibes(F(m), 0.32, R, 1.8), fr(1725) + k * 0.6, 0.2 * ((k % 3) - 1))
mus.add(I.brass(F(41), 1.2, 0.3, R, "soft"), fr(1725), 0)
mus.add(I.brass(F(46), 1.2, 0.3, R, "soft"), fr(1782), 0)
# --- proud North fanfare -> record stop on "until 2010"
oompah(fr(1815), 2, ["F", "C7"], 0.5, snare=True)
line(fr(1815), TUNE[:8], "horn", 0.45, 0.1, -12)
# --- four pops, rising
for k, f0 in enumerate([1945, 1958, 1968, 1979]):
    mus.add(I.glock(F(79 + 4 * k), 0.45, R, 1.0), fr(f0 + 14), 0.4 * (k - 1.5) / 1.5)
# --- "None of them are in Korea": a lonely, deflated tuba
mus.add(I.brass(F(41), 0.5, 0.5, R, "tuba"), fr(2003), 0)
mus.add(I.brass(F(36), 1.3, 0.5, R, "tuba", fall=0.6), fr(2003) + 0.5, 0)
mus.add(I.glock(F(77), 0.25, R, 2.0), fr(2040), 0.2)

# the record-scratch stop: silence the music from "until" for half a second
SCRATCH = fr(1902)
i0, i1 = ns(SCRATCH - 0.02), ns(SCRATCH + 0.9)
mus.x[:, i0:i1] *= np.linspace(1, 0, i1 - i0) ** 6

# ======================================================================= SFX
def S(*parts):
    """sum mono signals of different lengths"""
    n = max(len(np.asarray(x)) for x in parts)
    y = np.zeros(n)
    for x in parts:
        x = np.asarray(x, float); y[:len(x)] += x
    return y


def thud(dur=0.6, f0=55, r=R):
    t = tt(dur)
    return np.exp(-t / 0.12) * np.sin(phase(f0 * (1 + 0.6 * np.exp(-t / 0.02)))) + lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.03)


def ratchet(dur, rate, r=R):
    times = np.arange(0, dur, 1 / rate)
    y = np.zeros(ns(dur) + ns(0.05))
    for t in times:
        c = modal(0.04, [(r.uniform(2200, 2800), 0.6, 0.006), (r.uniform(4300, 5200), 0.4, 0.004)], r)
        i = ns(t); y[i:i + len(c)] += c
    return y


def click(r=R, f=3200):
    return S(modal(0.06, [(f, 1.0, 0.004), (f * 1.7, 0.5, 0.003)], r), hp(r.standard_normal(ns(0.06)), 2000) * np.exp(-tt(0.06) / 0.001) * 0.5)


def scratch(r=R):
    d = 0.45
    t = tt(d)
    f = 900 + 700 * np.sin(np.pi * t / d * 1.5)
    return bp(r.standard_normal(len(t)), 300, 4000) * (0.5 + 0.5 * np.sin(phase(f / 60))) * np.exp(-t / 0.25)


def buzzhum(dur, r=R):
    t = tt(dur)
    return (np.sin(2 * np.pi * 100 * t) * 0.5 + np.sin(2 * np.pi * 200 * t) * 0.3 + np.sin(2 * np.pi * 300 * t) * 0.2) * 0.15 * np.clip(t / 0.05, 0, 1)


def megaphone(dur, r):
    """a far-off propaganda broadcast: shouted babble through a horn (band-limited, clipped, with a slap echo)"""
    y = G.babble(dur, r, 140, 1.05, rate=5.0, active=0.9) + G.babble(dur, r, 220, 1.15, rate=4.0, active=0.6) * 0.5
    y = bp(y, 450, 3200, 2)
    y = np.tanh(y / (np.abs(y).max() + 1e-9) * 3.0)
    e = np.zeros_like(y); d = ns(0.11); e[d:] = y[:-d] * 0.35
    return y + e


# beds: breeze + birds all film (no birds through the telescope / empty street), flag flutter where flags fly
amb.add(G.breeze(DUR, R, 1.0, 0.18, 900), 0)
for a, b in [(0, 31.7), (41.0, DUR)]:
    amb.add(G.bird_chirps(b - a, R, 0.35), a, 0.3, 0.5)
for a, b in [(fr(74), fr(112)), (fr(752), fr(951)), (fr(1230), fr(1403)), (fr(1815), DUR)]:
    amb.add(G.flag_flutter(b - a, R), a, 0.2, 0.6)
for a, b, k in [(fr(1192), fr(1230), 1.8), (fr(1017), fr(1192), 0.5)]:  # hollow wind in the empty town
    amb.add(G.breeze(b - a, R, k, 0.4, 600), a)

ev = []  # (t, name, signal, pan, gain dB)
ev.append((fr(112) - 0.35, "flash whoosh", G.whoosh(0.5, R, 0.35, 400, 2600), 0, 0))
ev.append((fr(291) - 0.2, "aerial whoosh", G.whoosh(0.6, R, 0.25, 300, 1800), -0.3, -6))
for k in range(5):  # paddy splashes as the farmers plant
    ev.append((fr(392) + 0.3 + k * 0.55, "paddy plant", bp(R.standard_normal(ns(0.15)), 600, 5000) * np.exp(-tt(0.15) / 0.03), 0.3 * (k % 3 - 1), -10))
ev.append((fr(552), "lights clunk", S(thud(0.4, 90) * 0.6, click(R, 1800)), 0, -4))
ev.append((fr(552) + 0.05, "lights hum", buzzhum(fr(578) - fr(552) - 0.05), 0, -8))
ev.append((fr(578), "loudspeaker", megaphone(fr(636) - fr(578), R) * np.clip(tt(fr(636) - fr(578)) / 0.05, 0, 1), 0, 0))
ev.append((fr(636), "muffled broadcast", lp(megaphone(fr(663) - fr(636), R), 900) * 0.5, -0.2, -2))
ev.append((fr(704), "pole ratchet S", ratchet(fr(756) - fr(704), 22), 0, -4))
ev.append((fr(706), "pole whoosh S", G.whoosh(fr(756) - fr(706), R, fr(756) - fr(706) - 0.1, 300, 3000, tail=0.1), 0, -2))
ev.append((fr(756), "pole clank S", S(thud(0.7, 70), G.clink(R, 1400, 0.4)), 0, 0))
ev.append((fr(754), "flag snap S", bp(R.standard_normal(ns(0.2)), 400, 4000) * np.exp(-tt(0.2) / 0.04), 0.3, -4))
ev.append((fr(784), "pole ratchet N", ratchet(fr(844) - fr(784), 30), 0, -2))
ev.append((fr(784), "pole whoosh N", G.whoosh(fr(844) - fr(784), R, fr(844) - fr(784) - 0.1, 200, 3500, tail=0.12), 0, 0))
ev.append((fr(844), "pole boom N", S(thud(1.2, 45) * 1.3, G.clink(R, 900, 0.6)), 0, 2))
ev.append((fr(842), "flag snap N", bp(R.standard_normal(ns(0.3)), 300, 3500) * np.exp(-tt(0.3) / 0.06), -0.3, -2))
for k in range(6):  # haul: rope creak + grunt per heave
    t = fr(858) + 0.15 + k * 0.6
    ev.append((t, "rope creak", G.creak(0.35, R, 140, 220), 0.2, -8))
    ev.append((t + 0.05, "grunt", G.oof(R, ["ugh", "oof"][k % 2]), 0.3 * ((k % 3) - 1), -8))
ev.append((fr(927), "heavy flag thud", thud(0.9, 40) * 1.4, 0, 0))
ev.append((fr(985), "scope focus", G.creak(0.3, R, 400, 600, G.SMALLMETAL, rough=0.05, noise=0.01) * 0.5, -0.3, -8))
ev.append((fr(1017) - 0.15, "scope whoosh", G.whoosh(0.35, R, 0.2, 600, 3000), 0, -6))
for t in [fr(1060), fr(1110)]:
    ev.append((t, "scope pan", G.whoosh(0.5, R, 0.3, 500, 1500) * 0.5, 0, -10))
for k in range(int((fr(1192) - fr(1124)) / (9 / FPS)) + 1):  # the timer: click on every switch
    ev.append((fr(1124) + k * 9 / FPS, "timer click", click(R, 2600 + 300 * (k % 2)), 0.2 * (1 if k % 2 else -1), -6))
ev.append((fr(1192), "wind gust", G.whoosh(1.2, R, 0.5, 200, 900, width=1.2, tail=0.5), -0.4, -4))
ev.append((fr(1194), "paper rustle", bp(R.standard_normal(ns(1.0)), 1500, 7000) * (0.5 + 0.5 * smooth_noise(ns(1.0), R, 8)) * 0.3, 0.3, -10))
ev.append((fr(1456) - 0.1, "distance whoosh", G.whoosh(0.7, R, 0.12, 2500, 300, tail=0.4), 0, -2))
for k in range(5):  # the kid's steps up to the cut-out
    ev.append((fr(1563) + k * 0.28, "kid step", G.stroll_step(R, 0.3) * 0.7, -0.1, -8))
ev.append((fr(1605), "cardboard wobble", S(lp(R.standard_normal(ns(0.5)), 500) * np.exp(-tt(0.5) / 0.08) * np.sin(phase(np.full(ns(0.5), 6.0))), thud(0.3, 120) * 0.4), 0, -4))
for k in range(5):  # brush strokes
    ev.append((fr(1664) + k * 0.42, "brush stroke", I.brush(0.7, R, 0.35, swish=True), 0.2, -6))
ev.append((SCRATCH, "record scratch", scratch(R), 0, 0))
ev.append((SCRATCH, "shock hit", S(thud(0.5, 80), G.clink(R, 2200, 0.3)), 0, -4))
for k, f0 in enumerate([1945, 1958, 1968, 1979]):
    ev.append((fr(f0), f"far pole rise {k + 1}", G.whoosh(0.5, R, 0.45, 300, 2600, tail=0.08), 0.5 * (k - 1.5) / 1.5, -6))
    ev.append((fr(f0 + 14), f"far pole pop {k + 1}", S(thud(0.4, 110) * 0.6, G.clink(R, 1500 + 200 * k, 0.2) * 0.5), 0.5 * (k - 1.5) / 1.5, -6))
ev.append((fr(2012), "sweat drip", modal(0.3, [(1900, 1.0, 0.03), (2600, 0.4, 0.02)], R, glide=-0.3, glide_tau=0.05), 0.2, -10))
for t, name, y, p, g in ev:
    sfx.add(fades(np.asarray(y, float), 0.002, 0.02), t, p, dbg(g))

# ======================================================================= mix
v, sr = read_wav(os.path.join(ROOT, "flagpole", "voice", "voice.wav"))
assert sr == SR
voice = np.zeros((2, N)); vv = st(v)[:, :N]; voice[:, :vv.shape[1]] = vv
words = json.load(open(os.path.join(ROOT, "flagpole", "voice", "words.json")))
# duck: -5 dB on music, -2 dB on sfx while words are spoken (soft 80 ms edges)
duck = np.zeros(N)
for w in words:
    duck[ns(max(0, w["s"] - 0.08)):ns(min(DUR, w["e"] + 0.15))] = 1
k = np.hanning(ns(0.16)); k /= k.sum()
duck = np.convolve(duck, k, "same")
room = make_ir(0.9, 7, hf=0.7)
music = mus.x * 1.0
music = music + 0.22 * convolve_st(music, room)[:, :N]
fxs = sfx.x + 0.12 * convolve_st(sfx.x, room)[:, :N]
vI = integrated(voice)
# reference levels: music bed 15 LU under the voice, SFX stem 10 LU under; then the house rule: music +3, SFX -6
music *= dbg(vI - 13 - integrated(music) + 3)
fxs *= dbg(vI - 8 - integrated(fxs) - 6)
ambx = amb.x * dbg(vI - 24 - integrated(amb.x))
music *= dbg(-5 * duck)
fxs *= dbg(-2 * duck)
ambx *= dbg(-3 * duck)
mix = voice + music + fxs + ambx
# master: to -14 LUFS, simple look-ahead peak limiter at -1 dBTP
mix *= dbg(-14 - integrated(mix))
ceil = dbg(-1.2)
env = np.abs(mix).max(0)
look = ns(0.004)
peak = np.maximum.accumulate(np.lib.stride_tricks.sliding_window_view(np.pad(env, (0, look)), look + 1).max(1)[None, :], axis=0)[0][:N]
gain = np.minimum(1, ceil / np.maximum(peak, 1e-9))
rel = np.exp(-1 / (0.08 * SR))
g = gain.copy()
for i in range(1, N):
    g[i] = min(gain[i], rel * g[i - 1] + (1 - rel) * 1.0)
mix = mix * g
fades(mix[0], 0.002, 0.3); fades(mix[1], 0.002, 0.3)
mix[:, -ns(0.3):] *= np.linspace(1, 0, ns(0.3))
out = os.path.join(ROOT, "flagpole", "audio")
os.makedirs(out, exist_ok=True)
write_wav(os.path.join(out, "mix.wav"), mix)
for name, x in [("voice", voice), ("music", music), ("sfx", fxs + ambx)]:
    write_wav(os.path.join(out, f"stem_{name}.wav"), x)
print(f"mix {integrated(mix):.1f} LUFS, TP {true_peak(mix):.1f} dBTP, voice {integrated(voice):.1f}, music {integrated(music):.1f}, sfx {integrated(fxs + ambx):.1f}, len {mix.shape[1] / SR:.3f}s, max gr {20 * np.log10(g.min()):.1f} dB")
with open(os.path.join(out, "cues.md"), "w") as fh:
    fh.write("# Flagpole War SFX cues\n\n| time s | frame | cue |\n|---|---|---|\n")
    for t, name, *_ in sorted(ev, key=lambda e: e[0]):
        fh.write(f"| {t:.2f} | {t * FPS:.0f} | {name} |\n")

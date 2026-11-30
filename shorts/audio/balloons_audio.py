# "Trash Balloons vs. K-Pop Speakers" soundtrack: an original comedic march for the North, an original synth-pop
# groove for the South's speakers + synthesized SFX, mixed under the voice.
# Picture times come from the frame plan in src/videos/balloons/story.ts (30 fps); the voice is balloons/voice/voice.wav.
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
TOTAL = 2125
DUR = TOTAL / FPS
N = ns(DUR)
fr = lambda f: f / FPS
F = I.m2f
R = rng(2024)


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



# our tunes: the North's comic march (D minor) and the South's K-pop hook (A minor -> C)
TUNE = [(0, 1, 72), (1, .5, 72), (1.5, .5, 74), (2, 1, 76), (3, 1, 72), (4, 1, 77), (5, .5, 76), (5.5, .5, 74), (6, 2, 72),
        (8, 1, 70), (9, .5, 70), (9.5, .5, 72), (10, 1, 74), (11, 1, 70), (12, 1, 72), (13, 1, 67), (14, 2, 65)]
TUNE_MINOR = [(b, d, m - (1 if m in (76, 69, 81) else 0)) for (b, d, m) in TUNE]
HOOK = [(0, .5, 76), (.5, .5, 79), (1, 1, 81), (2, .5, 79), (2.5, .5, 76), (3, 1, 74), (4, .5, 76), (4.5, .5, 79), (5, .75, 84), (5.75, .25, 83),
        (6, 1, 81), (7, 1, 79)]
POP = [(45, [69, 72, 76]), (41, [69, 72, 77]), (36, [67, 72, 76]), (43, [67, 71, 74])]  # Am F C G


def kick(vel=0.9):
    t = tt(0.35)
    return vel * np.sin(phase(48 + 110 * np.exp(-t / 0.035))) * np.exp(-t / 0.16)


def clap(vel=0.6, r=R):
    y = np.zeros(ns(0.25))
    for k, d in enumerate([0, 0.011, 0.023]):
        i = ns(d); n = ns(0.25) - i
        y[i:] += bp(r.standard_normal(n), 900, 5200) * np.exp(-tt(n / SR) / (0.012 if k < 2 else 0.08))
    return vel * y * 0.5


def hat(vel=0.3, r=R):
    return vel * hp(r.standard_normal(ns(0.06)), 7000) * np.exp(-tt(0.06) / 0.012)


def sbass(f, dur, vel=0.6):
    t = tt(dur)
    ph = phase(np.full(len(t), f))
    y = sum((1 / k) * np.sin(k * ph) for k in range(1, 9))
    return vel * lp(y, 900) * np.exp(-t / (dur * 0.9)) * np.clip(t / 0.005, 0, 1)


def kpop(t0, t1, vel=0.6, muffle=False, bus=None):
    """the South's broadcast: four-on-the-floor kick, claps, off-beat hats, synth bass, plucky chords, glock hook"""
    bus = bus or mus
    part = Bus()
    beat = Q
    nb = int((t1 - t0) / beat)
    for b in range(nb):
        t = t0 + b * beat
        root, tones = POP[(b // 4) % 4]
        part.add(kick(0.9 * vel), t, 0)
        part.add(hat(0.25 * vel), t + beat / 2, 0.3)
        if b % 2 == 1: part.add(clap(0.7 * vel), t, -0.1)
        part.add(sbass(F(root), beat * 0.45, 0.55 * vel), t, 0)
        part.add(sbass(F(root + 12), beat * 0.3, 0.35 * vel), t + beat / 2, 0)
        for m in tones:
            part.add(I.pluck(F(m), 0.22 * vel, R, 0.35, 0.8), t + beat / 2, 0.35)
    hook_len = 8 * beat
    k = 0
    while t0 + k * hook_len < t1 - 0.2:
        for (b, d, m) in HOOK:
            t = t0 + k * hook_len + b * beat
            if t < t1 - 0.05:
                part.add(I.glock(F(m), 0.42 * vel, R, 0.6), t, -0.25)
                part.add(I.pluck(F(m - 12), 0.3 * vel, R, 0.5, 0.9), t, 0.2)
        k += 1
    x = part.x
    a, b2 = ns(t0), min(N, ns(t1) + ns(0.4))
    seg = x[:, a:b2]
    if muffle:
        seg = np.stack([lp(seg[0], 700), lp(seg[1], 700)]) * 0.7
    e = np.ones(seg.shape[1]); fo = ns(0.06); e[-fo:] = np.linspace(1, 0, fo)
    bus.x[:, a:b2] += seg * e[None, :]


def stab_hit(t, ch="Dm", vel=0.7):
    root, tones = CH[ch]
    mus.add(I.timpani(F(root), vel, R), t, 0)
    for m in tones:
        mus.add(I.brass(F(m), 0.5, vel, R, "stab"), t, 0)


CH.update({"Dm7": (38, [57, 60, 65]), "E": (40, [56, 59, 64])})
# --- hook: snare roll -> "garbage" splat hit -> "girl groups" K-pop drop -> flash cymbal
for t, v in I.snare_roll(0.1, fr(45), 0.12, 0.5, R):
    mus.add(I.snare(v, R, 0.2, buzz=True), t, 0.1)
stab_hit(fr(47), "Dm", 0.75)
kpop(fr(56), fr(89), 0.75)
mus.add(I.cymbal(0.7, R, 2.6), fr(89), 0)
# --- the activists: hopeful plucks + glock (F major)
oompah(fr(89), 6, ["F", "C", "F", "Bb", "F", "C7"], 0.32, pah=True)
line(fr(89) + 4 * Q, TUNE[:12], "glock", 0.34)
for k, m in enumerate([72, 76, 79, 84]):  # the balloon floats off
    mus.add(I.glock(F(m), 0.35, R, 1.4), fr(151) + k * 0.09, 0.3 - 0.2 * k)
for k, m in enumerate([84, 88, 91, 96, 91, 88]):  # papers raining down
    mus.add(I.musicbox(F(m), 0.3, R, 1.2), fr(214) + k * 0.16, 0.4 * ((k % 3) - 1))
line(fr(240), TUNE[:9], "pluck", 0.3, 0.2)
# --- the North answers: minor march with snare
oompah(fr(314), 7, ["Dm", "Gm", "A", "Dm", "Dm", "Gm", "A"], 0.5, snare=True)
line(fr(314), TUNE_MINOR[:14], "horn", 0.4, 0.15, -12)
stab_hit(fr(466), "A", 0.7)
# --- "gifts of sincerity": a sarcastic little ta-da
for k, m in enumerate([77, 81, 84, 89]):
    mus.add(I.glock(F(m), 0.4, R, 1.2), fr(521) + k * 0.07, 0.2)
mus.add(I.triangle(0.4, R, 1.6), fr(524), 0.3)
oompah(fr(540), 5, ["Dm", "Gm", "Dm", "A", "Dm"], 0.45, snare=True)
stab_hit(fr(659), "Dm", 0.8)
# --- the lever: low tension pad + rising snare roll
mus.add(I.pad([F(38), F(45), F(50)], fr(781) - fr(691), 0.35, R, att=1.0, rel=0.3), fr(691))
for t, v in I.snare_roll(fr(720), fr(785), 0.1, 0.55, R):
    mus.add(I.snare(v, R, 0.2, buzz=True), t, -0.1)
# --- switched on: the broadcast (full, then muffled in the North street)
kpop(fr(841), fr(928), 0.85)
kpop(fr(928), fr(993), 0.8, muffle=True)
mus.add(I.cymbal(0.8, R, 2.4), fr(841), 0)
# --- golden: proud North fanfare (luckily) -> bright K-pop hook (unluckily)
for m in (38, 50, 53, 57, 62):
    mus.add(I.brass(F(m), 2.0, 0.42, R, "soft"), fr(993), 0)
line(fr(1000), [(0, 1, 62), (1, 1, 65), (2, 2, 69)], "horn", 0.45, 0, -12)
kpop(fr(1066), fr(1140), 0.7)
# --- explanation: light pizzicato walking theme, a sparkle for the seeds
oompah(fr(1140), 12, ["F", "Dm", "Gm", "C7"], 0.28)
line(fr(1150), TUNE, "pluck", 0.3, 0.2)
for k, m in enumerate([84, 88, 91, 93, 96]):
    mus.add(I.glock(F(m), 0.28, R, 1.0), fr(1306) + k * 0.12, 0.4 - 0.2 * k)
# --- the launch yard again: quiet minor march; release
oompah(fr(1366), 6, ["Dm", "Gm", "A", "Dm", "Gm", "A"], 0.36, snare=True)
for k, m in enumerate([62, 65, 69, 74]):
    mus.add(I.brass(F(m), 0.3, 0.45, R, "horn"), fr(1438) + k * 0.1, 0.1)
# --- the North's noise: a dissonant drone under the creatures
mus.add(I.pad([F(37), F(38), F(44)], fr(1625) - fr(1457), 0.32, R, att=0.4, rel=0.4, warm=500), fr(1457))
# --- the sleepless farmer -> the soundproof window: sweet vibes
mus.add(I.pad([F(38), F(41), F(45)], fr(1745) - fr(1625), 0.22, R, att=0.4, rel=0.3, warm=600), fr(1625))
for k, m in enumerate([65, 69, 72, 77, 76, 72]):
    mus.add(I.vibes(F(m), 0.32, R, 1.8), fr(1745) + k * 0.4, 0.2 * ((k % 3) - 1))
# --- switched off: the broadcast stops dead on "off"
kpop(fr(1776), fr(1852), 0.75)
# --- silence at the line (golden): a soft warm pad that dies away before "silence"
mus.add(I.pad([F(53), F(57), F(60), F(65)], fr(2045) - fr(1935), 0.3, R, att=1.2, rel=1.2), fr(1935))
mus.add(I.glock(F(77), 0.25, R, 2.4), fr(2063), 0.2)

# ======================================================================= ambience + SFX
def wolf(dur, r=R):
    t = tt(dur)
    f = 420 + 260 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 + 6 * np.sin(2 * np.pi * 5.5 * t)
    y = np.sin(phase(f)) + 0.3 * np.sin(2 * phase(f)) + 0.1 * np.sin(3 * phase(f))
    return y * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6 * 0.6


def grind(dur, r=R):
    t = tt(dur)
    y = bp(r.standard_normal(len(t)), 900, 4200) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    y += 0.3 * np.sin(phase(np.full(len(t), 1730.0) + 120 * np.sin(2 * np.pi * 3 * t)))
    return y * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.2, 0, 1) * 0.6


def ghost(dur, r=R):
    t = tt(dur)
    f = 700 + 350 * np.sin(2 * np.pi * 0.7 * t) + 30 * np.sin(2 * np.pi * 6 * t)
    return np.sin(phase(f)) * np.sin(np.pi * np.clip(t / dur, 0, 1)) * 0.45


def splat(r=R, big=1.0):
    return S(thud(0.4, 70) * 0.7 * big, lp(r.standard_normal(ns(0.3)), 1400) * np.exp(-tt(0.3) / 0.05) * big)


def rustle(dur, r=R):
    return bp(r.standard_normal(ns(dur)), 1500, 7000) * (0.5 + 0.5 * smooth_noise(ns(dur), r, 8)) * 0.3


def pop(r=R):
    return S(hp(r.standard_normal(ns(0.08)), 800) * np.exp(-tt(0.08) / 0.008), thud(0.2, 160) * 0.3)


def whistle_fall(dur, r=R):
    t = tt(dur)
    return np.sin(phase(2200 - 1500 * t / dur)) * 0.25 * np.clip(t / 0.05, 0, 1)


def hum_up(dur, r=R):
    t = tt(dur)
    f = 50 + 70 * (t / dur) ** 1.5
    return (np.sin(phase(f)) + 0.5 * np.sin(phase(2 * f)) + 0.3 * np.sin(phase(3 * f))) * 0.3 * (t / dur)


def power_down(dur, r=R):
    t = tt(dur)
    f = 300 * np.exp(-t / (dur * 0.35)) + 30
    return (np.sin(phase(f)) + 0.4 * np.sin(phase(2 * f))) * 0.5 * np.clip((dur - t) / dur, 0, 1)


def buzz(dur, r=R):  # flies
    t = tt(dur)
    f = 190 + 40 * smooth_noise(len(t), r, 3)
    return np.sign(np.sin(phase(f))) * 0.04 * (0.6 + 0.4 * smooth_noise(len(t), r, 2))


amb.add(G.breeze(DUR, R, 1.0, 0.18, 900), 0)
for a, b in [(fr(89), fr(314)), (fr(480), fr(691)), (fr(1140), fr(1457)), (fr(1913), DUR)]:
    amb.add(G.bird_chirps(b - a, R, 0.35), a, 0.3, 0.5)
amb.add(G.flag_flutter(fr(691) - fr(640), R), fr(640), 0.3, 0.4)

ev = []
ev.append((fr(36), "bag falling whistle", whistle_fall(fr(47) - fr(36)), 0, -8))
ev.append((fr(47), "bag splat", splat(R, 1.2), 0, 0))
ev.append((fr(56), "speaker boom", thud(0.8, 45) * 1.2, 0, 0))
ev.append((fr(89) - 0.35, "flash whoosh", G.whoosh(0.5, R, 0.35, 400, 2600), 0, 0))
ev.append((fr(151), "balloon lift whoosh", G.whoosh(1.2, R, 0.4, 250, 1500, tail=0.6), 0.2, -6))
ev.append((fr(151), "activists cheer", S(G.hurrah(R, 150, 1.0), G.hurrah(R, 210, 1.1) * 0.8), 0, -10))
ev.append((fr(BURST := 212), "bundle pop", pop(R), 0, -2))
ev.append((fr(214), "papers rustle", rustle(3.0), 0.2, -8))
ev.append((fr(288), "USB catch", click(R, 2400), 0.2, -10))
for k in range(3):
    ev.append((fr(338) + k * 0.1, f"balloon release {k + 1}", G.whoosh(0.8, R, 0.3, 250, 1400, tail=0.4) * 0.6, 0.3 * (k - 1), -8))
ev.append((fr(366), "flock whoosh", G.whoosh(1.4, R, 0.5, 200, 1200, width=1.2, tail=0.6), 0, -6))
for i in range(7):
    ev.append((fr(402 + i * 5 + 26), f"butt tick {i + 1}", click(R, 3000 + 200 * (i % 3)) * 0.5, 0.3 * ((i % 3) - 1), -12))
ev.append((fr(434), "roll unroll", rustle(0.5) * 1.5, -0.1, -6))
ev.append((fr(440), "roll bonk", thud(0.2, 220) * 0.5, 0, -6))
ev.append((fr(452), "dung falling", whistle_fall(fr(466) - fr(452)), 0, -8))
ev.append((fr(466), "manure splat", splat(R, 1.4), 0.1, 2))
ev.append((fr(480), "flies", buzz(fr(559) - fr(480)), 0.3, -4))
ev.append((fr(520), "bow pop", pop(R) * 0.7, 0, -6))
ev.append((fr(559) - 0.2, "sky whoosh", G.whoosh(0.7, R, 0.3, 300, 1800), -0.3, -6))
ev.append((fr(645), "office bag whistle", whistle_fall(fr(659) - fr(645)), 0, -8))
ev.append((fr(659), "lawn splat", splat(R, 1.2), -0.1, 0))
ev.append((fr(SW := 787), "lever clunk", S(thud(0.3, 120) * 0.6, click(R, 1600), G.clink(R, 900, 0.3) * 0.5), 0.2, 0))
ev.append((fr(812), "power-up hum", hum_up(fr(841) - fr(812)), 0, -4))
for k in range(6):
    ev.append((fr(815 + k * 4), f"dust cough {k + 1}", S(thud(0.15, 90) * 0.4, lp(R.standard_normal(ns(0.2)), 800) * np.exp(-tt(0.2) / 0.04)), 0.3 * ((k % 3) - 1), -10))
ev.append((fr(841), "speakers boom", S(thud(1.0, 40) * 1.4, thud(0.6, 70)), 0, 2))
ev.append((fr(969), "full volume hit", thud(0.5, 60), 0, -4))
ev.append((fr(1140) - 0.2, "sky whoosh 2", G.whoosh(0.6, R, 0.3, 300, 1800), 0.3, -8))
for g0, p in [(1166, 0.5), (1206, -0.5), (1226, 0.5)]:
    ev.append((fr(g0), "gust", G.whoosh(0.9, R, 0.35, 200, 1100, width=1.2, tail=0.4), p, -4))
ev.append((fr(1300), "dandelion blow", bp(R.standard_normal(ns(0.6)), 600, 5000) * np.exp(-((tt(0.6) - 0.2) / 0.15) ** 2) * 0.5, 0, -4))
ev.append((fr(1318), "seed gust", G.whoosh(1.0, R, 0.4, 300, 1600, tail=0.5), -0.4, -8))
ev.append((fr(1398), "wind sock flap", G.flag_flutter(1.6, R), -0.3, -6))
for k in range(3):
    ev.append((fr(1438) + k * 0.1, f"release {k + 1}", G.whoosh(0.8, R, 0.3, 250, 1400, tail=0.4) * 0.6, 0.3 * (k - 1), -8))
ev.append((fr(1508), "wolf howl", wolf(1.4), -0.2, -2))
ev.append((fr(1538), "metal grind", grind(1.3), 0.2, -4))
ev.append((fr(1566), "ghost wail", ghost(1.5), 0, -2))
ev.append((fr(1457), "tower blare", lp(G.babble(fr(1508) - fr(1457), R, 160, 1.0, rate=5.0, active=0.9), 2600) * 0.6, 0, -6))
ev.append((fr(1625), "muffled night noise", lp(S(wolf(1.2), grind(1.0) * 0.5, ghost(1.4) * 0.7), 700) * 0.8, 0, -6))
ev.append((fr(1745) - 0.1, "window thunk", S(thud(0.3, 110) * 0.6, G.clink(R, 1800, 0.2) * 0.4), -0.2, -4))
ev.append((fr(1852), "lever down clunk", S(thud(0.3, 110) * 0.6, click(R, 1500)), 0.2, 0))
ev.append((fr(1852), "power down", power_down(0.8), 0, -2))
ev.append((fr(1865), "far noise", lp(S(ghost(1.2), grind(1.2) * 0.5), 1400) * 0.7, 0, -6))
ev.append((fr(1913), "north cut click", click(R, 1200), 0, -6))
for t, name, y, p, g in ev:
    sfx.add(fades(np.asarray(y, float), 0.002, 0.02), t, p, dbg(g))

# ======================================================================= mix
v, sr = read_wav(os.path.join(ROOT, "balloons", "voice", "voice.wav"))
assert sr == SR
voice = np.zeros((2, N)); vv = st(v)[:, :N]; voice[:, :vv.shape[1]] = vv
words = json.load(open(os.path.join(ROOT, "balloons", "voice", "words.json")))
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
out = os.path.join(ROOT, "balloons", "audio")
os.makedirs(out, exist_ok=True)
write_wav(os.path.join(out, "mix.wav"), mix)
for name, x in [("voice", voice), ("music", music), ("sfx", fxs + ambx)]:
    write_wav(os.path.join(out, f"stem_{name}.wav"), x)
print(f"mix {integrated(mix):.1f} LUFS, TP {true_peak(mix):.1f} dBTP, voice {integrated(voice):.1f}, music {integrated(music):.1f}, sfx {integrated(fxs + ambx):.1f}, len {mix.shape[1] / SR:.3f}s, max gr {20 * np.log10(g.min()):.1f} dB")
with open(os.path.join(out, "cues.md"), "w") as fh:
    fh.write("# Trash Balloons SFX cues\n\n| time s | frame | cue |\n|---|---|---|\n")
    for t, name, *_ in sorted(ev, key=lambda e: e[0]):
        fh.write(f"| {t:.2f} | {t * FPS:.0f} | {name} |\n")

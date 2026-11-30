# Tighten pauses in the original take, apply atempo, and map word times through the cut/tempo map.
import json, subprocess, re, sys
SRC = "orig.mp3"
out = subprocess.run(["ffmpeg","-hide_banner","-i",SRC,"-af","silencedetect=noise=-38dB:d=0.25","-f","null","-"],capture_output=True,text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
DUR = 91.40
KEEP = 0.2
DRAMA = {1.93: 0.34, 3.39: 0.42, 19.38: 0.3, 43.0: 0.3, 46.14: 0.3, 62.47: 0.32, 89.97: 0.36}  # garbage... / after hook / paper... / before luckily / unluckily / south... / on...
TEMPO = float(sys.argv[1]) if len(sys.argv) > 1 else 1.16
cuts = []
for s, e in zip(st, en):
    if e >= DUR - 0.05: continue
    keep = KEEP
    for k, v in DRAMA.items():
        if abs(s - k) < 0.08: keep = v
    if e - s > keep + 0.02:
        cuts.append((s + keep / 2, e - keep / 2))
def mapt(t):
    rem = sum(min(b, t) - a for a, b in cuts if t > a)
    return (t - rem) / TEMPO
keep = []; p = 0.0
for a, b in cuts: keep.append((p, a)); p = b
keep.append((p, DUR))
filt = "".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0,b-a-0.012):.4f}:d=0.012[s{i}];" for i,(a,b) in enumerate(keep))
filt += "".join(f"[s{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,atempo={TEMPO},apad=pad_dur=0.8[o]"
subprocess.run(["ffmpeg","-y","-v","error","-i",SRC,"-filter_complex",filt,"-map","[o]","-ar","48000","-ac","1","voice.wav"],check=True)
w = json.load(open("words_orig.json"))["words"]
words = [{"w": x["text"], "s": round(mapt(x["start"]),3), "e": round(mapt(x["end"]),3)} for x in w if x["type"]=="word"]
json.dump(words, open("words.json","w"), indent=0)
print("cuts", len(cuts), "removed", round(sum(b-a for a,b in cuts),2), "final", round(mapt(DUR)+0.8,2))

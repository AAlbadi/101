# Tighten pauses in the original take, apply atempo, and map word times through the cut/tempo map.
import json, subprocess, re
SRC = "orig.mp3"
out = subprocess.run(["ffmpeg","-hide_banner","-i",SRC,"-af","silencedetect=noise=-38dB:d=0.25","-f","null","-"],capture_output=True,text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
DUR = 83.41
KEEP = 0.24
DRAMA = {4.13: 0.42, 49.16: 0.40, 60.03: 0.32, 81.38: 0.22}  # after hook, after "Nobody lived there", after "Distance."
cuts = []  # (start, end) removed in original time
for s, e in zip(st, en):
    if e >= DUR - 0.05: continue
    keep = KEEP
    for k, v in DRAMA.items():
        if abs(s - k) < 0.05: keep = v
    if e - s > keep + 0.02:
        mid0 = s + keep / 2; mid1 = e - keep / 2
        cuts.append((mid0, mid1))
TEMPO = 1.11
def mapt(t):
    rem = sum(min(b, t) - a for a, b in cuts if t > a)
    return (t - rem) / TEMPO
# build segments to keep
keep = []; p = 0.0
for a, b in cuts: keep.append((p, a)); p = b
keep.append((p, DUR))
filt = "".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0,b-a-0.012):.4f}:d=0.012[s{i}];" for i,(a,b) in enumerate(keep))
filt += "".join(f"[s{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,atempo={TEMPO},apad=pad_dur=0.6[o]"
subprocess.run(["ffmpeg","-y","-v","error","-i",SRC,"-filter_complex",filt,"-map","[o]","-ar","48000","-ac","1","voice.wav"],check=True)
w = json.load(open("words_orig.json"))["words"]
words = [{"w": x["text"], "s": round(mapt(x["start"]),3), "e": round(mapt(x["end"]),3)} for x in w if x["type"]=="word"]
json.dump(words, open("words.json","w"), indent=0)
print("cuts", len(cuts), "removed", round(sum(b-a for a,b in cuts),2), "final", round(mapt(DUR)+0.6,2))

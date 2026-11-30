# Replace frame ranges of out/balloons/video.mp4 with re-rendered segments (seg_A-B.mp4) and re-encode once (crf 16).
import subprocess, glob, re, os
os.chdir(os.path.join(os.path.dirname(__file__), "..", "out", "balloons"))
segs = sorted(((int(m[1]), int(m[2]), f) for f in glob.glob("seg_*.mp4") for m in [re.match(r"seg_(\d+)-(\d+)\.mp4", f)]), key=lambda s: s[0])
TOTAL = 2125
inputs, parts, p, k = ["-i", "video.mp4"], [], 0, 1
filt = []
for a, b, f in segs:
    if a > p: filt.append(f"[0:v]trim=start_frame={p}:end_frame={a},setpts=PTS-STARTPTS[v{len(parts)}]"); parts.append(f"[v{len(parts)}]")
    inputs += ["-i", f]; filt.append(f"[{k}:v]setpts=PTS-STARTPTS[v{len(parts)}]"); parts.append(f"[v{len(parts)}]"); k += 1; p = b + 1
if p < TOTAL: filt.append(f"[0:v]trim=start_frame={p}:end_frame={TOTAL},setpts=PTS-STARTPTS[v{len(parts)}]"); parts.append(f"[v{len(parts)}]")
fc = ";".join(filt) + ";" + "".join(parts) + f"concat=n={len(parts)}:v=1:a=0[out]"
subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", fc, "-map", "[out]", "-c:v", "libx264", "-crf", "16", "-preset", "medium",
                "-pix_fmt", "yuv420p", "-r", "30", "video_fixed.mp4"], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "video_fixed.mp4", "-i", "../../balloons/audio/mix.wav", "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "final.mp4"], check=True)
print("spliced", [(a, b) for a, b, _ in segs])

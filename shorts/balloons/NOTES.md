# Trash Balloons vs. K-Pop Speakers — production notes (2026-11-30)

Final: `out/balloons/final.mp4` (not in git, ~99 MB): 1440x2560, 30 fps, 2125 frames, 70.83 s, AAC 48 kHz; -14.4 LUFS, -1.0 dBTP.
Composition `BalloonsShort` (src/videos/balloons/, built from the Flagpole War DMZ world). Voice: ElevenLabs "Clark" (eleven_v4),
one take, pauses tightened + atempo 1.2 (balloons/tighten.py), word times from scribe mapped through the cut map.
Sound: audio/balloons_audio.py (original synth-pop groove for the speakers, comic minor march for the North, synthesized SFX).

Pipeline run: script v1 approved -> voice -> 16-shot plan -> 4 still rounds -> Opus verifier (fixes: golden grade warmer, horns
double-sided, visible wind sock, one dark bag design, lever close-up, flag on the presidential lawn, manure on the hat, fluffy
dandelion, thin gust lines) -> 2K render in 7 chunks -> QA -> segment re-renders for depth flicker -> spliced final.

Gotchas learned (cloud / SwiftShader):
- Thin ground overlays 1-1.6 cm above a huge ground plane depth-fight on SwiftShader (whole-patch flips on single frames).
  Keep overlays >= 4 cm above the base ground.
- Crossfade layers unmount mid-chunk: guard `fx.ink.dispose?.()` or the chunk fails.
- The sun is frozen per camera segment (between hard cuts), not per shot, so reverse-angle cuts are not backlit.
- A worker restart kills background renders: render in chunks and resume by chunk id.

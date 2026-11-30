# The Flagpole War — production notes
- Final: `flagpole/The_Flagpole_War_2K.mp4` (not committed, 135 MB): 1440x2560, 30 fps, 2058 frames, 68.6 s, AAC 48 kHz;
  -14.4 LUFS integrated, -1.0 dB peak. QA: no black / white / frozen frames; flagged pops are planned cuts, kicks, timer blinks.
- Voice: ElevenLabs "Clark" (eleven_v4), one take 83.4 s -> pauses capped + atempo 1.11 (`flagpole/tighten.py`), word times in `voice/words.json`.
- Picture: `src/videos/flagpole/` (composition `FlagpoleShort`), started from the bridge template; new: `story.ts` (18 shots),
  `kbuild.ts` (DMZ, villages, props), `kpaint.ts` (flags, facades, paddies), `world.ts`, `cast.ts`; toon.ts gained helmet /
  peaked cap / straw hat / scarf, and ears / haul / brush poses.
- Sound: `audio/flagpole_audio.py` (original score + SFX + mix) -> `flagpole/audio/mix.wav` + stems + cues.md.
- Render: `scripts/render_chunks.sh` (7 chunks, resumable; ~4.5 s/frame on CPU SwiftShader, ~3 h total),
  concat + mux with `-map 0:v:0 -map 1:a:0`, QA with `scripts/short_qa.py`.

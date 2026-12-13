# Batch of 20 business cartoon shorts — status

Made with the `business-cartoon-short` skill on 2026-12-13.

## What is here
- `PICKS.md` — the 20 businesses, titles and CTA keywords, checked against the series registry for repeats.
- `RESEARCH.md` — sourced money math for all 20, with the source names and explicit cautions where a
  figure could not be verified.
- `scripts/01..20-*.md` — 20 complete scripts in the series format: facts + sources header, numbered
  script lines with beat labels, and numbered visual beats. All 20 measure 59-68 s of voice at 3.7 words/s.

## What is NOT here, and why
**No audio and no rendered video.** Two hard blockers, neither of which I could clear from this session:

1. **Deepgram is unreachable.** `api.deepgram.com` is not on this environment's network allowlist — the
   proxy returns HTTP 403 `connect_rejected` — and there is no Deepgram API key anywhere in this account's
   sessions. Allowing the host and saving the key both need a permission prompt that the Claude mobile app
   version used for this session cannot display. Reopen this work from claude.ai on a computer (or a newer
   app build) and both steps take under a minute.
2. **Render time.** The skill's own note is ~4 hours for one 2K render on a CPU-only machine. This container
   has 4 cores, so 20 renders is on the order of 80 hours of compute. That is not a one-session job regardless
   of the voice question.

These are sequenced, not independent: the pipeline times the shot plan to **word frames from the recorded
narration**, so there is no shot plan, and therefore no render, until a voice track exists.

## Why scripts first was the right stopping point
The skill is explicit: *"Get the script approved before recording. The 2K render takes about 4 hours on a
CPU-only machine, so a late change is expensive."* Script approval is the gate this batch now sits at, so
nothing done here gets thrown away by a change of mind.

## To resume
1. From claude.ai on a computer, allow `api.deepgram.com` and save a Deepgram key.
2. Approve or edit the scripts in `scripts/`.
3. Per video: copy the skill's `templates/project`, record one Deepgram take, tighten it, get word times,
   then build the shot plan, world, cast and toon drawings against the visual beats already written.
4. Render in chunks, mux, QA, export 1440x2560.
5. Log each finished video with `ideas.py log-made` — they are currently logged only as *pitched*.

## Series rules honoured in these scripts
- No captions or on-screen text; pictograms only (the visual beats are written that way).
- English, one steady narrator, no second voice.
- Every number researched, hedged with "about" / "roughly" / "can", and sourced in `RESEARCH.md`.
- Where a figure could not be sourced, the script makes no claim — each of those is flagged in `RESEARCH.md`
  (ATM machine price, yards-per-day for scooping, bin-cleaning truck cost, jobs-per-day for pressure washing,
  scrap yard margins, cost to move a mobile home, air/vacuum per-use price, the equipment-rental "1/10 rule").
- The CTA sentence is the fixed series sentence, with a unique keyword per video.

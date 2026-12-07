# NEXUS-32 Pitch: 3D interactive story site — plan v2 (after review 1)

Kind: tech (hardware). Presenter-driven pitch deck as a website. Audience: lab-external faculty/visitors with little VLSI; maybe one expert. Projector 1280×720, possibly offline, possibly weak Windows laptop.
Separate from https://nexus32.vercel.app (untouched). Target: https://nexus32-pitch.vercel.app.

## Constraints (v2)
1. Offline from file://: three.js r149 UMD vendored; **die.png and board.jpg embedded as base64 data URIs in `img/assets.js`** (avoids file:// texture taint); **fonts (IBM Plex Sans 600/400, IBM Plex Mono 400/600, latin) embedded as base64 in CSS**.
2. Weak laptop: pixel ratio min(dpr,1) ≤ 1280 px wide else 1.25; InstancedMesh balls; `renderer.compile` at load; render loop stops when idle; **2D version of every chapter works with WebGL off**. Build order: all 8 chapters in 2D first, then the 3 authored 3D moves (time-box; fallback = flat die image).
3. Honest tags as outlined mono stamps: `MEASURED · board · 13 Nov`, `SIMULATION`, `ESTIMATE`.
4. No personal names / GitHub username on the public site. Footer: "Mini Project-II · Dept. of ECE · Vasavi College of Engineering".
5. Presenter: ← → Space PageUp PageDown, 1–8, `N` notes (SAY line), `T` technical panel, `F` fullscreen, `?ch=N` deep link. No drag-orbit.

## Look: datasheet / lab aesthetic
- Ground `#0b1114`; text `#e6edf0`, secondary ≥ `#9fb0b8`; faint grid not relied upon.
- IBM Plex Sans headings 600 tight tracking; IBM Plex Mono for all numbers (`tabular-nums`) and labels.
- Left-aligned datasheet layout, "§1 … §8" markers, 1 px hairline rules, radius ≤ 2 px, no shadows, no gradients, no glass.
- **Colours = Vivado colours everywhere (slightly desaturated):** SEQ red `#e5484d`, PAR magenta `#c86ee0`, PIPE yellow `#e8c547`, tap memory blue `#4f8ff7`, CPU green `#5fc46a`.
- Motion: ease-out 300–450 ms, counters tick, no springs/bobbing. Body ≥ 24 px at 1280×720.

## 8 chapters
| § | Chapter | Visual | Interaction | Data |
|---|---|---|---|---|
| 1 | NEXUS-32: three ways to build the same chip helper, raced on one real chip | **3D move 1:** chip turntable (slow), small real board photo beside it: "this chip, running" | Begin | 4 facts |
| 2 | Every sensor gives a messy signal | 2D scope: heartbeat + buzz + noise → clean; under it the 8-weight strip (weighted average of the last 8 readings), "your smartwatch ECG does exactly this" | noise slider, filter on/off | live 8-tap FIR |
| 3 | A small processor alone is too slow | **3D move 2:** framed on the tiny helper bar, camera pulls back until the CPU tower's top enters frame | replay | CPU alone ≈ 266 ms (SIM) vs helper 0.10 ms (MEAS), ≈ 2,600× |
| 4 | Inside the chip | **3D move 3:** lid lifts, top-down dive onto the die (real Vivado texture, true aspect, ≤ 1.5× zoom); HTML labels with 1 px leaders | hover a label → plain card | block roles |
| 5 | Three ways to build the helper — and their cost | 2D: one chef / eight chefs / assembly line machines; DSP count under each; a 90-tile DSP strip lights that engine's tiles | click a chef | 4 / 32 / 32 of 90 |
| 6 | The race — and why the assembly line came second | 2D lanes, durations ∝ real cycles, "slowed ×10,000" (SEQ 3 s); "same car, same track, same stopwatch"; then the feeding diagram (one job at a time vs kept full) and the relay-race line | Race; Feed: one at a time / kept full | 14,352 / 5,136 / 9,232 MEAS; 1 result/cycle when kept full SIM; own-speed ESTIMATE footnote |
| 7 | Proof: prediction = real chip | sim and board counters roll in parallel and land on identical digits; full-bleed unfiltered board photo; 5-step check ladder | replay | 82/82, 1,034 vectors 0 mismatch, 15/15 |
| 8 | One rulebook. Three designs. One real chip. Exact match. | chip settles; three numbers: ×2,600 · 82/82 · "timing met with margin" | T opens technical panel (incl. paise analogy) | backup numbers |

## Checks
Headless Chrome screenshots of all 8 at 1280×720 and 1440×900; with WebGL disabled; from file:// with no network.

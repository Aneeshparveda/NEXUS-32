"""Fill pitch_template.html with generated visuals and print it to PDF.

Visuals: a synthetic heartbeat with mains-style hum and noise, cleaned by a real
8-tap averaging FIR filter (the same multiply-and-add the chip does), and a grid
of the XC7A35T's 90 DSP multiplier blocks coloured by engine.

Run:  python3 -I src/gen_pitch.py
"""
import math
import random
import subprocess
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT_HTML = SRC / "pitch.html"
OUT_PDF = SRC.parent / "NEXUS32_Pitch_Deck.pdf"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

# ---- heartbeat: 4 beats, 880 samples, drawn 1100 px wide
N, BEAT, TAPS = 880, 220, 8


def ecg(n):
    p = (n % BEAT) / BEAT
    g = lambda c, s, a: a * math.exp(-((p - c) / s) ** 2)
    return (g(0.20, 0.030, 0.12) + g(0.37, 0.010, -0.12) + g(0.40, 0.015, 1.0)
            + g(0.43, 0.012, -0.22) + g(0.65, 0.050, 0.30))


rng = random.Random(7)
clean = [ecg(n) for n in range(N)]
# hum period = TAPS samples, so an 8-tap average cancels it exactly
noisy = [c + 0.18 * math.sin(2 * math.pi * n / TAPS) + rng.gauss(0, 0.07)
         for n, c in enumerate(clean)]
# centred 8-tap moving average: y[n] = (1/8) * sum x[n-4 .. n+3]
filt = [sum(noisy[min(max(k, 0), N - 1)] for k in range(n - 4, n + 4)) / TAPS for n in range(N)]
assert abs(sum(0.18 * math.sin(2 * math.pi * k / TAPS) for k in range(TAPS))) < 1e-9


def poly(sig, top, h):
    lo, hi = -0.45, 1.25
    return " ".join(f"{n * 1100 / (N - 1):.1f},{top + h - (v - lo) / (hi - lo) * h:.1f}"
                    for n, v in enumerate(sig))


# ---- 90 DSP blocks: PAR 32, PIPE 32, SEQ 4, free 22 (routed report)
cells, colours = [], ["#2b74cc"] * 32 + ["#0f9a7e"] * 32 + ["#d9861a"] * 4 + ["#dfe5e9"] * 22
assert len(colours) == 90
for i, col in enumerate(colours):
    x, y = (i % 15) * 34, (i // 15) * 34
    cells.append(f'<rect x="{x}" y="{y}" width="28" height="28" rx="5" fill="{col}"/>')

html = (SRC / "pitch_template.html").read_text(encoding="utf-8")
for key, val in {"{{NOISY}}": poly(noisy, 50, 200), "{{CLEAN}}": poly(filt, 320, 200),
                 "{{GRID}}": "".join(cells)}.items():
    assert key in html, key
    html = html.replace(key, val)
OUT_HTML.write_text(html, encoding="utf-8")
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                "--allow-file-access-from-files", f"--print-to-pdf={OUT_PDF}", OUT_HTML.as_uri()],
               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("wrote", OUT_PDF)

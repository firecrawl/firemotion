"""Times the same bar chart in Firemotion, HyperFrames and Remotion.

Every run has a new title, so each one is "change the words and render again" and nothing can come from a cache.
The rounds are interleaved, and the median of each row is printed. Run it with nothing else going on:

    (cd bench/hyperframes && bun install) && (cd bench/remotion && bun install) && python3 bench/run.py
"""
import json, os, statistics, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.dirname(HERE)
OUT = os.path.join(HOME, "out", "bench")
ROUNDS = int(sys.argv[1]) if len(sys.argv) > 1 else 3
os.makedirs(OUT, exist_ok=True)

BARS = "Mercury: 4.9; Mars: 6.8; Venus: 12.1; Earth: 12.8; Neptune: 49.5; Uranus: 51.1; Saturn: 120.5; Jupiter: 143.0"

def firemotion(title, out):
    return HOME, ["bun", "src/cli.ts", "render", "bar-chart", "--set", f"title={title}", "--set", f"bars={BARS}", "--set", "note=Diameter, thousand km", "--set", "camera=still", "-o", out]
def hyperframes(*more):
    return lambda title, out: (f"{HERE}/hyperframes", ["node_modules/.bin/hyperframes", "render", "film", "-o", out, "--quiet", "--variables", json.dumps({"title": title}), *more])
def remotion(blur, *more):
    return lambda title, out: (f"{HERE}/remotion", ["node_modules/.bin/remotion", "render", "src/index.tsx", "bars", out, "--log=error", f"--props={json.dumps({'title': title, 'blur': blur})}", *more])

FAST = ("--concurrency=100%", "--hardware-acceleration=if-possible")
ROWS = {
    "firemotion, motion blur": firemotion,
    "hyperframes, motion blur": hyperframes(),
    "hyperframes, motion blur, tuned": hyperframes("--gpu"),
    "hyperframes, no blur": hyperframes("--page-motion-blur", "off"),
    "hyperframes, no blur, tuned": hyperframes("--page-motion-blur", "off", "--gpu"),
    "remotion, motion blur": remotion(True),
    "remotion, motion blur, tuned": remotion(True, *FAST),
    "remotion, no blur": remotion(False),
    "remotion, no blur, tuned": remotion(False, *FAST),
}
took = {name: [] for name in ROWS}
for turn in range(ROUNDS):
    for name, make in ROWS.items():
        out = os.path.join(OUT, name.replace(", ", "-").replace(" ", "-") + ".mp4")
        if os.path.exists(out): os.remove(out)
        where, command = make(f"How big are planets, take {turn + 1}?", out)
        start = time.perf_counter()
        done = subprocess.run(command, cwd=where, capture_output=True, text=True)
        spent = time.perf_counter() - start
        if done.returncode or not os.path.exists(out): sys.exit(f"{name} failed:\n{done.stdout[-800:]}{done.stderr[-800:]}")
        took[name].append(spent)
for name, all in took.items():
    print(f"{statistics.median(all):6.2f} s  {name:34} ({', '.join(f'{s:.2f}' for s in all)})")

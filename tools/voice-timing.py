"""Measure shipped voice takes without modifying them. Needs numpy and FFmpeg or imageio-ffmpeg."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import shutil
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FFMPEG = shutil.which("ffmpeg")
if not FFMPEG:
    from imageio_ffmpeg import get_ffmpeg_exe
    FFMPEG = get_ffmpeg_exe()


def measure(path):
    raw = subprocess.check_output([FFMPEG, "-v", "error", "-i", str(path),
                                   "-ar", "24000", "-ac", "1", "-f", "f32le", "-"])
    samples = np.frombuffer(raw, dtype="<f4")
    frames = samples[:samples.size // 240 * 240].reshape(-1, 240)
    rms = np.sqrt((frames ** 2).mean(axis=1))
    metrics = {}
    for db in (-52, -40):
        active = np.flatnonzero(rms > 10 ** (db / 20))
        if not active.size:
            raise ValueError(f"{path.name} below {db} dBFS throughout")
        metrics[db] = (int(active[0]) * 10, int(len(rms) - active[-1] - 1) * 10,
                       int(np.diff(active).max(initial=1) - 1) * 10)
    return path.stem, metrics


def report(language, files):
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(measure, files))
    if not results:
        print(language, "no local recordings")
        return
    print(language, len(results), "files, 10 ms RMS windows")
    for db in (-52, -40):
        for k, label in enumerate(("lead", "tail", "interior")):
            rows = sorted(((data[db][k], name) for name, data in results), reverse=True)
            stats = np.percentile([value for value, _ in rows], [50, 95, 100])
            print(db, "dBFS", label, "ms p50/p95/max", stats.round().astype(int), rows[:3])


if __name__ == "__main__":
    report("ja", sorted((ROOT / "src/audio/ja").glob("*.mp3")))
    # The optional Chinese track falls back to text on rewritten lines.
    pickups = json.loads((ROOT / "voice/recording/playback.json").read_text(encoding="utf-8"))
    replaced = {row["id"] for row in pickups}
    report("zh", [p for p in (ROOT / "voice/recording/wav").glob("*_zh.wav")
                  if p.stem[:-3] not in replaced])

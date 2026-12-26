#!/usr/bin/env python3
"""Cuts the match announcer's lines out of the owner's two recordings (GCA V1, v1.0.149).

Both takes read the same 24 lines in the same order. Usage:
    cut.py take-a.mp3 take-b.mp3 OUT_DIR
Writes OUT_DIR/<name>-a.mp3 and <name>-b.mp3, all at the same loudness.
"""
import re, subprocess, sys
from pathlib import Path

# the lines in the order they are spoken
NAMES = [f'line-{i:02d}' for i in range(1, 25)]
# where each line starts and ends, in seconds
TAKES = {
    'a': [(0, 1.29), (1.81, 3.62), (4.04, 5.73), (6.12, 7.97), (8.52, 10.83), (11.33, 13.18), (13.82, 15.45), (15.84, 18.22),
          (18.73, 20.64), (21.19, 23.66), (24.12, 26.35), (26.86, 29.18), (29.71, 31.94), (32.56, 34.06), (34.59, 36.85), (37.46, 40.28),
          (40.86, 43.47), (44.08, 46.10), (46.59, 48.32), (48.80, 51.61), (52.16, 54.70), (54.95, 57.79), (58.33, 60.92), (61.52, 63.80)],
    'b': [(0, 1.46), (1.81, 3.60), (3.94, 5.47), (6.00, 7.99), (8.44, 10.55), (11.04, 12.84), (13.33, 14.94), (15.33, 17.54),
          (18.00, 19.82), (20.33, 22.80), (23.31, 25.53), (25.91, 28.29), (28.77, 30.93), (31.37, 32.88), (33.33, 35.28), (35.98, 38.57),
          (39.28, 41.70), (42.14, 44.19), (44.68, 46.28), (46.70, 49.39), (49.87, 52.42), (52.85, 55.49), (56.00, 58.39), (58.82, 61.03)],
}
LUFS, HEAD, TAIL = -15.0, 0.04, 0.16   # loudness; the quiet kept before and after the words


def ff(*args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', *map(str, args)], capture_output=True, text=True, check=True).stderr


def cut(src, spans, take, out):
    for i, (name, (s, e)) in enumerate(zip(NAMES, spans, strict=True)):
        before = spans[i - 1][1] if i else 0
        after = spans[i + 1][0] if i + 1 < len(spans) else e + TAIL
        s, e = max(s - HEAD, (s + before) / 2, 0), min(e + TAIL, (e + after) / 2 if i + 1 < len(spans) else after)
        trim = f'atrim={s:.3f}:{e:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={e - s - 0.09:.3f}:d=0.09'
        # padded, because loudness is measured over at least 0.4 s and a short line would read too quiet
        log = ff('-i', src, '-af', f'{trim},apad=pad_dur=0.5,ebur128', '-f', 'null', '-')
        gain = LUFS - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])
        ff('-i', src, '-af', f'{trim},volume={gain:.2f}dB,alimiter=limit=0.9:level=false', '-map_metadata', '-1', '-ac', 1, '-ar', 44100, '-b:a', '96k', out / f'{name}-{take}.mp3')


if __name__ == '__main__':
    out = Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    for take, src in zip('ab', sys.argv[1:3]):
        cut(src, TAKES[take], take, out)

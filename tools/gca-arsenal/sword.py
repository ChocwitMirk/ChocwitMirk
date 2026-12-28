# The light sword's sounds in GCA V1 (v1.0.269): blades coming out, a cut, the lunge, a hit. Synthesised, nothing sampled.
# Needs ffmpeg and numpy. Run from the repo root: python3 tools/gca-arsenal/sword.py
import subprocess, numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = 44100; OUT = 'games/gca-v1/assets/gca-audio/'; rng = np.random.default_rng(269)
T = lambda s: np.arange(int(s * R)) / R
def noise(t, lo, hi):
    F = np.fft.rfft(rng.standard_normal(len(t))); f = np.fft.rfftfreq(len(t), 1 / R); F *= 1 / np.sqrt(1 + (f / hi) ** 6) * (1 - 1 / np.sqrt(1 + (f / max(1, lo)) ** 6)); y = np.fft.irfft(F, len(t)); return y / abs(y).max()
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def tone(t, f): return np.sin(2 * np.pi * np.cumsum(f * np.ones(len(t))) / R)
def buzz(t, f): p = np.cumsum(f * np.ones(len(t))) / R; return sum(np.sin(2 * np.pi * p * n) / n for n in range(1, 9))
def crackle(t, rate): k = (rng.random(len(t)) < rate / R).astype(float); return np.convolve(k * rng.uniform(.4, 1, len(t)), np.exp(-np.arange(400) / 60) * rng.standard_normal(400))[:len(t)]
def save(name, y, peak=.8, drive=1.3):
    y = np.tanh(y / abs(y).max() * drive) / np.tanh(drive); n = int(min(.05, len(y) / R / 4) * R); y[-n:] *= np.linspace(1, 0, n); y[:40] *= np.linspace(0, 1, 40)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', OUT + name + '.mp3'], input=(y * peak).astype(np.float32).tobytes(), check=True)
t = T(.85); f = 95 + 150 * (1 - np.exp(-t * 9)); save('swd_on', .8 * noise(t, 900, 8000) * env(t, .012, .07) + .7 * buzz(t, f) * env(t, .05, .28) * (1 + .3 * np.sin(2 * np.pi * 31 * t)) + .5 * tone(t, 700 + 1500 * (1 - np.exp(-t * 14))) * env(t, .02, .1) + .5 * crackle(t, 90) * env(t, .03, .25), .7)
t = T(.45); b = np.exp(-((t - .11) / .06) ** 2); save('swd_swing', noise(t, 400, 3600) * b + .75 * buzz(t, 130 + 150 * b) * (.15 + b) * env(t, .03, .14) + .3 * crackle(t, 70) * env(t, .05, .12), .75)
t = T(.7); b = np.exp(-((t - .2) / .12) ** 2); save('swd_lunge', noise(t, 250, 2800) * b + .9 * buzz(t, 85 + 210 * np.minimum(1, t / .3) ** 2) * env(t, .16, .16) + .5 * tone(t, 300 + 900 * np.minimum(1, t / .3)) * b + .35 * crackle(t, 110) * env(t, .1, .2), .85, 1.7)
t = T(.6); save('swd_hit', noise(t, 700, 7500) * env(t, .002, .06) + .9 * buzz(t, 70 + 260 * np.exp(-t * 16)) * env(t, .003, .13) + tone(t, 60 + 130 * np.exp(-t * 24)) * env(t, .003, .11) + .8 * crackle(t, 260) * env(t, .01, .17), .9, 2)

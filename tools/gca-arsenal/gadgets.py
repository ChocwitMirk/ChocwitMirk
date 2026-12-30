# Makes the sounds of GCA V1's grapple gun and shrink ray (v1.0.272). All synthesised here, nothing is sampled. Needs ffmpeg and numpy.
# Run from the repo root: python3 tools/gca-arsenal/gadgets.py
import subprocess, numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = 44100; OUT = 'games/gca-v1/assets/gca-audio/'; rng = np.random.default_rng(272)
T = lambda s: np.arange(int(s * R)) / R
def sweep(t, a, b, k): return np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t * k)) / R)
def tone(f): return np.sin(2 * np.pi * np.cumsum(f) / R)
def noise(t, lo, hi):
    F = np.fft.rfft(rng.standard_normal(len(t))); f = np.fft.rfftfreq(len(t), 1 / R); F *= 1 / np.sqrt(1 + (f / hi) ** 6) * (1 - 1 / np.sqrt(1 + (f / max(1, lo)) ** 6)); y = np.fft.irfft(F, len(t)); return y / abs(y).max()
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def save(name, y, peak=.8, drive=1.2):
    y = np.tanh(y / abs(y).max() * drive) / np.tanh(drive); n = int(min(.03, len(y) / R / 4) * R); y[-n:] *= np.linspace(1, 0, n); y[:40] *= np.linspace(0, 1, 40)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', OUT + name + '.mp3'], input=(y * peak).astype(np.float32).tobytes(), check=True)
# the plunger leaves: a hollow pop, air, the rope running out
t = T(.55); save('arm_cup_out', sweep(t, 420, 95, 28) * env(t, .002, .07) + .5 * noise(t, 300, 2600) * env(t, .002, .05) + .22 * noise(t, 2200, 7000) * (np.sin(2 * np.pi * 46 * t) > 0) * env(t, .04, .16))
# it sticks: a wet slap and the suck of the rubber
t = T(.4); b = np.maximum(0, t - .045); save('arm_cup_stick', .8 * noise(t, 400, 3500) * env(t, .001, .014) + sweep(t, 300, 80, 45) * env(t, .001, .05) + (t > .045) * .8 * tone(260 + 900 * np.minimum(1, b / .09)) * env(b, .02, .035))
# reeling in
t = T(.9); u = t / t[-1]; f = 90 + 190 * u; save('arm_reel', (np.sign(tone(f)) * .3 + tone(f * 2.01) * .4 + .35 * noise(t, 1200, 5000)) * (1 + .6 * np.sin(2 * np.pi * np.cumsum(24 + 30 * u) / R)) * np.minimum(1, t / .04) * (1 - u) ** .5, .5)
# the ray: a warbling theremin
t = T(.6); save('arm_shrinkray', tone((1500 * np.exp(-t * 3.2) + 260) * (1 + .09 * np.sin(2 * np.pi * 34 * t))) * env(t, .004, .2) + .4 * tone((2250 * np.exp(-t * 3.2) + 390) * (1 + .09 * np.sin(2 * np.pi * 34 * t + 1))) * env(t, .004, .14) + .2 * noise(t, 2500, 8000) * env(t, .002, .03))
# getting smaller: steps going up, as a small thing sounds; growing: the same going down, and a deep end
def steps(name, fs, d, low):
    t = T(d * len(fs) + .25); y = np.zeros(len(t))
    for i, f in enumerate(fs): s = np.maximum(0, t - i * d); y += (t >= i * d) * (np.sin(2 * np.pi * f * s) + .3 * np.sin(4 * np.pi * f * s)) * env(s, .004, .06)
    if low: s = np.maximum(0, t - d * len(fs) * .7); y += (s > 0) * 1.1 * sweep(s, 60, 130, 8) * env(s, .05, .12)
    save(name, y, .6)
steps('arm_shrink', [330, 415, 523, 659, 831, 1047, 1319, 1661], .05, False); steps('arm_grow', [1319, 1047, 831, 659, 523, 415, 330], .05, True)
# squished
t = T(.5); g = noise(t, 200, 1700) * (.4 + .6 * (np.sin(2 * np.pi * np.cumsum(30 + 60 * np.exp(-t * 6)) / R) > -.2)); save('arm_squish', g * env(t, .004, .1) + .9 * sweep(t, 210, 55, 22) * env(t, .002, .06) + .5 * noise(t, 1500, 6000) * env(np.maximum(0, t - .02), .004, .03), .9, 1.8)

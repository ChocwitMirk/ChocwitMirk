# Makes the sounds of GCA V1's v1.0.221 guns (volt pistol, Shardstorm, Sunlance, Skullbug, buzz disc, bouncer, gust cannon) and of the nail gun (v1.0.256).
# All of them are synthesised here, nothing is sampled. Needs ffmpeg and numpy. Run from the repo root: python3 tools/gca-arsenal/bake.py
import subprocess, numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = 44100; OUT = 'games/gca-v1/assets/gca-audio/'; rng = np.random.default_rng(203)
T = lambda s: np.arange(int(s * R)) / R
def sweep(t, a, b, k): return np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t * k)) / R)   # a falls (or climbs) to b
def noise(t, lo, hi):   # noise between two frequencies
    F = np.fft.rfft(rng.standard_normal(len(t))); f = np.fft.rfftfreq(len(t), 1 / R); F *= 1 / np.sqrt(1 + (f / hi) ** 6) * (1 - 1 / np.sqrt(1 + (f / max(1, lo)) ** 6)); y = np.fft.irfft(F, len(t)); return y / abs(y).max()
env = lambda t, a, d: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def save(name, y, peak=.8, drive=1.2):
    y = np.tanh(y / abs(y).max() * drive) / np.tanh(drive); n = int(min(.03, len(y) / R / 4) * R); y[-n:] *= np.linspace(1, 0, n); y[:40] *= np.linspace(0, 1, 40)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', OUT + name + '.mp3'], input=(y * peak).astype(np.float32).tobytes(), check=True)
for i, p in ((1, 1), (2, 1.08)):
    t = T(.42); save(f'arm_volt_0{i}', sweep(t, 2400 * p, 260 * p, 17) * env(t, .002, .075) + .5 * np.sign(sweep(t, 1200 * p, 130 * p, 15)) * env(t, .002, .05) + .45 * noise(t, 1500, 7000) * env(t, .001, .022) + .5 * sweep(t, 190, 70, 20) * env(t, .002, .06))
t = T(1.1); save('arm_volt_big', sweep(t, 1500, 90, 6) * env(t, .004, .3) + .7 * np.sign(sweep(t, 700, 45, 6)) * env(t, .004, .22) + .6 * noise(t, 800, 6000) * env(t, .002, .12) + sweep(t, 120, 42, 9) * env(t, .004, .3), drive=1.8)
t = T(1.0); u = t / t[-1]; ph = 2 * np.pi * np.cumsum(140 + 760 * u ** 2) / R; save('arm_charge', (np.sin(ph) + .5 * np.sin(2.01 * ph) + .25 * np.sign(np.sin(ph * .5))) * (.25 + .75 * u) * (1 + .3 * np.sin(2 * np.pi * (9 + 22 * u) * t)) + .1 * noise(t, 2000, 9000) * u, .55)
for i, p in ((1, 1), (2, 1.13), (3, .92)):
    t = T(.3); save(f'arm_shard_0{i}', sweep(t, 3600 * p, 1700 * p, 30) * env(t, .001, .05) + .5 * np.sin(2 * np.pi * 4300 * p * t) * env(t, .001, .09) + .5 * noise(t, 2500, 9000) * env(t, .001, .018) + .5 * sweep(t, 420, 160, 30) * env(t, .001, .035))
t = T(.7); y = noise(t, 1800, 9000) * env(t, .001, .1); 
for f, d in ((2100, 0), (2790, .02), (3370, .045), (4180, .07), (5230, .1)): s = np.maximum(0, t - d); y += .5 * np.sin(2 * np.pi * f * s) * np.exp(-s / .14) * (t > d)
save('arm_shard_burst', y + 1.1 * sweep(t, 260, 60, 14) * env(t, .002, .14))
t = T(1.5); save('arm_beam', (noise(t, 60, 900) * env(t, .004, .4) + sweep(t, 260, 48, 3) * env(t, .003, .5) + .5 * np.sign(sweep(t, 920, 180, 4)) * env(t, .002, .25) + .5 * noise(t, 2500, 10000) * env(t, .001, .16)), .9, 2.2)
t = T(.6); wob = 1 + .5 * np.sin(2 * np.pi * 46 * t); save('arm_bug_out', (np.sign(sweep(t, 90, 250, 7)) * .5 + noise(t, 300, 2500) * .5) * wob * env(t, .01, .2) + .8 * sweep(t, 300, 80, 25) * env(t, .002, .05))
t = T(1.0); u = t / t[-1]; ph = 2 * np.pi * np.cumsum(330 + 520 * u) / R; save('arm_drill', (np.sign(np.sin(ph)) * .45 + np.sin(ph * 2.02) * .4 + .5 * noise(t, 1200, 6000)) * (1 + .5 * np.sin(2 * np.pi * 61 * t)) * np.minimum(1, t / .05), .6)
t = T(.6); y = .7 * noise(t, 900, 5000) * env(t, .004, .09)
for f in (1210, 1873, 2660, 3920): y += .4 * np.sin(2 * np.pi * f * t) * np.exp(-t / .16)
save('arm_disc_out', y + .8 * sweep(t, 330, 90, 18) * env(t, .002, .07))
for i, p in ((1, 1), (2, 1.17)):
    t = T(.45); y = .5 * noise(t, 2500, 9000) * env(t, .001, .02)
    for f, d in ((1730, .13), (2517, .11), (3391, .08), (4703, .05)): y += .45 * np.sin(2 * np.pi * f * p * t) * np.exp(-t / d)
    save(f'arm_disc_hit_0{i}', y, .65)
for i, p in ((1, 1), (2, .93)):
    t = T(.5); save(f'arm_thump_0{i}', sweep(t, 330 * p, 62 * p, 26) * env(t, .002, .11) + .5 * noise(t, 150, 1600) * env(t, .002, .045) + .25 * np.sin(2 * np.pi * 900 * p * t) * env(t, .001, .02), .85, 1.8)
t = T(.9); save('arm_gust', noise(t, 90, 1500) * env(t, .012, .2) + .9 * sweep(t, 160, 38, 9) * env(t, .004, .2) + .4 * noise(t, 1500, 6000) * env(t, .02, .1), .9, 1.8)
t = T(.8); u = t / t[-1]; ph = 2 * np.pi * np.cumsum(60 + 360 * np.minimum(1, u * 1.2)) / R; save('arm_spin', (np.sin(ph) + .5 * np.sin(3 * ph) + .3 * noise(t, 400, 3000)) * (.3 + .7 * u), .4)
# v1.0.256: the nail gun: the click of the nose, the piston, then the air going out; and a nail going in
for i, p in ((1, 1), (2, 1.07), (3, .94)):
    t = T(.3); b = np.maximum(0, t - .012); save(f'arm_nail_0{i}', .5 * noise(t, 2500, 9000) * env(t, .0006, .004) + (t > .012) * (1.2 * sweep(b, 310 * p, 95 * p, 45) * env(b, .001, .028) + .8 * noise(t, 500, 4200) * env(b, .001, .014) + .35 * np.sin(2 * np.pi * 2350 * p * b) * np.exp(-b / .016)) + .3 * noise(t, 3000, 11000) * env(np.maximum(0, t - .035), .012, .055) * (t > .035), .85, 1.7)
for i, p in ((1, 1), (2, 1.19)):
    t = T(.22); save(f'arm_nail_hit_0{i}', sweep(t, 520 * p, 210 * p, 60) * env(t, .001, .022) + .5 * noise(t, 900, 5000) * env(t, .0006, .008) + sum(.22 * np.sin(2 * np.pi * f * p * t) * np.exp(-t / d) for f, d in ((3150, .05), (4870, .035), (6620, .02))), .7)
# v1.0.267: the bow (the string, the creak of drawing it, an arrow going in) and the flamethrower catching light
for i, p in ((1, 1), (2, 1.09)):
    t = T(.45); save(f'arm_bow_0{i}', sum(a * np.sin(2 * np.pi * f * p * t * (1 + .05 * np.exp(-t * 40))) * np.exp(-t / d) for f, a, d in ((128, 1, .09), (257, .6, .06), (391, .35, .04), (660, .2, .025))) + .55 * noise(t, 500, 4500) * env(t, .001, .014) + .35 * noise(t, 1800, 7000) * env(t, .012, .06), .8)
t = T(.7); u = t / t[-1]; save('arm_bow_draw', noise(t, 260, 1500) * (.35 + .65 * (np.sin(2 * np.pi * np.cumsum(17 + 24 * u) / R) > .55)) * np.sin(np.pi * u) ** .6, .5)
for i, p in ((1, 1), (2, 1.16)):
    t = T(.4); save(f'arm_arrow_hit_0{i}', sweep(t, 340 * p, 120 * p, 50) * env(t, .001, .035) + .6 * noise(t, 500, 3800) * env(t, .0006, .011) + .4 * np.sin(2 * np.pi * 74 * p * t) * np.sin(2 * np.pi * 27 * t) * env(t, .01, .1), .8)
t = T(.7); save('arm_flame_on', noise(t, 60, 900) * env(t, .05, .18) + .4 * noise(t, 1200, 6000) * env(t, .02, .08), .8, 1.6)

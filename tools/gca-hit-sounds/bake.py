# Cuts GCA V1's hit, shield, heartbeat, bullet, reload, laser and machine gun sounds out of the recordings the owner sent (in src/).
# Needs ffmpeg and numpy. Run from anywhere: python3 tools/gca-hit-sounds/bake.py
import subprocess, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = HERE + '/src/'; OUT = HERE + '/../../games/gca-v1/assets/gca-audio/'; R = 44100
FILES = {k: next(f for f in os.listdir(SRC) if k in f) for k in ['wood', 'shield-guard', 'heart-beat', 'm249', 'laser', 'bullet-hit', 'whizzlecrack', '080997', '080888', '072782', 'ricochet', 'whizzby', '117041', '395178', '80901', '504027', '1911', '36524', '639573', '306663', '6209', '369789', '494317', '494320', '313723']}

def load(k):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + FILES[k], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def highpass(x, hz):   # smooth and without delay: what lies far below hz only eats loudness (the wood hit is mostly a 20 Hz wobble)
    n = len(x) + R // 4; F = np.fft.rfft(x, n); q = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(F * q**4 / (q**4 + hz**4), n)[:len(x)]
def cut(x, a, length, fade=.35):
    y = x[int(a * R):int((a + length) * R)].copy(); y[:66] *= np.linspace(0, 1, 66); f = int(fade * len(y)); y[-f:] *= np.cos(np.linspace(0, np.pi, f)) * .5 + .5; return y
def flanger(x, rate, tail=.12, low=.0004, high=.0055, feedback=.62, mix=.9, start=0):
    # a copy of the sound a few thousandths of a second late, the delay sweeping up and down, fed back into itself
    x = np.concatenate([x, np.zeros(int(tail * R))]); n = len(x); d = (low + (high - low) * (.5 - .5 * np.cos(2 * np.pi * (rate * np.arange(n) / R + start)))) * R; w = np.zeros(n); y = np.zeros(n)
    for i in range(n):
        p = i - d[i]; j = int(np.floor(p)); late = 0 if j < 0 else w[j] + (w[j + 1] - w[j]) * (p - j); w[i] = x[i] + feedback * late; y[i] = x[i] + mix * late
    return cut(y, 0, n / R)
def loud(y):   # loudness of the loudest 50 ms, the way an ear hears it (less bass)
    z = highpass(y, 150); k = int(.05 * R); return np.sqrt(np.convolve(z * z, np.ones(k) / k, 'same').max())
def save(name, y, like=None):   # like: this loud; otherwise the loudest point at 0.86. Never clips
    g = .86 / abs(y).max()
    if like: g = like / loud(y); y = y * g; g = 1; top = abs(y).max(); y = np.tanh(y / .9) * .9 if top > .86 else y
    y = y * g; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', OUT + name + '.mp3'], input=y.astype(np.float32).tobytes(), check=True)
    print(f'{name:22} {len(y) / R:.2f} s  peak {abs(y).max():.2f}  loud {loud(y):.3f}')

wood = cut(highpass(load('wood'), 90), .05, .3); save('hit_wood', wood); save('hit_wood_shield', flanger(wood, 3.2))
guard = cut(highpass(load('shield-guard'), 35), .04, .8); save('shield_break', guard); save('shield_break_enemy', flanger(guard, 1.6, .2))
heart = highpass(load('heart-beat'), 25)
for i, a in enumerate([17.28, 33.59], 1): save(f'heart_beat_0{i}', cut(heart, a, .6, .25))

near = .2   # bullets passing you, all equally loud
save('near_bullet_01', cut(highpass(load('whizzby'), 120), .615, .5), near)
wz = highpass(load('whizzlecrack'), 160); save('near_bullet_02', cut(wz, .515, .45), near); save('near_bullet_03', cut(wz, .085, .42), near)
save('near_bullet_04', cut(highpass(load('080997'), 120), .08, .45), near)
wall = .16   # bullets hitting something
save('wall_bullet_01', cut(highpass(load('bullet-hit'), 45), .055, .42), wall)
save('wall_bullet_02', cut(highpass(load('080888'), 80), .055, .35), wall); save('wall_bullet_03', cut(highpass(load('072782'), 80), .085, .6), wall)
ric = highpass(load('ricochet'), 100)
for i, (a, l) in enumerate([(.035, .45), (.56, .42), (1.004, .55), (1.637, .26)], 1): save(f'ricochet_0{i}', cut(ric, a, l), wall)

# reloads, in three steps: the magazine out, the magazine in, the slide or bolt
step = .2; g2, pi, ot = highpass(load('504027'), 50), highpass(load('1911'), 50), highpass(load('117041'), 50)
save('reload_out_01', cut(ot, .09, .28, .2), step); save('reload_out_02', cut(g2, .16, .28), step)
save('reload_in_01', cut(highpass(load('395178'), 50), .385, .28, .25), step); save('reload_in_02', cut(highpass(load('80901'), 50), .02, .34, .3), step)
save('reload_bolt_01', cut(g2, .88, .33, .25), step); save('reload_bolt_02', cut(ot, .355, .24), step)
save('reload_pistol_in', cut(pi, .04, .25, .25), step); save('reload_pistol_slide', cut(pi, .3, .28, .3), step)
save('gun_empty', cut(highpass(load('6209'), 60), .045, .32, .1), .16)   # the click of an empty gun
sh = highpass(load('36524'), 50)
for i, a in enumerate([.47, .855, 1.29, 1.66], 1): save(f'reload_shell_0{i}', cut(sh, a, .33), step)   # one shell each
save('reload_pump_02', cut(highpass(load('639573'), 40), .04, .66, .15), .23)   # the other pump is ivanisms ... variation-b-639572.mp3, as it is
las = highpass(load('laser'), 50)
for i, a in enumerate([.035, .995, 2.545, 4.645], 1): save(f'gun_laser_0{i}', cut(las, a, .34), .24)
m = highpass(load('m249'), 40); tail = m[int(2.84 * R):int(3.4 * R)]
for i, a in enumerate([.042, .365, .905, 1.605], 1):   # one round, then the way the last round rings out
    k, x = int(.074 * R), int(.012 * R); y = np.concatenate([m[int(a * R):int(a * R) + k], np.zeros(len(tail) - x)]); r = np.linspace(0, 1, x); y[k - x:k] *= 1 - r; t = tail.copy(); t[:x] *= r; y[k - x:k - x + len(t)] += t
    save(f'gun_m249_0{i}', cut(y, 0, .5, .5), .24)
saw = highpass(load('306663'), 80)   # the blade going out: the saw biting in, then fading as it flies off; and short bites for what it hits
save('gun_saw_01', cut(saw, 2.98, .8, .75), .22); save('gun_saw_02', cut(saw, 13.17, .75, .75), .22)
save('saw_bite_01', cut(saw, 9.18, .3, .6), .2); save('saw_bite_02', cut(saw, 4.0, .3, .6), .2)
# explosions: every normal one, big ones (rockets, tanks, cars, aircraft, gas) and walls coming down
save('boom_blast', cut(highpass(load('494317'), 22), .015, 2.2, .35), .34); save('boom_big', cut(highpass(load('369789'), 22), .018, 4.4, .35), .32); save('boom_debris', cut(highpass(load('494320'), 22), .015, 2.2, .3), .34)
save('match_lose', cut(highpass(load('313723'), 30), .34, 5.7, .12))   # you lost the match

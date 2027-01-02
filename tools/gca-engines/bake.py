# Cuts GCA V1's engine, starter, tyre and rotor sounds out of the recordings in games/gca-v1/assets/gca-audio.
# Most of those are whole drives or several starts in a row, so the game must not loop or play them as they are.
# Needs ffmpeg and numpy. Run from anywhere: python3 tools/gca-engines/bake.py
# A loop is saved with PAD seconds of itself before and after, so the game can loop from PAD to (length - PAD) without a click,
# whatever silence the mp3 decoder adds. It prints the numbers for LOOPS in the game (streetSound): seconds, engine note in Hz.
import subprocess, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = HERE + '/../../games/gca-v1/assets/gca-audio/'; R = 44100; PAD = .15
def load(k):
    f = next(f for f in sorted(os.listdir(A)) if f.endswith(k + '.mp3'))
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', A + f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def highpass(x, hz):
    n = len(x) + R // 4; F = np.fft.rfft(x, n); q = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(F * q**4 / (q**4 + hz**4), n)[:len(x)]
def loud(y): z = highpass(y, 120); return np.sqrt((z * z).mean())
def note(x, lo, hi):   # the engine note: the lag at which the sound best repeats
    n = len(x); F = np.fft.rfft((x - x.mean()) * np.hanning(n), 2 * n); q = np.fft.rfftfreq(2 * n, 1 / R); F[(q < 20) | (q > 1200)] = 0
    a = np.fft.irfft(abs(F)**2); i, j = int(R / hi), int(R / lo); k = i + a[i:j].argmax(); return R / k, a[k] / a[0]
def steady(x, lo, hi):   # play it faster where the note is low and slower where it is high: one even note
    w, h = int(.25 * R), int(.05 * R); at = np.arange(0, len(x) - w, h); f = np.array([note(x[i:i + w], lo, hi)[0] for i in at]); f = np.convolve(np.pad(f, 3, 'edge'), np.ones(7) / 7, 'valid')
    mid = np.median(f); f = np.clip(f, mid * .9, mid * 1.1); rate = mid / np.interp(np.arange(len(x)), at + w / 2, f); p = np.cumsum(rate); p = p[p < len(x) - 1]; return np.interp(np.arange(0, 0 + len(p)) * 0 + p, np.arange(len(x)), x)
def even(x):   # the same loudness all along
    k = int(.3 * R); e = np.sqrt(np.convolve(np.pad(x * x, k, 'reflect'), np.ones(k) / k, 'same')[k:-k]); return x / np.maximum(e, e.max() * .05)
def loop(x, fade):   # the end runs into the start, lined up where the two match best
    f = int(fade * R); head = x[:f]; best, at = -2, 0
    for s in range(0, int(.05 * R), 4):
        t = x[len(x) - f - s:len(x) - s]; c = (head * t).sum() / np.sqrt((head**2).sum() * (t**2).sum())
        if c > best: best, at = c, s
    t = x[len(x) - f - at:len(x) - at]; y = x[:len(x) - f - at].copy(); u = np.linspace(0, 1, f); up, dn = (u, 1 - u) if best > .5 else (np.sin(u * np.pi / 2), np.cos(u * np.pi / 2)); y[:f] = head * up + t * dn; return y, best
def write(name, y, br='96k'):
    top = abs(y).max(); y = np.tanh(y / .9) * .9 if top > .85 else y
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, '-map_metadata', '-1', A + name + '.mp3'], input=y.astype(np.float32).tobytes(), check=True)
def engine(name, k, a, b, lo=0, hi=0, fade=.35, hp=28, level=.085):
    x = highpass(load(k), hp)[int(a * R):int(b * R)]
    if lo: x = steady(x, lo, hi)
    y, m = loop(even(x), fade); y *= level / loud(y); n = len(y); p = int(PAD * R); f = note(y, lo, hi) if lo else (0, 0)
    write(name, np.concatenate([y[-p:], y, y[:p]])); print(f"{name:14} {n / R:.4f} s  note {f[0]:.1f} Hz ({f[1]:.2f})  seam {m:.2f}  peak {abs(y).max():.2f}")
def rotor(name, a, b, fade=.09, level=.085):   # the owner's helicopter (src/). It is an "8D" one: it swings from ear to ear and swells. The game places it, so: one channel, equally loud all along
    f = HERE + '/src/dragon-studio-helicopter-sound-8d-372463.mp3'; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
    k = int(.5 * R); e = [np.sqrt(np.convolve(np.pad(c * c, k, 'reflect'), np.ones(k) / k, 'same')[k:-k]) + 1e-4 for c in x.T]; lp = lambda q: np.convolve(np.pad(q, k, 'edge'), np.hanning(k) / np.hanning(k).sum(), 'same')[k:-k]
    near = lp((e[0] > e[1]).astype(float)); y = (x[:, 0] / e[0] * near + x[:, 1] / e[1] * (1 - near))[int(a * R):int(b * R)]   # whichever ear it is at, evened out
    n = len(y); env = np.convolve(abs(highpass(y, 60)), np.hanning(int(.02 * R)), 'same'); env -= env.mean(); w = int(.8 * R); f = int(fade * R); best = (-2, 0)   # end on the same point of a blade beat as it starts: compare the beats, not the noise
    for L in range(n - int(.5 * R) - w, n - w, 8):
        c = np.corrcoef(env[:w], env[L:L + w])[0, 1]
        if c > best[0]: best = (c, L)
    m, L = best; u = np.linspace(0, np.pi / 2, f); z = y[:L].copy(); z[:f] = y[:f] * np.sin(u) + y[L:L + f] * np.cos(u); z = highpass(np.tile(z, 3), 28)[L:2 * L]; z *= level / loud(z); q = int(PAD * R)
    write(name, np.concatenate([z[-q:], z, z[:q]]), '112k'); print(f"{name:14} {L / R:.4f} s  beats match {m:.2f}  peak {abs(z).max():.2f}")
def start(name, a, b, rate, hp, level, fade):   # one turn of the key
    x = highpass(load('490819'), hp)[int(a * R):int(b * R)]; y = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x); i = int(.01 * R); y[:i] *= np.linspace(0, 1, i); f = int(fade * R); y[-f:] *= np.cos(np.linspace(0, np.pi, f)) * .5 + .5
    y *= level / loud(y); write(name, y); print(f"{name:14} {len(y) / R:.2f} s  peak {abs(y).max():.2f}")
if __name__ == '__main__':
    engine('eng_car_idle', '321224', 2, 8)
    engine('eng_car', '188962', 3.3, 4.95, 42, 60, .3)
    engine('eng_v8_idle', '437781', .6, 7.2)
    engine('eng_diesel', '490819', 5.5, 9, 25, 36)
    engine('eng_race', '362035', 26, 28.6, 80, 110, .3)
    engine('eng_bike_idle', '99317', .5, 5.5, 34, 50)
    engine('tyre_skid', '6098', 6.05, 6.85, fade=.2, hp=300)
    rotor('heli_blades', 1.0, 8.6)
    start('start_car', .22, 1.55, 1.22, 110, .085, .45); start('start_truck', .22, 2.7, 1, 40, .085, .9); start('start_bike', .22, 1.3, 1.6, 160, .085, .35)

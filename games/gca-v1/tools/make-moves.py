#!/usr/bin/env python3
"""Cuts a few clips out of the owner's BaseCharacter690anis.glb into a small animation-only GLB for the game.

  python3 make-moves.py BaseCharacter690anis.glb out.glb "Clip name" "Clip name=New_Name" "Clip name@-90" ...

@degrees turns a clip about the vertical axis (the baseball pitch throws to its left, the game throws forward).

The model has the same skeleton as leafling.glb, so the clips play as they are. Kept: every bone's rotation and the hips'
position. Dropped: the mesh, scales (the head size is set by the game) and bone offsets, which never change.
Keys that a straight blend between their neighbours already gives are left out, and rotations are stored as 16-bit.
"""
import json, struct, sys
import numpy as np

def read(path):
    d = open(path, 'rb').read()
    n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n])
    return j, memoryview(d)[20 + n + 8:]

def accessor(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    assert a['componentType'] == 5126 and not v.get('byteStride')
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(b, '<f4', a['count'] * k, o).reshape(-1, k).copy()

def thin(t, v, tol):
    """keep the first, the last and every key a straight line between the kept ones misses by more than tol"""
    keep = [0]; stack = [(0, len(t) - 1)]; out = {0, len(t) - 1}
    while stack:
        a, b = stack.pop()
        if b - a < 2: continue
        u = ((t[a + 1:b] - t[a]) / (t[b] - t[a]))[:, None]
        e = np.abs(v[a] + (v[b] - v[a]) * u - v[a + 1:b]).max(1); k = int(e.argmax())
        if e[k] > tol: out.add(a + 1 + k); stack += [(a, a + 1 + k), (a + 1 + k, b)]
    return sorted(out)

def main(src, dst, want):
    j, b = read(src)
    names = [n.get('name') for n in j['nodes']]
    # the first clip of each name: the file holds some twice
    clips = {}
    for a in j['animations']: clips.setdefault(a['name'], a)
    used, blob, views, accs, anims = [], bytearray(), [], [], []
    def put(arr, typ, ct, lim=False):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes}); blob.extend(arr.tobytes())
        a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
        if ct == 5122: a['normalized'] = True
        if lim: a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
        accs.append(a); return len(accs) - 1
    for w in want:
        w, _, turn = w.partition('@'); turn = np.radians(float(turn or 0))
        old, _, new = w.partition('='); a = clips[old]; ch, sm = [], []
        for c in a['channels']:
            bone, path = names[c['target']['node']], c['target']['path']
            if path == 'scale' or (path == 'translation' and bone != 'spine'): continue
            s = a['samplers'][c['sampler']]
            t, v = accessor(j, b, s['input'])[:, 0], accessor(j, b, s['output'])
            if bone == 'spine' and path == 'translation':
                if np.hypot(v[0, 0], v[0, 2]) > .2: v[:, [0, 2]] -= v[0, [0, 2]]     # starts well away from the feet: bring it back
                if turn: x, z = v[:, 0].copy(), v[:, 2].copy(); v[:, 0] = x * np.cos(turn) + z * np.sin(turn); v[:, 2] = z * np.cos(turn) - x * np.sin(turn)
            if bone == 'spine' and path == 'rotation' and turn:
                s2, c2 = np.sin(turn / 2), np.cos(turn / 2); x, y, z, q = v.T.copy()
                v = np.stack([c2 * x + s2 * z, c2 * y + s2 * q, c2 * z - s2 * x, c2 * q - s2 * y], 1)
            if path == 'rotation':
                for i in range(1, len(v)):          # neighbours on the same side, so blends take the short way
                    if (v[i] * v[i - 1]).sum() < 0: v[i] = -v[i]
            k = thin(t, v, .002 if path == 'rotation' else .001); t, v = t[k], v[k]
            if path == 'rotation' and np.abs(v - v[0]).max() < 1e-3: t, v = t[:1], v[:1]     # a bone that holds still
            if bone not in used: used.append(bone)
            o = put(np.clip(np.round(v * 32767), -32767, 32767).astype('<i2'), 'VEC4', 5122) if path == 'rotation' else put(v.astype('<f4'), 'VEC3', 5126)
            sm.append({'input': put(t.astype('<f4'), 'SCALAR', 5126, True), 'output': o, 'interpolation': 'LINEAR'})
            ch.append({'sampler': len(sm) - 1, 'target': {'node': used.index(bone), 'path': path}})
        anims.append({'name': new or old.replace(' ', '_'), 'channels': ch, 'samplers': sm})
    while len(blob) % 4: blob.append(0)
    out = {'asset': {'version': '2.0', 'generator': 'gca make-moves.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(used)))}],
           'nodes': [{'name': n} for n in used], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accs, 'animations': anims}
    js = json.dumps(out, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(dst, len(anims), 'clips', 28 + len(js) + len(blob), 'bytes')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])

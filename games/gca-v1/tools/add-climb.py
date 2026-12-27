#!/usr/bin/env python3
"""Cuts the moves for climbing (gcaClimb) out of the big animation library and adds them to leafling_moves.glb.

  python3 add-climb.py leafling_anims.glb leafling_moves.glb

Climb_Wall: one round of hands and feet up a wall, looping. Climb_Over: pulling yourself up over a ledge. Vault_Over: a hop over
something low. The game moves the player, so the way each clip travels is taken out. Running it again replaces them.
"""
import gzip, importlib.util, json, os, struct, sys
import numpy as np
spec = importlib.util.spec_from_file_location('crawl', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'add-crawl.py'))
crawl = importlib.util.module_from_spec(spec); spec.loader.exec_module(crawl)

ease = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1))
CLIPS = [('climbing_up_wall', 'Climb_Wall', True), ('Ladder_Climb_Finish', 'Climb_Over', False), ('Unarmed_Vault', 'Vault_Over', False)]

def main(src, dst):
    j, b = crawl.read(src); J, blob = crawl.read(dst)
    J['animations'] = [a for a in J['animations'] if a['name'] not in [c[1] for c in CLIPS]]
    node = {n['name']: i for i, n in enumerate(J['nodes'])}
    def put(arr, typ, ct, lim=False):
        while len(blob) % 4: blob.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes}); blob.extend(arr.tobytes())
        a = {'bufferView': len(J['bufferViews']) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
        if ct == 5122: a['normalized'] = True
        if lim: a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
        J['accessors'].append(a); return len(J['accessors']) - 1
    for name, new, loop in CLIPS:
        clip = next(a for a in j['animations'] if a['name'] == name); ch, sm = [], []
        end = max(crawl.accessor(j, b, s['input']).max() for s in clip['samplers']); at = np.linspace(0, end, int(round(end * 15)) + 1); u = at / end; time = put(at.astype('<f4'), 'SCALAR', 5126, True)
        for c in clip['channels']:
            bone, path = j['nodes'][c['target']['node']]['name'], c['target']['path']
            if path == 'scale' or path == 'translation' and bone != 'spine' or bone not in node: continue
            s = clip['samplers'][c['sampler']]; t, v = crawl.accessor(j, b, s['input'])[:, 0], crawl.accessor(j, b, s['output'])
            if path == 'rotation':
                for i in range(1, len(v)):
                    if (v[i] * v[i - 1]).sum() < 0: v[i] = -v[i]
            v = np.stack([np.interp(at, t, v[:, k]) for k in range(v.shape[1])], 1)
            if loop: v = v - (v[-1] - v[0]) * (u[:, None] - (0 if path == 'translation' else .5))
            if path == 'translation':
                if new == 'Climb_Over': v[:, 1] -= (v[-1, 1] - .56) * np.clip(u / .75, 0, 1); v[:, 2] -= v[-1, 2] * ease((u - .45) / .55); v[:, 0] -= v[:, 0].mean()
                elif new == 'Vault_Over': v[:, 1] -= .27 * np.sin(np.pi * u); v[:, 2] -= v[-1, 2] * u
                else: v[:, 0] -= v[:, 0].mean()
            else: v /= np.linalg.norm(v, axis=1, keepdims=True)
            out = put(np.round(v * 32767).astype('<i2'), 'VEC4', 5122) if path == 'rotation' else put(v.astype('<f4'), 'VEC3', 5126)
            sm.append({'input': time, 'output': out, 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm) - 1, 'target': {'node': node[bone], 'path': path}})
        J['animations'].append({'name': new, 'channels': ch, 'samplers': sm}); print(new, round(end, 2), 's', len(ch), 'channels')
    while len(blob) % 4: blob.append(0)
    J['buffers'][0]['byteLength'] = len(blob); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    d = struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob
    open(dst, 'wb').write(gzip.compress(bytes(d), 9, mtime=0)); print(dst, len(J['animations']), 'clips')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])

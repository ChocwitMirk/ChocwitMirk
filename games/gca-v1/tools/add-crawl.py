#!/usr/bin/env python3
"""Cuts the hands-and-knees crawl of a downed player out of the big animation library and adds it to leafling_moves.glb as 'Crawl'.

  python3 add-crawl.py leafling_anims.glb leafling_moves.glb

The library's 'Low_Crawl' is empty. 'Crawl_and_Look_Back' crawls forward for 7 seconds with glances over the shoulder: frames
109 to 135 are the one stride that ends as it began. The way it travels is taken out (the game moves the player) and the small
difference left between the ends is spread over the stride, so it loops without a jump. Running it again replaces the clip.
"""
import gzip, json, struct, sys
import numpy as np

CLIP, NAME, A, B, FPS = 'Crawl_and_Look_Back', 'Crawl', 109, 135, 30
KIND = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}

def read(path):
    d = open(path, 'rb').read()
    if d[:2] == b'\x1f\x8b': d = gzip.decompress(d)
    n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); o = 28 + n
    return j, bytearray(d[o:o + j['buffers'][0]['byteLength']])

def accessor(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = KIND[a['type']]; assert not v.get('byteStride')
    t, s = {5126: ('<f4', 1), 5122: ('<i2', 32767)}[a['componentType']]
    return np.frombuffer(b, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype('f8') / s

def main(src, dst):
    j, b = read(src); J, blob = read(dst)
    J['animations'] = [a for a in J['animations'] if a['name'] != NAME]
    node = {n['name']: i for i, n in enumerate(J['nodes'])}
    def put(arr, typ, ct, lim=False):
        while len(blob) % 4: blob.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes}); blob.extend(arr.tobytes())
        a = {'bufferView': len(J['bufferViews']) - 1, 'componentType': ct, 'count': len(arr), 'type': typ}
        if ct == 5122: a['normalized'] = True
        if lim: a['min'] = [float(arr.min())]; a['max'] = [float(arr.max())]
        J['accessors'].append(a); return len(J['accessors']) - 1
    at = np.arange(A, B + 1) / FPS; u = np.linspace(0, 1, len(at))[:, None]; time = put((at - at[0]).astype('<f4'), 'SCALAR', 5126, True)
    clip = next(a for a in j['animations'] if a['name'] == CLIP); ch, sm = [], []
    for c in clip['channels']:
        bone, path = j['nodes'][c['target']['node']]['name'], c['target']['path']
        if path == 'scale' or path == 'translation' and bone != 'spine' or bone not in node: continue
        s = clip['samplers'][c['sampler']]; t, v = accessor(j, b, s['input'])[:, 0], accessor(j, b, s['output'])
        if path == 'rotation':
            for i in range(1, len(v)):
                if (v[i] * v[i - 1]).sum() < 0: v[i] = -v[i]
        v = np.stack([np.interp(at, t, v[:, k]) for k in range(v.shape[1])], 1)
        v = v - (v[-1] - v[0]) * (u - .5)                                   # ends meet halfway; for the hips this takes the travel out
        if path == 'translation': v[:, [0, 2]] -= v[:, [0, 2]].mean(0)
        else: v /= np.linalg.norm(v, axis=1, keepdims=True)
        out = put(np.round(v * 32767).astype('<i2'), 'VEC4', 5122) if path == 'rotation' else put(v.astype('<f4'), 'VEC3', 5126)
        sm.append({'input': time, 'output': out, 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm) - 1, 'target': {'node': node[bone], 'path': path}})
    J['animations'].append({'name': NAME, 'channels': ch, 'samplers': sm})
    while len(blob) % 4: blob.append(0)
    J['buffers'][0]['byteLength'] = len(blob); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    d = struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob
    open(dst, 'wb').write(gzip.compress(bytes(d), 9, mtime=0)); print(dst, len(ch), 'channels', len(J['animations']), 'clips')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])

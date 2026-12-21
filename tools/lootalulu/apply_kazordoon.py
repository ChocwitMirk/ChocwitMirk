#!/usr/bin/env python3
"""Write the Kazordoon plan (kazordoon_plan.js) into Lootalulu.cmworld (v0.7.369).

Usage: node kazordoon_plan.js > /tmp/plan.json && python3 apply_kazordoon.py /tmp/plan.json
Refuses to run twice (looks for the plan's first burrow name)."""
import json, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
MAP = os.path.join(HERE, '..', '..', 'games', 'looting-legends-playtest', 'assets', 'areas', 'Lootalulu.cmworld')
plan = json.load(open(sys.argv[1]))
d = json.load(open(MAP))
burrows = d['settings']['caves']['burrows']
if any(b.get('name') == plan['burrows'][0]['name'] for b in burrows):
    sys.exit('already applied')

burrows.extend(plan['burrows'])
objs = d['objects']
by = {o['uid']: o for o in objs}

# the crater stairs become a hole, and the stairs up in the glowing cave a rope spot under it
h = by['o_lootalulu06221']
h.update(assetId='tibia.landmark.383', name='Hole (into the glowing cave)')
h['metadata']['tibiaServerId'] = 383
r = by['o_lootalulu06222']
r.update(assetId='tibia.landmark.384', name='Rope Spot (the snowy valley)', position=[22, plan['ropeY'], 103])
r['metadata']['tibiaServerId'] = 384

def way(uid, sid, name, pos, kind, link):
    return {'uid': uid, 'assetId': 'tibia.landmark.%d' % sid, 'name': name, 'layer': 'gameplay', 'position': pos,
            'rotation': [0, 0, 0], 'scale': [1, 1, 1], 'visible': True, 'snapToGround': False, 'collision': 'none',
            'metadata': {'tibiaServerId': sid, 'caveWay': kind, 'caveLink': link}}
objs.append(way('kaz363_w001', 410, 'Stairs down (the dwarven halls)', [36, plan['craterY'], 120], 'in', 'lootalulu-crater-gate'))
objs.append(way('kaz363_w002', 1385, 'Stairs up (the crater)', [36, 50, 109], 'out', 'lootalulu-crater-gate'))

# the Hall at the top of the city stairs: an open gateway at the front, and the back door leads down into the halls
g = by['o_lootalulu04300']
g.update(assetId='kit.wall_gate.stone', name='City Wall (the Hall gate)', collision='none')
by['o_lootalulu04307']['metadata']['doorway'] = {'link': 'kaz-gate', 'exit': 3.14159, 'label': 'the Hall above the city'}

objs.extend(plan['objects'])
sp = {s['uid']: s for s in d['spawns']}
for uid, y in plan['spawnFix'].items():
    sp[uid]['position'][1] = y
d['spawns'].extend(plan['spawns'])
have = {c['id'] for c in d['creatures']}
d['creatures'].extend(c for c in plan['creaturesAdd'] if c['id'] not in have)
d['meta']['modified'] = '2026-12-21T12:00:00.000Z'

with open(MAP, 'w') as f:
    f.write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))
print('applied:', len(plan['burrows']), 'burrows,', len(plan['objects']) + 2, 'objects,', len(plan['spawns']), 'spawns,', len(plan['spawnFix']), 'spawn fixes')

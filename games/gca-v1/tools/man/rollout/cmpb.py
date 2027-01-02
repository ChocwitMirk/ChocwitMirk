import json,numpy as np,struct
o=json.load(open('/tmp/w/new/old.json'));P=np.array(o['P']).reshape(-1,3)
b=open('/home/user/chocwitmirk/games/gca-v1/assets/characters/man/man.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);X=g['asset']['extras'];print(X.keys());print([ (m['name'],g['accessors'][m['primitives'][0]['attributes']['POSITION']]['count'],list(m['primitives'][0]['attributes'])) for m in g['meshes']])
inv={k:np.array(v).reshape(4,4).T for k,v in zip(X['bones'],X['inv'])};oi={k:np.array(v).reshape(4,4).T for k,v in zip(o['names'],o['inv'])}
for k in o['names']:
    if k in inv: print(k,np.abs(inv[k]-oi[k]).max().round(5),np.linalg.inv(oi[k])[:3,3].round(3))
    else: print(k,'missing',np.linalg.inv(oi[k])[:3,3].round(3))
a=np.load('/tmp/w/new/asm.npz');V=a['loV']
used=np.unique(o['I']);P=P[used]
for lo,hi in [(-1,.05),(.05,.15),(.15,.3),(.3,.45),(.45,.55),(.55,.7),(.7,.85),(.85,1.0),(1.0,1.1),(1.1,1.3),(1.3,1.6),(1.6,2)]:
    f=lambda M:[M[(M[:,1]>=lo)&(M[:,1]<hi)&(abs(M[:,0])<(.25 if hi<=.85 else .6))]][0]
    A,B=f(P),f(V)
    print(lo,hi,len(A),len(B),A.min(0).round(3) if len(A) else '',A.max(0).round(3) if len(A) else '',B.min(0).round(3) if len(B) else '',B.max(0).round(3) if len(B) else '')
print(P.min(0),P.max(0),V.min(0),V.max(0))

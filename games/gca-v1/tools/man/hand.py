import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components,dijkstra
d=np.load('src.npz');V=d['V1'];F=d['L1'].reshape(-1,4)
E=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);l=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1)
n=len(V);G=coo_matrix((l,(E[:,0],E[:,1])),(n,n)).tocsr();G=G.maximum(G.T)
ok=(V[:,0]>.3)&(V[:,2]<.92)
w=np.array([.347,-.055,.893]);s=np.where(ok)[0];s0=s[np.argmin(np.linalg.norm(V[s]-w,axis=1))]
# geodesic from wrist ring
ring=s[abs(V[s]@np.array([.3,-.1,-.9])-w@np.array([.3,-.1,-.9]))<.004]
D=dijkstra(G,indices=ring,min_only=True);D[~ok]=-1
idx=np.where(ok&(D>.0))[0]
tips=[]
for i in sorted(idx,key=lambda i:-D[i]):
    if all(np.linalg.norm(V[i]-V[t])>.02 for t in tips):
        nb=G[i].indices
        if (D[nb]<=D[i]).all(): tips.append(i)
for t in tips[:9]: print(t,V[t].round(4),D[t].round(4))
# centreline per finger: from each tip go back in geodesic-from-tip shells
for t in tips[:5]:
    Dt=dijkstra(G,indices=t);print('tip',V[t].round(3))
    out=[]
    for r in np.arange(.006,.12,.008):
        q=V[(abs(Dt-r)<.0035)];c=q.mean(0);out.append((round(r,3),c.round(4).tolist(),round(np.linalg.norm(q-c,axis=1).mean(),4)))
    for o in out:print(o)

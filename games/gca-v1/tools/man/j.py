import numpy as np
d=np.load('src.npz');V=d['V1'];L=V[V[:,0]>0]
def sl(y0,x0,x1,w=.006):
    q=L[(abs(L[:,2]-y0)<w)&(L[:,0]>x0)&(L[:,0]<x1)];return q.min(0).round(3),q.max(0).round(3)
for z in (1.0,.88,.8,.7,.6,.5,.476,.45,.4,.35,.3,.2,.12,.08): print(z,*sl(z,.0,.27))
print('arm')
# slice along arm direction
a=np.array([.2,0,1.31]);b=np.array([.366,0,.866]);u=(b-a)/np.linalg.norm(b-a)
for t in np.arange(0,.72,.03):
    q=L[(abs((L-a)@u-t)<.006)&(L[:,0]>.14)]
    if len(q):
        c=q.mean(0);r=q-c;w=r-np.outer(r@u,u);print(round(t,2),c.round(3),'ext',np.ptp(w@np.cross(u,[0,1,0])).round(3),np.ptp(w[:,1]).round(3),len(q))

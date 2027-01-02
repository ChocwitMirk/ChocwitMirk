import numpy as np
from warp import NAMES,AN
b=np.load('bb.npz');V=b['V2'];W=b['W2'];F=np.array([.5721,0,.8202]);O=np.array([.8202,0,-.5721]);Og=np.array([AN[0],0,AN[2]])
m=(V[:,0]>.05)&(V[:,1]<.22);q=V[m]-Og;L=np.c_[q@O,q[:,1],q@F]
for f in np.arange(-.07,.22,.02):
    k=L[(abs(L[:,2]-f)<.004)&(L[:,1]<.2)]
    if len(k):
        w=k[k[:,1]<.03];print('f%.2f'%f,'s',(w[:,0].min().round(3),w[:,0].max().round(3)) if len(w) else None,'top',k[:,1].max().round(3),'s all',k[:,0].min().round(3),k[:,0].max().round(3))
for y in np.arange(.08,.22,.02):
    k=L[abs(L[:,1]-y)<.003];print('y%.2f'%y,'s',k[:,0].min().round(3),k[:,0].max().round(3),'f',k[:,2].min().round(3),k[:,2].max().round(3))

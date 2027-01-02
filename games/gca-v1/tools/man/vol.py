# distance to the body in the bind pose, on a 4 mm grid (cloth is laid on this)
import numpy as np
from scipy.spatial import cKDTree
b=np.load('bb.npz');V,N=b['V2'],b['N2'];m=V[:,1]<1.06;t=cKDTree(V[m]);H=.004;lo=np.array([-.50,-.02,-.20]);n=np.array([251,275,120])
X,Y,Z=[lo[i]+H*np.arange(n[i]) for i in range(3)];P=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1).reshape(-1,3)
h=P[:,0]>=-1e-6;dd,ii=t.query(P[h],k=3,workers=-1,distance_upper_bound=.06);ok=np.isfinite(dd[:,0]);ii=np.where(np.isfinite(dd),ii,0);Vm,Nm=V[m],N[m];w=np.where(np.isfinite(dd),1/(dd+1e-4)**2,0);w/=np.maximum(w.sum(1),1e-9)[:,None]
s=((P[h][:,None]-Vm[ii])*Nm[ii]).sum(2);s=(s*w).sum(1);d=np.where(ok,np.sign(s)*np.minimum(np.abs(s)+0*s,dd[:,0]),.06)
# far inside: fill
D=np.zeros(len(P));D[h]=d;D=D.reshape(n);k=n[0]//2;D[:k]=D[k+1:][::-1]
from scipy.ndimage import label
far=(D>=.0599);L,c=label(far);o=L[0,-1,0];D[far&(L!=o)]=-.06
np.savez('/tmp/w/new/vol.npz',D=D.astype(np.float32),lo=lo,H=H);print(c,D.min(),D.max())

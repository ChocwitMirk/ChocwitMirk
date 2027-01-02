# from the fitted points to a lattice in the old body's space: at each crossing, how far a thing made for the old body moves (after the bones)
import numpy as np,sys
from scipy.spatial import cKDTree
from fit import *
k=np.load('/tmp/w/new/fit.npz');P0,gw=k['P0'],k['gw'];M=np.einsum('nk,nkij->nij',k['W'],B[k['J']]);d=np.einsum('nij,nj->ni',np.linalg.inv(M[:,:3,:3]),k['Q']+k['d']-M[:,:3,3])-P0;T=k['T'];m=len(P0)
# leave out the leaf, the head, points folded over
import scipy.sparse as spp
e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);A=spp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(m,m)).tocsr();A=((A+A.T)>0).astype(float);deg=np.array(A.sum(1)).ravel()
med=d.copy()
for _ in range(6):med=.5*med+.5*(A@med)/deg[:,None].clip(1)
bad=np.linalg.norm(d-med,axis=1)>.006;x,y,z=P0.T
leaf=(abs(x)<.075)&(y<.66)&(y>.44)&(z>.105);ok=~bad&~leaf&(gw[:,2]<.5);print('used',ok.sum(),'of',m,'folded',bad.sum(),'leaf',leaf.sum())
S=.016;lo=np.array([-.72,-.03,-.26]);hi=np.array([.72,1.12,.30]);n=np.ceil((hi-lo)/S).astype(int)+1;G=np.stack(np.meshgrid(*[lo[i]+S*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3);print('lattice',n,len(G))
Pk,dk=P0[ok],med[ok]
# legs apart: a point on the left takes only the left leg
def near(G,sel,K=28,s0=.012):
    t=cKDTree(Pk[sel]);r,i=t.query(G,k=K);s=np.maximum(s0,r[:,:1]*.35);w=np.exp(-((r-r[:,:1])/s)**2/1.);w=w*np.exp(-(r/ (s*2.2+r[:,:1]))**2);w/=w.sum(1,keepdims=True);return np.einsum('nk,nkj->nj',w,dk[sel][i]),r[:,0]
x=Pk[:,0];leg=Pk[:,1]<.5;D=np.zeros_like(G);R=np.zeros(len(G))
low=G[:,1]<.5
for side in(1,-1):
    q=low&((G[:,0]>=0) if side>0 else (G[:,0]<0));D[q],R[q]=near(G[q],(x*side>-.01)&(Pk[:,1]<.62))
q=~low;D[q],R[q]=near(G[q],np.ones(len(Pk),bool))
g=D.reshape(*n,3)
from scipy.ndimage import gaussian_filter
g=np.stack([gaussian_filter(g[...,c],.6) for c in range(3)],-1)
def look(p,g=g):
    u=(p-lo)/S;i=np.clip(np.floor(u).astype(int),0,n-2);f=u-i;o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+((f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2]))[:,None]*g[i[:,0]+a,i[:,1]+b,i[:,2]+c]
    return o
a=np.load('/tmp/w/new/asm.npz');tr=cKDTree(a['hiV'])
for name,off in(('skin',0),('cloth 16 mm out',.016),('30 mm out',.030)):
    p=P0+k['N0']*off;q,nq=pose(p+look(p),k['J'],k['W'],k['N0']);r,i=tr.query(q);h=((q-a['hiV'][i])*a['hiN'][i]).sum(1)[ok]*1000;print(name,'height over the skin mm: p1 %.1f p5 %.1f p50 %.1f p95 %.1f p99 %.1f'%tuple(np.percentile(h,[1,5,50,95,99])))
q=np.round(g/5e-6).clip(-32767,32767).astype('<i2');dl=np.diff(q,axis=2,prepend=0).astype('<i2');import gzip,json as js
raw=dl.transpose(3,0,1,2).tobytes();b0=np.frombuffer(raw,np.uint8).reshape(-1,2).T.tobytes();h=js.dumps(dict(lo=lo.tolist(),s=S,n=n.tolist(),q=5e-6)).encode();h+=b' '*((-len(h)-4)%4);z=gzip.compress(len(h).to_bytes(4,'little')+h+b0,9);open('/tmp/w/new/fit.bin','wb').write(z);print('fit.bin',len(z))
np.savez('/tmp/w/new/lat.npz',g=g,lo=lo,S=S,n=n);print('int16 bytes',g.size*2,'max',abs(g).max())

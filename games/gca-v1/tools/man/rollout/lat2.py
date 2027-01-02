# body types as lattices in the new man's own bind space (thin, heavy, woman)
import numpy as np,gzip,json
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
a=np.load('/tmp/w/new/asm.npz');V=a['loV'];k=np.load('/tmp/w/new/shp.npz');Dk=np.concatenate([k['S'],k['H'],k['F']],1)
S=.024;lo=V.min(0)-.06;hi=V.max(0)+.06;hi[1]=1.14;n=np.ceil((hi-lo)/S).astype(int)+1;G=np.stack(np.meshgrid(*[lo[i]+S*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).reshape(-1,3);print('lattice',n,len(G))
def near(G,sel,K=16,s0=.010):
    r,i=cKDTree(V[sel]).query(G,k=K);s=np.maximum(s0,r[:,:1]*.35);w=np.exp(-((r-r[:,:1])/s)**2);w/=w.sum(1,keepdims=True);return np.einsum('nk,nkj->nj',w,Dk[sel][i])
D=np.zeros((len(G),9));low=G[:,1]<.50
for s in(1,-1):q=low&((G[:,0]*s>0)|((s>0)&(G[:,0]==0)));D[q]=near(G[q],(V[:,0]*s>-.005)&(V[:,1]<.62))
D[~low]=near(G[~low],np.ones(len(V),bool));g=D.reshape(*n,9);g=np.stack([gaussian_filter(g[...,c],.45) for c in range(9)],0)
u=(V-lo)/S;i=np.clip(np.floor(u).astype(int),0,n-2);f=u-i;o=0
for A in(0,1):
    for B in(0,1):
        for C in(0,1):o=o+((f[:,0] if A else 1-f[:,0])*(f[:,1] if B else 1-f[:,1])*(f[:,2] if C else 1-f[:,2]))[None]*g[:,i[:,0]+A,i[:,1]+B,i[:,2]+C]
e=np.linalg.norm((o.T-Dk).reshape(-1,3,3),axis=2)*1000;print('off mm p50 p95 max',np.percentile(e,[50,95,100],axis=0).round(2).tolist())
Q=4e-5;q=np.round(g/Q).clip(-32767,32767).astype('<i2');dl=np.diff(q,axis=3,prepend=0).astype('<i2')
# the body's own points, exactly, in the order of man.glb
import struct
b=open('/home/user/chocwitmirk/games/gca-v1/assets/characters/man/man.glb','rb').read();N=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+N]);B=b[28+N:];m=[m for m in J['meshes'] if m['name']=='body'][0]['primitives'][0];ac=J['accessors'][m['attributes']['POSITION']];bv=J['bufferViews'][ac['bufferView']];print('glb',ac['componentType'],ac['count'])
P=np.frombuffer(B,{5126:'<f4'}[ac['componentType']],ac['count']*3,bv.get('byteOffset',0)+ac.get('byteOffset',0)).reshape(-1,3);r,ix=cKDTree(V).query(P);print('match max mm',r.max()*1000)
bd=np.round(Dk[ix]/Q).astype('<i2').T;bdl=np.diff(bd,axis=1,prepend=0).astype('<i2')
raw=np.concatenate([dl.ravel(),bdl.ravel()]).tobytes();raw=np.frombuffer(raw,np.uint8).reshape(-1,2).T.tobytes()
h=json.dumps(dict(lo=lo.tolist(),s=S,n=n.tolist(),q=Q,k=3,body=len(P))).encode();h+=b' '*((-len(h)-4)%4);z=gzip.compress(len(h).to_bytes(4,'little')+h+raw,9);open('/tmp/w/new/shape.bin','wb').write(z);print('shape.bin',len(z))

# the baked fold between neck and jaw is painted out of the man's three textures (run once on the webp files of the repository)
import numpy as np, json, struct, sys, os
from PIL import Image
from scipy import ndimage as nd
D='/home/user/chocwitmirk/games/gca-v1/assets/characters/man/'; O='/tmp/w/new/man_tex0/'
os.makedirs(O,exist_ok=True)
for f in 'c n orm'.split():
    if not os.path.exists(O+f'man_{f}.webp'): open(O+f'man_{f}.webp','wb').write(open(D+f'man_{f}.webp','rb').read())
b=open(D+'man.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5121:'u1',5123:'u2',5125:'u4',5126:'f4',5120:'i1',5122:'i2'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; st=v.get('byteStride') or np.dtype(t).itemsize*k
    o=v.get('byteOffset',0)+a.get('byteOffset',0); raw=np.frombuffer(B,np.uint8)
    idx=o+np.arange(a['count'])[:,None]*st+np.arange(np.dtype(t).itemsize*k)[None]; r=raw[idx].copy().view('<'+t).reshape(a['count'],k).astype(float)
    if a.get('normalized'): r/= {'u1':255,'u2':65535,'i1':127,'i2':32767}[t]
    return r
m=[m for m in J['meshes'] if 'body' in m['name'].lower()][0]; p=m['primitives'][0]; print(m['name'],p['attributes'],J.get('extensionsUsed'))
P=acc(p['attributes']['POSITION']); U=acc(p['attributes']['TEXCOORD_0']); I=acc(p['indices']).astype(int).reshape(-1,3); print(P.min(0),P.max(0),U.min(0),U.max(0))
N=Image.open(O+'man_c.webp').size[0]; W=np.zeros((N,N)); IN=np.zeros((N,N),bool)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
r=np.hypot(P[:,0],P[:,2]); y=P[:,1]; M=sm(1.0,1.025,y)*(1-sm(1.058,1.078,y))*(1-sm(.125,.14,r))
uv=U*[N,N]-.5
for t in I:
    a=uv[t]; lo=np.maximum(0,np.floor(a.min(0)).astype(int)); hi=np.minimum(N-1,np.ceil(a.max(0)).astype(int))
    xs,ys=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
    if abs(d)<1e-9: continue
    w0=((a[1,1]-a[2,1])*(xs-a[2,0])+(a[2,0]-a[1,0])*(ys-a[2,1]))/d; w1=((a[2,1]-a[0,1])*(xs-a[2,0])+(a[0,0]-a[2,0])*(ys-a[2,1]))/d; w2=1-w0-w1; k=(w0>-.05)&(w1>-.05)&(w2>-.05)
    IN[ys[k],xs[k]]=1
    if M[t].max()>0: W[ys[k],xs[k]]=np.maximum(W[ys[k],xs[k]],np.clip(w0*M[t[0]]+w1*M[t[1]]+w2*M[t[2]],0,1)[k])
# a little beyond the edges of the islands too
far=nd.distance_transform_edt(~IN,return_indices=True); W=np.where(IN,W,np.where(far[0]<12,W[far[1][0],far[1][1]],0)); S=(1-(1-W)**2)[...,None]
print('texels',(W>.5).sum())
def soft(a,keep,s):   # the surroundings drawn into the fold
    k=keep[...,None]; return nd.gaussian_filter(a*k,(s,s,0))/np.maximum(nd.gaussian_filter(k,(s,s,0)),1e-5)
for f in 'c n orm'.split():
    im=Image.open(O+f'man_{f}.webp').convert('RGB'); a=np.asarray(im).astype(float)
    k=a.shape[0]; w=W if k==N else np.asarray(Image.fromarray(W.astype(np.float32)).resize((k,k),Image.BILINEAR)); IN1=IN if k==N else IN[::N//k,::N//k]; S=(1-(1-w)**2)[...,None]
    if f=='n': q=np.broadcast_to([128.,128.,255.],a.shape)
    else: q=soft(a,((1-w)**3+1e-4)*IN1,26*k/N)
    if f=='orm': q=q.copy(); q[...,0]=np.maximum(q[...,0],225)
    Image.fromarray(np.clip(a+(q-a)*S,0,255).astype(np.uint8)).save(D+f'man_{f}.webp',quality=90 if f=='n' else 86,method=6)
Image.fromarray((W*255).astype(np.uint8)).resize((700,700)).save('/tmp/w/shots/thr.png')

# Shrinks a big model (.glb) for the game: cuts the triangles, then paints the original colours onto the small one.
# Writes <name>.js where you run it. Put that in games/its-just-a-dream/assets/ and add the name to NAMES in js/models.js.
# Usage:   python3 shrink.py model.glb name triangles texture-size [jpeg quality]
# Example: python3 shrink.py tub.glb tubnice 28000 2048 82
# Needs numpy, scipy, Pillow and g++. One mesh with one material, colour picture first and metal/roughness second (Meshy exports are like this).
import sys,subprocess,json,base64,time,os
import json,struct,sys,io,numpy as np
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
def rd(fn):
    f=open(fn,'rb').read(); n=struct.unpack('<I',f[12:16])[0]; j=json.loads(f[20:20+n]); b=f[28+n:]
    def A(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.frombuffer(b,t,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    ims=[]
    for k in j.get('images',[]):
        v=j['bufferViews'][k['bufferView']];o=v.get('byteOffset',0);ims.append(Image.open(io.BytesIO(b[o:o+v['byteLength']])))
    return j,A,ims
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
HERE=os.path.dirname(os.path.abspath(__file__));EXE='/tmp/dream-shrink'
subprocess.run(['g++','-O2','-o',EXE,os.path.join(HERE,'shrink.cpp')],check=True,stderr=subprocess.DEVNULL)
key,name,NT,S=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); t0=time.time()
j,A,ims=rd(key); p=j['meshes'][0]['primitives'][0];at=p['attributes'];P=A(at['POSITION']).astype(float);UV=A(at['TEXCOORD_0']);N=A(at['NORMAL']).astype(float);I=A(p['indices']).reshape(-1,3).astype(np.int64)
_,first,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();W=P[first];T=inv[I];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
# dense coloured points off the original
im=np.asarray(ims[0].convert('RGB'));mr=np.asarray(ims[1].convert('RGB'));H=im.shape[0];h2=mr.shape[0];r=np.random.default_rng(2);ar=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);M=5000000;t=r.choice(len(I),M,p=ar/ar.sum());a=r.random((M,2));a=np.where(a.sum(1,keepdims=True)>1,1-a,a);w=np.c_[1-a.sum(1),a]
sp=(P[I[t]]*w[:,:,None]).sum(1);sn=(N[I[t]]*w[:,:,None]).sum(1);sn/=np.linalg.norm(sn,axis=1,keepdims=True)+1e-9;su=(UV[I[t]]*w[:,:,None]).sum(1);sc=im[np.clip((su[:,1]*H).astype(int),0,H-1),np.clip((su[:,0]*H).astype(int),0,H-1)].astype(np.float32);sm=mr[np.clip((su[:,1]*h2).astype(int),0,h2-1),np.clip((su[:,0]*h2).astype(int),0,h2-1),2].astype(np.float32)/255
tree=cKDTree(sp);print('pts',time.time()-t0,flush=True)
with open(f'/tmp/{name}.in','wb') as f: f.write(np.array([len(W),len(T)],'<i4').tobytes()+np.c_[W,np.zeros(len(W))].astype('<f4').tobytes()+T.astype('<i4').tobytes())
subprocess.run([EXE,f'/tmp/{name}.in',f'/tmp/{name}.out',str(NT)],check=True)
b=open(f'/tmp/{name}.out','rb').read();n,m=np.frombuffer(b,'<i4',2);X=np.frombuffer(b,'<f4',n*4,8).reshape(-1,4)[:,:3].astype(float);F=np.frombuffer(b,'<i4',m*3,8+n*16).reshape(-1,3).astype(np.int64);print('low',time.time()-t0,flush=True)
fn=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);fa=np.linalg.norm(fn,axis=1);fn/=fa[:,None]+1e-12
# normals for the low one come off the original
_,k=tree.query(X,k=8);vn=sn[k].mean(1);vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9
# charts: six directions, smoothed over neighbours
e=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1);ti=np.tile(np.arange(m),3);o=np.lexsort((e[:,1],e[:,0]));e=e[o];ti=ti[o];s=(e[1:]==e[:-1]).all(1);a1,b1=ti[:-1][s],ti[1:][s]
D=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1.]]);sc6=fn@D.T;v=np.maximum(sc6,0)**2
for _ in range(8):
    acc=v.copy();np.add.at(acc,a1,v[b1]);np.add.at(acc,b1,v[a1]);acc*=(sc6>.25);v=acc/(acc.sum(1,keepdims=True)+1e-9)
v=v+1e-6*sc6;lab=v.argmax(1);
for it in range(14):
    same=lab[a1]==lab[b1];_,cp=connected_components(coo_matrix((np.ones(same.sum()),(a1[same],b1[same])),(m,m)),directed=False);cs=np.bincount(cp);sm_=cs[cp]<(24 if it<10 else 8)
    cnt=np.zeros((m,6));np.add.at(cnt,(a1,lab[b1]),np.where(sm_[b1],.3,1.));np.add.at(cnt,(b1,lab[a1]),np.where(sm_[a1],.3,1.));cnt=np.where(sc6>.12,cnt,0);nl=cnt.argmax(1);go=sm_&(cnt.max(1)>0);lab=np.where(go,nl,lab)
same=lab[a1]==lab[b1];nc,comp=connected_components(coo_matrix((np.ones(same.sum()),(a1[same],b1[same])),(m,m)),directed=False);print('charts',nc)
ax=np.array([[2,1],[2,1],[0,2],[0,2],[0,1],[0,1]]);q=np.stack([np.take_along_axis(X[F[:,c]],ax[lab],1) for c in range(3)],1) # m,3,2
lo=np.full((nc,2),1e9);hi=np.full((nc,2),-1e9)
for c in range(3): np.minimum.at(lo,comp,q[:,c]);np.maximum.at(hi,comp,q[:,c])
sz=hi-lo;pad=3
def pack(sc_):
    wh=np.ceil(sz*sc_).astype(int)+2*pad;order=np.argsort(-wh[:,1]);pos=np.zeros((nc,2),int);x=y=row=0
    for i in order:
        w_,h_=wh[i]
        if w_>S: return None
        if x+w_>S: x=0;y+=row;row=0
        if y+h_>S: return None
        pos[i]=(x,y);x+=w_;row=max(row,h_)
    return pos
a_,b_=10.,S*2.
for _ in range(24):
    mid=(a_+b_)/2;pp=pack(mid)
    if pp is None:b_=mid
    else:a_=mid;best=pp
K=a_;print('scale',K);uvt=(q-lo[comp][:,None])*K+pad+best[comp][:,None]
# rasterise
pos=np.zeros((S,S,3),np.float32);nr=np.zeros((S,S,3),np.float32);mask=np.zeros((S,S),bool)
for i in range(m):
    tri=uvt[i];mn=np.floor(tri.min(0)-1).astype(int).clip(0,S-1);mx=np.ceil(tri.max(0)+1).astype(int).clip(0,S-1);xs,ys=np.meshgrid(np.arange(mn[0],mx[0]+1),np.arange(mn[1],mx[1]+1));A0,B0,C0=tri;d=(B0[0]-A0[0])*(C0[1]-A0[1])-(C0[0]-A0[0])*(B0[1]-A0[1])
    if abs(d)<1e-9: continue
    px=xs+.5-A0[0];py=ys+.5-A0[1];u_=(px*(C0[1]-A0[1])-py*(C0[0]-A0[0]))/d;v_=(py*(B0[0]-A0[0])-px*(B0[1]-A0[1]))/d;g=(u_>-.02)&(v_>-.02)&(u_+v_<1.02)
    if not g.any(): continue
    u_,v_=u_[g],v_[g];ww=np.c_[1-u_-v_,u_,v_];pos[ys[g],xs[g]]=ww@X[F[i]];nr[ys[g],xs[g]]=ww@vn[F[i]];mask[ys[g],xs[g]]=1
print('fill',mask.mean(),time.time()-t0,flush=True)
Y=np.argwhere(mask);pq=pos[mask];nq=nr[mask];nq/=np.linalg.norm(nq,axis=1,keepdims=True)+1e-9;dist,k=tree.query(pq,k=6,workers=-1);ok=np.einsum('ijk,ik->ij',sn[k],nq);wt=np.maximum(ok,.02)**2/(dist+.0006);wt/=wt.sum(1,keepdims=True);col=(sc[k]*wt[:,:,None]).sum(1);met=(sm[k]*wt).sum(1);on=(sn[k]*wt[:,:,None]).sum(1);on/=np.linalg.norm(on,axis=1,keepdims=True)+1e-9
L=np.array([.15,.85,.35]);L=L/np.linalg.norm(L);rel=np.clip(1+.55*((on-nq)@L),.6,1.45);col=col*rel[:,None]
if name=='tubnice': col*=(1+.10*met)[:,None]
out=np.zeros((S,S,3),np.float32);out[mask]=col
idx=__import__('scipy.ndimage').ndimage.distance_transform_edt(~mask,return_distances=False,return_indices=True);out=out[idx[0],idx[1]]
img=Image.fromarray(out.clip(0,255).astype('u1'));bio=io.BytesIO();img.save(bio,'JPEG',quality=int(sys.argv[5]) if len(sys.argv)>5 else 86)
# split vertices per chart
ky=np.c_[F.ravel(),np.repeat(comp,3)];uq,ui,iv=np.unique(ky,axis=0,return_index=True,return_inverse=True);iv=iv.ravel();VP=X[uq[:,0]];VN=vn[uq[:,0]];VU=uvt.reshape(-1,2)[ui]/S;Fi=iv.reshape(-1,3);assert len(VP)<65536,len(VP)
l=VP.min(0);z=float((VP.max(0)-l).max());hd={'name':name,'v':len(VP),'i':int(Fi.size),'lo':l.tolist(),'sz':z,'ts':1.0};hb=json.dumps(hd,separators=(',',':')).encode();hb+=b' '*(-len(hb)%4)
P4=lambda b:b+b'\0'*(-len(b)%4)
bn=len(hb).to_bytes(4,'little')+hb+P4(np.round((VP-l)/z*65535).astype('<u2').tobytes())+P4(np.round(VU*65535).astype('<u2').tobytes())+P4(Fi.astype('<u2').tobytes())+np.c_[np.round(VN*127),np.zeros(len(VP))].astype('i1').tobytes()
open(f'{name}.js','w').write('export const bin="'+base64.b64encode(bn).decode()+'";\nexport const map="'+base64.b64encode(bio.getvalue()).decode()+'";\n');print(name,len(VP),m,len(bn),len(bio.getvalue()),l,time.time()-t0)

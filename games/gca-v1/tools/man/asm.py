# joins head and body, twice: the fine sculpt (for baking) and the mesh the game uses
import bpy,numpy as np,sys,time
from warp import *;from mesh import *
t0=time.time();h=np.load('head.npz');b=np.load('bb.npz');C0,RS=h['C0'],float(h['RS']);nb=len(NAMES);iH=NAMES.index('spine005');iN=NAMES.index('spine004')
def tri(F):return np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def body(level):
    V=b['V%d'%level];F=d['L%d'%level];S_,T_=d['S%d'%level],d['T%d'%level]
    q=S_[T_==4];t=S_[T_==3];idx=np.concatenate([np.stack([q,q+1,q+2],1),np.stack([q,q+2,q+3],1)]+([np.stack([t,t+1,t+2],1)] if len(t) else []))
    uv=d['U%d'%level];vi=F[idx]
    # one vertex per (vertex, uv): seams of the unwrap
    key=np.round(np.c_[F,uv*20000]).astype(np.int64);u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();first=np.zeros(len(u),int);first[inv]=np.arange(len(inv))
    vv=F[first];W2=b['W2'][vv]
    return V[vv],inv[idx],dict(uv=uv[first],W=W2,P=vv.astype(float)[:,None])
def weld(V,T):   # indices of equal places made one (for loops and normals)
    k=np.round(V*1e6).astype(np.int64);u,i=np.unique(k,axis=0,return_inverse=True);return i.ravel()
def joined(Vb,Tb,ab,Vh,Th,ah):
    r=np.linalg.norm(Vb-C0,axis=1);Vb,Tb,ab=clip(Vb,Tb,r-RS-.0022,ab);c=comps(Tb,len(Vb));
    wi=weld(Vb,Tb);cw=comps(wi[Tb],len(Vb));lab=cw[wi];ok=np.zeros(len(Vb),bool)
    for l in np.unique(lab):
        if Vb[lab==l,1].min()<.6:ok|=lab==l
    Vb,Tb,ab=compact(Vb,Tb[ok[Tb].all(1)],ab)
    wi=weld(Vb,Tb);rep=np.zeros(wi.max()+1,int);rep[wi]=np.arange(len(wi));LB=[rep[l] for l in loops(wi[Tb])];LB=[l for l in LB if Vb[l,1].mean()>.9];LH=[np.array(l) for l in loops(Th) if Vh[l][:,1].mean()<1.06]
    print('loops',[len(l) for l in LB[:3]],[len(l) for l in LH[:3]]);LB,LH=LB[0],LH[0]
    nB=len(Vb);V=np.r_[Vb,Vh];Z,_=zipper(V,LB,LH+nB,C0);T=np.r_[Tb,Th+nB]
    n0=vnormals(V,T);f=np.cross(V[Z[:,1]]-V[Z[:,0]],V[Z[:,2]]-V[Z[:,0]])
    if ((f*n0[Z[:,0]]).sum(1)).mean()<0:Z=Z[:,::-1]
    return V,np.r_[T,Z],{k:np.r_[ab[k],ah[k]] for k in ab},nB,len(Z)
# head: cut, decimated for the game
v,f=h['v'],h['f'][:,::-1];n=np.zeros(len(v));far=np.linalg.norm(v-C0,axis=1);cc_=np.maximum(RS-far,(v[:,1]-1.05)*2);at=dict(jaw=h['jaw'][:,None],lip=h['lip'][:,None],offe=h['offe'][:,None])
f=f[h['keep'][f].all(1)|(v[f][:,:,1].max(1)<1.056)];Vh,Th,ah=clip(v,f,cc_,at);c=comps(Th,len(Vh));big=np.bincount(c).argmax();Vh,Th,ah=compact(Vh,Th[(c[Th]==big).all(1)],ah)
print('head',len(Vh),len(Th))
def obj(name,V,T):
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],T.tolist());me.update();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
bpy.ops.wm.read_factory_settings(use_empty=True)
def decim(V,T,target,wt=None):
    o=obj('d',V,T);m=o.modifiers.new('d','DECIMATE');m.ratio=target/len(T);m.use_symmetry=True;m.symmetry_axis='X'
    if wt is not None:
        g=o.vertex_groups.new(name='w');
        for q in np.unique(np.round(wt,2)):g.add(np.where(np.round(wt,2)==q)[0].tolist(),float(q),'REPLACE')
        m.vertex_group='w';m.vertex_group_factor=1.0
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();VV=np.array([x.co[:] for x in me.vertices]);TT=np.array([p.vertices[:] for p in me.polygons]);e.to_mesh_clear();bpy.data.objects.remove(o);return VV,TT
# more points at the eyes, mouth, nose and ears
fd=np.minimum.reduce([np.linalg.norm(Vh-EYE*np.array([x,1,1]),axis=1)-.036 for x in (1,-1)]+[np.linalg.norm((Vh-np.array([0,(1640-335)*S_PX,.13]))*np.array([1,.8,1]),axis=1)-.028]+[np.linalg.norm((Vh-np.array([x*.148,1.172,-.01]))*np.array([1,.8,1]),axis=1)-.033 for x in (1,-1)])
wt=.35+.65*ss(0,.03,fd)   # 1 = free to simplify
LO=int(sys.argv[1]) if len(sys.argv)>1 else 9000
from rem import remesh
Vm,Tm=decim(Vh,Th,110000);ey=(1640-243)*S_PX;no=(1640-335)*S_PX
q_=lambda f:' && '.join('('+f%dict(i=i)+')' for i in (0,1,2))
Vl,Tl=remesh(Vm,Tm,.0092,it=7,check=.0006)
for L_,c_ in ((.0060,'(abs(abs(x%%(i)d)-%.4f)<.060 && abs(y%%(i)d-%.4f)<.062 && z%%(i)d>.05) || (abs(x%%(i)d)<.055 && abs(y%%(i)d-%.4f)<.085 && z%%(i)d>.05) || (abs(x%%(i)d)>.118 && abs(y%%(i)d-1.172)<.062 && abs(z%%(i)d+.01)<.055)'%(EYE[0],ey,no-.02)),(.0036,'(abs(abs(x%%(i)d)-%.4f)<.043 && abs(y%%(i)d-%.4f)<.040 && z%%(i)d>.06) || (abs(x%%(i)d)<.034 && abs(y%%(i)d-%.4f)<.022 && z%%(i)d>.06) || (abs(x%%(i)d)<.030 && abs(y%%(i)d-%.4f)<.020 && z%%(i)d>.08) || (abs(x%%(i)d)>.143 && abs(y%%(i)d-1.172)<.050 && abs(z%%(i)d+.01)<.045)'%(EYE[0],ey,1.109,no)),(.0023,'abs(abs(x%%(i)d)-%.4f)<.032 && abs(y%%(i)d-%.4f)<.027 && z%%(i)d>.07'%(EYE[0],ey))):
    Vl,Tl=remesh(Vl,Tl,L_,sel=q_(c_),it=7,check=.0005)
from scipy.spatial import cKDTree as _k
_t=_k(Vh);_d,_i=_t.query(Vl);_n=vnormals(Vh,Th)[_i];Vl=Vl+_n*((Vh[_i]-Vl)*_n).sum(1)[:,None];print('low head',len(Vl),len(Tl),time.time()-t0)
from scipy.spatial import cKDTree
tr=cKDTree(Vh);ii=tr.query(Vl)[1];al={k:ah[k][ii] for k in ah}
def head_atts(V,a,Vb,Wb):
    y=V[:,1];dd,i=cKDTree(Vb).query(V,k=6);w_=1/(dd+1e-4)**2;w_/=w_.sum(1)[:,None];w0=(Wb[i]*w_[:,:,None]).sum(1);w0[:,iN]+=w0[:,iH];w0[:,iH]=0
    top=np.zeros_like(w0);top[:,iN]=.35;top[:,iH]=.65;t=ss(.985,1.045,y)[:,None];W_=w0*(1-t)+top*t;k=ss(.010,.003,a['jaw'][:,0])[:,None];k=np.where(y[:,None]>1.06,1,k);hd=np.zeros_like(w0);hd[:,iH]=1;W_=W_*(1-k)+hd*k
    return dict(uv=np.zeros((len(V),2)),W=W_/W_.sum(1)[:,None],P=np.full((len(V),1),-1.))
out={}
for tag,lev,(Vx,Tx,ax_) in (('hi',2,(Vh,Th,ah)),('lo',0,(Vl,Tl,al))):
    Vb,Tb,ab=body(lev);r=np.linalg.norm(Vb-C0,axis=1);near=(r>RS)&(r<RS+.05)&(Vb[:,1]<1.05);V,T,a,nB,nz=joined(Vb,Tb,ab,Vx,Tx,head_atts(Vx,ax_,Vb[near],ab['W'][near]))
    wi=weld(V,T);N_=vnormals(V,wi[T]*0+T);acc=np.zeros((wi.max()+1,3));np.add.at(acc,wi,N_);acc=acc[wi];acc/=np.linalg.norm(acc,axis=1)[:,None]+1e-9
    # angle/area weighted over the welded surface
    rep=np.zeros(wi.max()+1,int);rep[wi]=np.arange(len(wi));nw=vnormals(V[rep],wi[T])[wi]
    jl=np.r_[np.full(nB,.1),ax_['jaw'][:,0]];lp=np.r_[np.zeros(nB),ax_['lip'][:,0]];oe=np.r_[np.full(nB,.05),ax_['offe'][:,0]]
    print(tag,len(V),len(T),'zip',nz,time.time()-t0)
    for k,q in dict(V=V,T=T,N=nw,W=a['W'],uv=a['uv'],nB=nB,nz=nz,jaw=jl,lip=lp,offe=oe,wi=wi).items():out[tag+k]=q
np.savez('/tmp/w/new/asm.npz',**out)

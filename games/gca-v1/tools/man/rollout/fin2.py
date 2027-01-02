# a finished garment: clean edges, thickness, a light mesh for the game, and its own pictures (colour, normals, shade + roughness + own-colour)
import bpy,bmesh,numpy as np,sys,time
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from mesh import *;from warp import KN,AN,EL,WR,SH,HI
t0=time.time();G=sys.argv[1];SZ=int(sys.argv[2]) if len(sys.argv)>2 else 1024;q=np.load('g_%s.npz'%G);V,T=q['V'].copy(),q['T']
LIKE=dict(long='tee',hoodie='tee',tank='tee',shorts='jeans').get(G,G);NT=6000;TH=dict(boxer=.0022,jeans=.0030,tee=.0024,hoodie=.0040,long=.0024,tank=.0022,shorts=.0034)[G]
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));g=lambda s,w:np.exp(-(s/w)**2)
def smooth_edges(V,T,n=40):
    L=[l for l in loops(T) if len(l)>12]
    for l in L:
        P=V[l].copy()
        for _ in range(n):P=P+.5*((np.roll(P,1,0)+np.roll(P,-1,0))/2-P)
        V[l]=P
    bd=np.zeros(len(V),bool);bd[np.concatenate(L)]=True;e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(V),)*2).tocsr();A=((A+A.T)>0).astype(float);D=diags(1/np.asarray(A.sum(1)).ravel())@A
    for _ in range({'boxer':12,'jeans':5,'tee':9,'long':7,'hoodie':7,'tank':9,'shorts':8}[G]):Q=V+.5*(D@V-V);V=np.where(bd[:,None],V,Q)
    return V,L,D
# keep the biggest piece without pin holes
from rem import *
V,T=tidy(V,T);print([len(l) for l in loops(T)]);V,_=fair(V,T,dict(boxer=5,tee=5,jeans=4).get(G,5));V,L,D=smooth_edges(V,T,8)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(name,V,T,N=None):
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],T.tolist());me.update();me.shade_smooth()
    if N is not None:me.normals_split_custom_set_from_vertices(N.tolist())
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o
def get(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();V=np.array([x.co[:] for x in me.vertices]);P=[p.vertices[:] for p in me.polygons];T=np.array([(p[0],p[i],p[i+1]) for p in P for i in range(1,len(p)-1)]);return V,T
o=obj('h',V,T);m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=1;HV,HT=get(o);bpy.data.objects.remove(o)
LV,LT=remesh(V,T,dict(boxer=.0128,tee=.0160,jeans=.0182,long=.0172,hoodie=.0180,tank=.0160,shorts=.0172)[G],it=10);print('low',len(LT),[len(l) for l in loops(LT)])
# low edges lie on the fine edges; an inside rim gives the cloth its thickness
n=vnormals(LV,LT);RIM=[l for l in loops(LT) if len(l)>6];rv=[];rt=[];base=len(LV);src=[]
for l in RIM:
    k=len(l);P=LV[l];i0=base+len(rv);e=np.roll(P,-1,0)-np.roll(P,1,0);inw=np.cross(n[l],e);inw/=np.linalg.norm(inw,axis=1)[:,None]+1e-9;c_=cKDTree(LV);d1=c_.query(P+inw*.012)[0];d2=c_.query(P-inw*.012)[0]
    if d1.mean()>d2.mean():inw=-inw
    rv+=list(P-n[l]*TH-inw*.0002);rv+=list(P-n[l]*TH*1.15+inw*.016);src+=list(l)+list(l)
    for a in range(k):b=(a+1)%k;rt+=[(l[a],l[b],i0+b),(l[a],i0+b,i0+a),(i0+a,i0+b,i0+k+b),(i0+a,i0+k+b,i0+k+a)]
rt=np.array(rt);W0=len(LT)
A0=np.r_[LV,np.array(rv)];fn=np.cross(A0[rt[:,1]]-A0[rt[:,0]],A0[rt[:,2]]-A0[rt[:,0]])
LN=np.r_[n,np.zeros((len(rv),3))]
V2=A0;T2=np.r_[LT,rt]
# the rim has its own points, so the edge of the cloth stays crisp
u=np.unique(rt);mp=np.arange(len(V2)+len(u));mp2={a:len(V2)+i for i,a in enumerate(u)};rt2=np.vectorize(mp2.get)(rt);V3=np.r_[V2,V2[u]];T3=np.r_[LT,rt2];V3,T3,_=compact(V3,T3,{});N3=vnormals(V3,T3);isr=np.zeros(len(T3),bool);isr[W0:]=True
# distance along the cloth to each edge, on the fine mesh
hl=[l for l in loops(HT) if len(l)>24];he=np.concatenate([HT[:,[0,1]],HT[:,[1,2]],HT[:,[2,0]]]);w_=np.linalg.norm(HV[he[:,0]]-HV[he[:,1]],axis=1);GR=coo_matrix((w_,(he[:,0],he[:,1])),(len(HV),)*2).tocsr();GR=GR.maximum(GR.T)
def kind(c):
    if G=='tank':return 'hem' if c[1]<.7 else ('sleeve' if abs(c[0])>.08 else 'neck')
    if LIKE=='tee':return 'neck' if c[1]>1.0 or abs(c[0])<.05 and c[1]>.9 else ('sleeve' if abs(c[0])>.15 else 'hem')
    return 'waist' if c[1]>.62 else 'hem'
DK={}
for l in hl:
    k=kind(HV[l].mean(0));d=dijkstra(GR,indices=np.array(l),min_only=True,limit=.12);d=np.where(np.isfinite(d),d,.12);DK[k]=np.minimum(DK.get(k,np.full(len(HV),.12)),d)
K=sorted(DK);print(G,K,'high',len(HT),'low',len(T3),time.time()-t0)
# unwrap
lo=obj('lo',V3,T3,N3);me=lo.data;c=V3[T3].mean(1);ax=np.abs(c[:,0]);sl=(EL-SH)/np.linalg.norm(EL-SH);al=(ax-SH[0])*sl[0]+(c[:,1]-SH[1])*sl[1]
if LIKE=='tee':ch=np.where((al>-.015)&(ax>.19)&(G!='tank'),np.where(c[:,0]>0,2,4),0)+(c[:,2]<-.012)
else:
    zc=np.interp(c[:,1],[.05,.2,.34,.5,.7],[.03,.012,.005,-.005,-.005]);ch=np.where(c[:,0]>0,0,2)+(c[:,2]<zc)
# no lone triangles along the chart lines: each face goes with its neighbours
_e=np.sort(np.concatenate([T3[:,[0,1]],T3[:,[1,2]],T3[:,[2,0]]]),1);_f=np.tile(np.arange(len(T3)),3);_k=_e[:,0]*10**7+_e[:,1];_o=np.argsort(_k,kind='stable');_s=np.flatnonzero(_k[_o][1:]==_k[_o][:-1]);FA,FB=_f[_o[_s]],_f[_o[_s+1]]
from scipy.sparse.csgraph import connected_components as cc_
for _ in range(12):
    v=np.zeros((len(T3),6));np.add.at(v,(FA,ch[FB]),1);np.add.at(v,(FB,ch[FA]),1);v[np.arange(len(T3)),ch]+=.5;ch=v.argmax(1)
for _ in range(4):
    same=ch[FA]==ch[FB];l=cc_(coo_matrix((np.ones(same.sum()),(FA[same],FB[same])),(len(T3),)*2))[1];small=np.bincount(l)[l]<60
    v=np.zeros((len(T3),6));np.add.at(v,(FA,ch[FB]),1.*~small[FB]);np.add.at(v,(FB,ch[FA]),1.*~small[FA]);w_ok=small&(v.sum(1)>0);ch=np.where(w_ok,v.argmax(1),ch)
ch[isr]=9
lo.data.uv_layers.new(name='UVMap');bpy.context.view_layer.objects.active=lo;lo.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(me);bm.faces.ensure_lookup_table()
for f in bm.faces:f.select_set(True)
cut=0
for e in bm.edges:
    k=[ch[f.index] for f in e.link_faces];e.seam=bool(len(k)==2 and k[0]!=k[1])
    if len(k)==2 and k[0]==9 and not e.seam:
        m=(e.verts[0].co+e.verts[1].co)/2;v0,v1=e.verts[0].co,e.verts[1].co;
bmesh.update_edit_mesh(me);bpy.ops.mesh.select_all(action='SELECT');print(bpy.ops.uv.select_all(action='SELECT'));print('unwrap',bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.001));bpy.ops.object.mode_set(mode='OBJECT')
nl=len(me.loops);uv=np.empty(nl*2);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);
ku=np.unique(np.round(uv*1e6).astype(int),axis=0,return_inverse=True)[1].ravel().reshape(-1,3);l=cc_(coo_matrix((np.ones(len(ku)*2),(np.r_[ku[:,0],ku[:,1]],np.r_[ku[:,1],ku[:,2]])),(ku.max()+1,)*2))[1][ku[:,0]]
u_=uv.reshape(-1,3,2);a_=np.bincount(l,np.abs((lambda p,q_:p[:,0]*q_[:,1]-p[:,1]*q_[:,0])(u_[:,1]-u_[:,0],u_[:,2]-u_[:,0]))/2);A_=np.bincount(l,np.linalg.norm(np.cross(V3[T3[:,1]]-V3[T3[:,0]],V3[T3[:,2]]-V3[T3[:,0]]),axis=1)/2);print('islands',[(int(n),float(round(q,5)),float(round(Q,4))) for n,q,Q in zip(np.bincount(l),a_,A_)][:14],len(a_))
k_=np.sqrt(A_/np.maximum(a_,1e-9))[l]*np.where(isr,.5,1);uv=(u_*k_[:,None,None]+np.c_[l*3.,l*0][:,None]).reshape(-1,2);me.uv_layers[0].data.foreach_set('uv',uv.ravel())
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=False,margin=.006,margin_method='FRACTION',shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT');uv=np.empty(nl*2);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
if len(sys.argv)>3:sys.exit()
# bakes from the fine cloth: place, edge distances, normals, shade
hi=obj('hi',HV,HT,vnormals(HV,HT))
def attr(name,c):hi.data.color_attributes.new(name,'FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
dk=np.stack([DK[K[i]] if i<len(K) else np.full(len(HV),.12) for i in range(3)],1);attr('pos',HV+1);attr('dk',dk)
mt=bpy.data.materials.new('hi');mt.use_nodes=True;nt=mt.node_tree;nt.nodes.clear();ou=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');at=nt.nodes.new('ShaderNodeAttribute');nt.links.new(at.outputs['Color'],em.inputs[0]);nt.links.new(em.outputs[0],ou.inputs[0]);hi.data.materials.append(mt)
lm=bpy.data.materials.new('lo');lm.use_nodes=True;tn=lm.node_tree.nodes.new('ShaderNodeTexImage');lm.node_tree.nodes.active=tn;me.materials.append(lm)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.use_denoising=False;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.05;bk=sc.render.bake;bk.use_selected_to_active=True;bk.cage_extrusion=.010;bk.max_ray_distance=.022;bk.margin=12;bk.margin_type='EXTEND'
bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo
def bake(t,spp,a=None,sz=SZ):
    if a:at.attribute_name=a
    im=bpy.data.images.new(t+str(a),sz,sz,float_buffer=True,is_data=True);tn.image=im;sc.cycles.samples=spp;bpy.ops.object.bake(type=t);p=np.empty(sz*sz*4,np.float32);im.pixels.foreach_get(p);return p.reshape(sz,sz,4)[:,:,:3]
if G=='tee':sc.cycles.samples=20
POS=bake('EMIT',1,'pos')-1;DKT=bake('EMIT',1,'dk');NM=bake('NORMAL',2);AO=bake('AO',20,sz=SZ//2)
from scipy.ndimage import median_filter,gaussian_filter
AO=np.repeat(gaussian_filter(median_filter(AO[...,0],9),1.6)[...,None],3,2);md=np.stack([median_filter(NM[...,i],9) for i in range(3)],-1);k=np.abs(NM-md).max(2)>.25;NM[k]=md[k]
np.savez('/tmp/w/new/f_%s.npz'%G,V=V3,T=T3,N=N3,uv=uv,POS=POS,DK=DKT,NM=NM,AO=AO,K=np.array(K),rim=isr);print('done',time.time()-t0)

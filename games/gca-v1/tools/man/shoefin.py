# the sneaker for the game: light mesh, unwrap, pictures with panels, stitches, eyelets and grain
import bpy,bmesh,numpy as np,sys,time
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc_
from scipy.ndimage import zoom
from mesh import *;from rem import *;from paint import noise
t0=time.time();SZ=1024;q=np.load('shoe_hi.npz');v,T,part,keep,n=q['v'],q['T'],q['part'],q['keep'],q['n'];tc=.0125
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));ga=lambda s,w:np.exp(-(s/w)**2)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(name,V,T,N=None):
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],T.tolist());me.update();me.shade_smooth()
    if N is not None:me.normals_split_custom_set_from_vertices(N.tolist())
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o
def get(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();return np.array([x.co[:] for x in me.vertices]),np.array([p.vertices[:] for p in me.polygons])
o=obj('d',v,T);m=o.modifiers.new('d','DECIMATE');m.ratio=.25;a,b=get(o);bpy.data.objects.remove(o)
lv,lt=remesh(a,b,.0112,it=8,check=.0006);lv,lt=remesh(lv,lt,.0078,sel='(y0>.085 && y1>.085 && y2>.085 && z0<.13)',it=6,check=.0004)
tr=cKDTree(v);d,i=tr.query(lv);lv=lv+n[i]*((v[i]-lv)*n[i]).sum(1)[:,None];ok=keep[i];lt=lt[ok[lt].any(1)];c=comps(lt,len(lv));bg=np.bincount(c[lt[:,0]]).argmax();lt=lt[c[lt[:,0]]==bg];lv,lt,_=compact(lv,lt,{});print('low',len(lt),time.time()-t0)
# a crisp edge where the upper meets the sole: points near the line fall onto it
ip=part[tr.query(lv[lt].mean(1))[1]]
cV,cT,cU=q['cV'],q['cT'],q['cU'];nB=len(lv);VA=np.r_[lv,cV];TA=np.r_[lt,cT+nB];isc=np.r_[np.zeros(len(lt),bool),np.ones(len(cT),bool)];NA=np.r_[vnormals(lv,lt),vnormals(cV,cT)]
cen=VA[TA].mean(1);fn=np.cross(VA[TA[:,1]]-VA[TA[:,0]],VA[TA[:,2]]-VA[TA[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12
ch=np.zeros(len(TA),int);k=~isc;ch[:len(lt)]=np.where(ip==2,np.where(fn[:len(lt),1]<-.6,4,np.where(cen[:len(lt),0]>tc,2,3)),np.where(ip==3,5,np.where(cen[:len(lt),0]>tc,0,1)))
e=np.sort(np.concatenate([TA[:,[0,1]],TA[:,[1,2]],TA[:,[2,0]]]),1);f_=np.tile(np.arange(len(TA)),3);ky=e[:,0]*10**7+e[:,1];oo=np.argsort(ky,kind='stable');s_=np.flatnonzero(ky[oo][1:]==ky[oo][:-1]);FA,FB=f_[oo[s_]],f_[oo[s_+1]]
for it in range(10):
    w=np.zeros((len(TA),7));np.add.at(w,(FA,ch[FB]),1);np.add.at(w,(FB,ch[FA]),1);w[np.arange(len(TA)),ch]+=.5;ch=w.argmax(1)
for it in range(4):
    sm=ch[FA]==ch[FB];l=cc_(coo_matrix((np.ones(sm.sum()),(FA[sm],FB[sm])),(len(TA),)*2))[1];small=np.bincount(l)[l]<40;w=np.zeros((len(TA),7));np.add.at(w,(FA,ch[FB]),1.*~small[FB]);np.add.at(w,(FB,ch[FA]),1.*~small[FA]);ch=np.where(small&(w.sum(1)>0)&~isc,w.argmax(1),ch)
ch[isc]=6
lo=obj('lo',VA,TA,NA);me=lo.data;me.uv_layers.new(name='UVMap');bpy.context.view_layer.objects.active=lo;lo.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(me);bm.faces.ensure_lookup_table()
for e_ in bm.edges:
    k=[ch[f.index] for f in e_.link_faces];a,b=e_.verts[0].index-nB,e_.verts[1].index-nB;e_.seam=bool(len(k)==2 and (k[0]!=k[1] or (a>=0 and b>=0 and a%6==4 and b%6==4)))
bmesh.update_edit_mesh(me);bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.001);bpy.ops.object.mode_set(mode='OBJECT')
nl=len(me.loops);uv=np.empty(nl*2);me.uv_layers[0].data.foreach_get('uv',uv);u_=uv.reshape(-1,3,2)
ku=np.unique(np.round(uv.reshape(-1,2)*1e6).astype(int),axis=0,return_inverse=True)[1].ravel().reshape(-1,3);l=cc_(coo_matrix((np.ones(len(ku)*2),(np.r_[ku[:,0],ku[:,1]],np.r_[ku[:,1],ku[:,2]])),(ku.max()+1,)*2))[1][ku[:,0]]
cr=lambda p,w:p[:,0]*w[:,1]-p[:,1]*w[:,0];a_=np.bincount(l,np.abs(cr(u_[:,1]-u_[:,0],u_[:,2]-u_[:,0]))/2);A_=np.bincount(l,np.linalg.norm(np.cross(VA[TA[:,1]]-VA[TA[:,0]],VA[TA[:,2]]-VA[TA[:,0]]),axis=1)/2)
uv=(u_*(np.sqrt(A_/np.maximum(a_,1e-9))[l]*np.where(ch==4,.4,np.where(ch==5,.5,1)))[:,None,None]+np.c_[l*3.,l*0][:,None]).ravel();me.uv_layers[0].data.foreach_set('uv',uv)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=.005,margin_method='FRACTION',shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT');uv=np.empty(nl*2);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);print('uv islands',len(a_),time.time()-t0)
# fine one
HV=np.r_[v,cV];HT=np.r_[T,cT+len(v)];HN=np.r_[n,vnormals(cV,cT)];hi=obj('hi',HV,HT,HN);p_=np.r_[part,np.full(len(cV),4)]
def attr(nm,c):hi.data.color_attributes.new(nm,'FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
attr('pos',HV+1);attr('msk',np.stack([p_==2,p_==3,p_==4],1).astype(float));cu=np.zeros((len(HV),3));cu[len(v):,:2]=cU+np.array([0,1]);cu[:len(v),0]=q['thr'];cu[:len(v),2]=(part==1);attr('ext',cu)
mt=bpy.data.materials.new('hi');mt.use_nodes=True;nt=mt.node_tree;nt.nodes.clear();ou=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');at=nt.nodes.new('ShaderNodeAttribute');nt.links.new(at.outputs['Color'],em.inputs[0]);nt.links.new(em.outputs[0],ou.inputs[0]);hi.data.materials.append(mt)
lm=bpy.data.materials.new('lo');lm.use_nodes=True;tn=lm.node_tree.nodes.new('ShaderNodeTexImage');lm.node_tree.nodes.active=tn;me.materials.append(lm)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.use_denoising=False;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.04;bk=sc.render.bake;bk.use_selected_to_active=True;bk.cage_extrusion=.0012;bk.max_ray_distance=.006;bk.margin=10;bk.margin_type='EXTEND'
bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo
def bake(t,spp,a=None,sz=SZ):
    if a:at.attribute_name=a
    im=bpy.data.images.new(t+str(a),sz,sz,float_buffer=True,is_data=True);tn.image=im;sc.cycles.samples=spp;bpy.ops.object.bake(type=t);p=np.empty(sz*sz*4,np.float32);im.pixels.foreach_get(p);return p.reshape(sz,sz,4)[:,:,:3]
POS=bake('EMIT',1,'pos')-1;MSK=bake('EMIT',4,'msk');EXT=bake('EMIT',1,'ext');NM=bake('NORMAL',3);AO=bake('AO',24,sz=SZ//2)
# into the world: left shoe; the right one mirrors it
F,O,Og=q['F'],q['O'],q['Og'];W=lambda P:P[:,:1]*O+P[:,1:2]*np.array([0,1,0])+P[:,2:]*F
LW=W(VA)+Og;NW=W(NA)
if np.sum(np.cross(LW[TA[:,1]]-LW[TA[:,0]],LW[TA[:,2]]-LW[TA[:,0]])*NW[TA[:,0]])<0:print('flip');
np.savez('f_shoe.npz',V=LW,T=TA,N=NW,uv=uv,POS=POS,MSK=MSK,EXT=EXT,NM=NM,AO=AO,eyes=q['eyes'],lace=np.r_[np.zeros(nB,bool),np.ones(len(cV),bool)]);print('done',time.time()-t0)

import bpy,numpy as np,sys,time
from warp import NAMES,EYE;from paint import *
t0=time.time();a=np.load('asm.npz');SZ=int(sys.argv[1]) if len(sys.argv)>1 else 2048;WHAT=sys.argv[2] if len(sys.argv)>2 else 'ncra'
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
def obj(name,V,T,N):
    me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],T.tolist());me.update();me.shade_smooth();me.normals_split_custom_set_from_vertices(N.tolist());o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);return o
if 'u' in WHAT:
    V,T=a['loV'],a['loT'];lo=obj('lo',V,T,a['loN']);me=lo.data;uv=me.uv_layers.new(name='UVMap');li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li);uv.data.foreach_set('uv',(a['louv'][li]).ravel())
    nB=int(a['lonB']);hf=(T>=nB).any(1);import bmesh
    c=V[T].mean(1);fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;jw=a['lojaw'][T].mean(1);ax=np.abs(c[:,0]);ch=np.full(len(T),-1);hd=hf&(jw<.006)|hf&(c[:,1]>1.065);ch[hf&~hd]=5
    ch[hd]=np.where(c[hd,1]>1.325,3,np.where(c[hd,2]>.055,0,np.where(c[hd,2]<-.085,2,np.where(c[hd,0]>0,1,7))));ch[hd&(c[:,1]<1.075)&(fn[:,1]<-.55)]=4;ear=hd&(a['lojaw'][T].min(1)>.0035)&(ax>.14)&(c[:,1]>1.12)&(c[:,1]<1.235)&(c[:,2]<.035);ch[ear]=np.where(c[ear,0]>0,6,8)
    me.attributes.new('ch','INT','FACE').data.foreach_set('value',ch.astype(np.int32));bpy.context.view_layer.objects.active=lo;lo.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='FACE');bm=bmesh.from_edit_mesh(me);bm.faces.ensure_lookup_table()
    for f in bm.faces:f.select_set(bool(ch[f.index]>=0))
    for e in bm.edges:
        k=[ch[f.index] for f in e.link_faces];mid=(e.verts[0].co+e.verts[1].co)/2;e.seam=bool(len(k)==2 and (k[0]!=k[1] or (k[0]==5 and mid.z<-.03 and e.verts[0].co.x*e.verts[1].co.x<=0 and abs(e.verts[0].co.y-e.verts[1].co.y)>.001)))
    bmesh.update_edit_mesh(me);bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.001)
    bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
    u=np.empty(len(me.loops)*2);me.uv_layers[0].data.foreach_get('uv',u);u=u.reshape(-1,2);k=np.ones(len(T));k[ch>=0]=.9;k[ch==0]=2.1;k[np.isin(ch,(6,8))]=1.6;k[np.isin(ch,(1,7))]=1.0;k[np.isin(ch,(2,3))]=.7;u*=np.repeat(k,3)[:,None];me.uv_layers[0].data.foreach_set('uv',u.ravel())
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=.005,margin_method='FRACTION',shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT');me.uv_layers[0].data.foreach_get('uv',u.ravel() if 0 else (r:=np.empty(len(me.loops)*2)));np.save('louv.npy',r.reshape(-1,2));print('uv',time.time()-t0);sys.exit()
V,T=a['loV'],a['loT'];lo=obj('lo',V,T,a['loN']);lo.data.uv_layers.new(name='UVMap').data.foreach_set('uv',np.load('louv.npy').ravel())
HV,HN=a['hiV'],a['hiN'];hi=obj('hi',HV,a['hiT'],HN);tint,rough=skin_paint(HV,HN,a['hilip'],a['hioffe'],a['hijaw'],zones(HV,HN,a['hiW']))
def attr(o,name,c):
    at=o.data.color_attributes.new(name,'FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
attr(hi,'tint',HV+1 if WHAT=='p' else tint);attr(hi,'rough',np.repeat(rough[:,None],3,1))
m=bpy.data.materials.new('hi');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();N_=nt.nodes.new;L=nt.links.new
outn=N_('ShaderNodeOutputMaterial');em=N_('ShaderNodeEmission');at=N_('ShaderNodeAttribute');at.attribute_name='tint' if WHAT[0] in 'cp' else 'rough'
geo=N_('ShaderNodeNewGeometry')
def noi(sc_,d=2):
    n=N_('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc_;n.inputs['Detail'].default_value=d;L(geo.outputs['Position'],n.inputs['Vector']);return n.outputs[0]
def math_(op,x,y):
    n=N_('ShaderNodeMath');n.operation=op
    for i,q in enumerate((x,y)):
        if isinstance(q,(int,float)):n.inputs[i].default_value=q
        else:L(q,n.inputs[i])
    return n.outputs[0]
if 'n' in WHAT or 'a' in WHAT:
    b=N_('ShaderNodeBsdfDiffuse');bu=N_('ShaderNodeBump');bu.inputs['Distance'].default_value=.00030;bu.inputs['Strength'].default_value=.55;vo=N_('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=420;L(geo.outputs['Position'],vo.inputs['Vector'])
    h=math_('ADD',math_('MULTIPLY',noi(260,3),.9),math_('MULTIPLY',vo.outputs['Distance'],.35));L(h,bu.inputs['Height']);L(bu.outputs[0],b.inputs['Normal']);L(b.outputs[0],outn.inputs[0])
else:
    k=1.0 if WHAT=='p' else math_('ADD',1.0,math_('ADD',math_('MULTIPLY',math_('SUBTRACT',noi(150,4),.5),.16),math_('MULTIPLY',math_('SUBTRACT',noi(600,2),.5),.10))) if 'c' in WHAT else math_('ADD',1.0,math_('MULTIPLY',math_('SUBTRACT',noi(500,2),.5),.2))
    mx=N_('ShaderNodeVectorMath');mx.operation='SCALE';L(at.outputs['Color'],mx.inputs[0]);mx.inputs['Scale'].default_value=1.0;None if WHAT=='p' else L(k,mx.inputs['Scale']);L(mx.outputs[0],em.inputs[0]);L(em.outputs[0],outn.inputs[0])
hi.data.materials.append(m)
img=bpy.data.images.new('t',SZ,SZ,float_buffer=WHAT=='p',is_data='c' not in WHAT);lm=bpy.data.materials.new('lo');lm.use_nodes=True;tn=lm.node_tree.nodes.new('ShaderNodeTexImage');tn.image=img;lm.node_tree.nodes.active=tn;lo.data.materials.append(lm)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24 if 'a' in WHAT else (4 if 'n' in WHAT else 2);sc.cycles.use_denoising=False
w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.09
bk=sc.render.bake;bk.use_selected_to_active=True;bk.use_cage=True
ext=np.full(len(V),.0045);hnd=a['loW'][:,[i for i,n in enumerate(NAMES) if n[0]=='f' and n[1].isdigit() or n.startswith('hand')]].sum(1);ext-=.0020*np.clip(hnd*2,0,1);ext[a['lojaw']<.03]=.0045;ms=np.linalg.norm((V-np.array([0,1.109,.135]))*np.array([1,1.3,1]),axis=1)<.034;ext[ms]=.0015;nk=(V[:,1]<1.062)&(V[:,1]>1.035);ext[nk]=.0026;er_=(np.abs(V[:,0])>.140)&(V[:,1]>1.11)&(V[:,1]<1.235)&(V[:,2]<.04);ext[er_]=.0018
nr=np.minimum.reduce([np.linalg.norm(V-EYE*np.array([x,1,1]),axis=1) for x in (1,-1)]);ext[nr<.046]=.0014
bk.margin=10;bk.margin_type='EXTEND';ms_=(1.,) if WHAT[0]=='a' and 0 else (2.6,1.)
px=[]
for k,e_ in enumerate(ms_):
    cg=obj('cage%d'%k,V+a['loN']*(ext*np.where(nr<.044,1+(e_-1)*.6,e_))[:,None],T,a['loN']);bk.cage_object=cg;cg.hide_render=True;bk.use_clear=True
    bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);lo.select_set(True);bpy.context.view_layer.objects.active=lo
    bpy.ops.object.bake(type={'n':'NORMAL','a':'AO','p':'EMIT','c':'EMIT','r':'EMIT'}[WHAT[0]]);p=np.empty(SZ*SZ*4,np.float32);img.pixels.foreach_get(p);px.append(p.reshape(SZ,SZ,4))
# a ray that began under the skin sees the inside of the far wall: those points take the other pass
fa,ne=px
if WHAT[0]=='n':
    g=lambda p:(p[...,2]*2-1);bad=g(ne)<.35;ne[bad]=fa[bad];bad=g(ne)<.2;ne[bad]=(.5,.5,1,1);print('fixed',bad.sum())
elif WHAT[0]=='a':
    k=(np.abs(ne[...,0]-fa[...,0])>.25)&(fa[...,0]>.02);ne[k]=np.minimum(ne[k],fa[k])
else:
    k=ne[...,:3].sum(2)<.05;ne[k]=fa[k]
from scipy.ndimage import median_filter
if WHAT[0] in 'na':   # lone specks take the look of what is round them
    w_=15 if WHAT[0]=='n' else 9;md=np.stack([median_filter(ne[...,i],w_) for i in range(3)],-1);k=np.abs(ne[...,:3]-md).max(2)>(.30 if WHAT[0]=='n' else .22);hz=np.load('louv.npy').reshape(-1,3,2).mean(1);bd=V[T].mean(1);bodyf=(bd[:,1]<.99)&(np.hypot(bd[:,0],bd[:,1]-.736)>.03)&(hnd[T].mean(1)<.02);g_=np.zeros((SZ,SZ),bool);uvp=(hz[bodyf]*SZ).astype(int).clip(0,SZ-1);g_[uvp[:,1],uvp[:,0]]=True
    from scipy.ndimage import binary_dilation;g_=binary_dilation(g_,iterations=14*SZ//2048);k&=g_;from scipy.ndimage import label;lb,_c=label(k,np.ones((3,3)));ar=np.bincount(lb.ravel());k&=(ar[lb]<45);ne[k,:3]=md[k];print('specks',k.sum())
if WHAT=='p':np.save('pos.npy',ne[...,:3]-1);print('p',time.time()-t0);sys.exit()
img.pixels.foreach_set(ne.ravel());img.update()
img.filepath_raw='/tmp/w/new/tex_%s.png'%WHAT[0];img.file_format='PNG';img.save();print(WHAT,time.time()-t0)

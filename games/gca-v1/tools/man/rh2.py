import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);d=np.load('/tmp/w/new/head.npz');g=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)
def add(V,F,n=None):
    me=bpy.data.meshes.new('b');me.from_pydata(g(V).tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);me.materials.append(SK);return me
SK=mat('s',(.62,.36,.22));v,f,k=d['v'],d['f'],d['keep'];add(v,f[k[f].all(1)])
b=np.load('/tmp/w/new/bb.npz');V=b['V2'];F=np.load('/tmp/w/new/src.npz')['L2'].reshape(-1,4);kb=(np.linalg.norm(V-d['C0'],axis=1)>d['RS'])&(V[:,1]<1.055);add(V,F[kb[F].all(1)])
studio(14)
import warp
for x in (1,-1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=warp.ER,location=(x*warp.EYE[0],-warp.EYE[2],warp.EYE[1]),segments=32,ring_count=24);e=bpy.context.object;e.data.shade_smooth();e.data.materials.append(mat('e',(.9,.9,.9),.1))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0155,location=(x*(warp.EYE[0]-.006),-warp.EYE[2]-.0160,warp.EYE[1]));e=bpy.context.object;e.data.materials.append(mat('i',(.02,.1,.3),.1))
S='/tmp/w/shots/w1';v=sys.argv[1] if len(sys.argv)>1 else 'hi'
if 'h' in v:shot(S+'h.jpg',800,800,(-.0,-4,1.15),(0,0,1.196),fov=5.56)
if 'i' in v:shot(S+'i.jpg',800,800,(3.2,-2.4,1.25),(0,0,1.2),fov=5.6)

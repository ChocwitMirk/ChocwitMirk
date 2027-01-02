import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
f=sys.argv[1];tag=sys.argv[2];lv=sys.argv[3] if len(sys.argv)>3 else '1';views=sys.argv[4] if len(sys.argv)>4 else 'fsbh'
bpy.ops.wm.read_factory_settings(use_empty=True);d=np.load('/tmp/w/new/src.npz');V=np.load(f)['V'+lv]
from pose import *
if 'P' in views:V=skin(V,w['W'+lv],IDLE)
F=d['L'+lv].reshape(-1,4)
V=np.stack([V[:,0],-V[:,2],V[:,1]],1)
me=bpy.data.meshes.new('b');me.from_pydata(V.tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);studio(10);me.materials.append(mat('s',(.62,.36,.22)))
import warp
for x in (1,-1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=warp.ER,location=(x*warp.EYE[0],-warp.EYE[2],warp.EYE[1]),segments=32,ring_count=24);e=bpy.context.object;e.data.shade_smooth();e.data.materials.append(mat('e',(.9,.9,.9),.1))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0155,location=(x*(warp.EYE[0]-.006),-warp.EYE[2]-.0168,warp.EYE[1]));e=bpy.context.object;e.data.materials.append(mat('i',(.02,.1,.3),.1))
S='/tmp/w/shots/'+tag
if 'f' in views:shot(S+'f.jpg',560,1016,(0,-7,.80),(0,0,.686),fov=11.9)
if 's' in views:shot(S+'s.jpg',560,1016,(7,0,.80),(0,0,.686),fov=11.9)
if 'q' in views:shot(S+'q.jpg',560,1016,(4.5,-5.4,.80),(0,0,.686),fov=11.9)
if 'b' in views:shot(S+'b.jpg',560,1016,(0,7,.80),(0,0,.686),fov=11.9)
if 'h' in views:shot(S+'h.jpg',800,800,(-.0,-4,1.15),(0,0,1.196),fov=5.56);shot(S+'i.jpg',800,800,(3.2,-2.4,1.25),(0,0,1.2),fov=5.6)

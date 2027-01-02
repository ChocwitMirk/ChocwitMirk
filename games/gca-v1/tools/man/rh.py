import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);d=np.load('/tmp/w/new/src.npz');V=d['V2'];F=d['L2'].reshape(-1,4)
me=bpy.data.meshes.new('b');me.from_pydata(V.tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);studio(16);me.materials.append(mat('s',(.62,.36,.22)))
c=(.39,-.09,.8)
shot('/tmp/w/shots/h1.jpg',700,700,(2,-.09,.8),c,.24);shot('/tmp/w/shots/h2.jpg',700,700,(.39,-2,.8),c,.24)
shot('/tmp/w/shots/h3.jpg',700,700,(0,-3,1.57),(0,0,1.57),.3);shot('/tmp/w/shots/h4.jpg',700,700,(3,0,1.57),(0,0,1.57),.3)

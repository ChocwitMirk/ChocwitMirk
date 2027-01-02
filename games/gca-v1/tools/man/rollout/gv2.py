import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);g=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)
def add(V,F,c):
    me=bpy.data.meshes.new('b');me.from_pydata(g(V).tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);me.materials.append(c)
a=np.load('asm.npz');M=mat('s',(.62,.36,.22));C=mat('c',(.25,.42,.66));V=a['loV']
for i,(q) in enumerate(sys.argv[2:]):
    o=np.array([(i-1.5)*1.25,0,0]);add(V+o,a['loT'],M);k=np.load('g_%s.npz'%q);add(k['V']+o,k['T'],C)
studio(8)
for c,p in {'f':(0,-16,.80),'b':(0,16,.8)}.items():
    if c in sys.argv[1]:shot('/tmp/w/shots/gv'+c+'.jpg',1800,620,p,(0,0,.66),fov=18)

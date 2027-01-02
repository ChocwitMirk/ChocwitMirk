import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);g=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)
def add(V,F,c):
    me=bpy.data.meshes.new('b');me.from_pydata(g(V).tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);me.materials.append(c)
k=np.load('shp.npz');a=np.load('asm.npz');M=mat('s',(.62,.36,.22));V=a['loV']
L=[V+k['S'],V+.5*k['S'],V,V+k['H'],V+k['F'],V+k['F']+.5*k['H']]
for i,q in enumerate(L):add(q+np.array([(i-2.5)*1.0,0,0]),a['loT'],M)
studio(8);fl=sys.argv[1]
for c,p in {'f':(0,-16,.80),'b':(0,16,.8),'q':(9,-13,.8)}.items():
    if c in fl:shot('/tmp/w/shots/shv'+c+'.jpg',1800,500,p,(0,0,.66),fov=21)

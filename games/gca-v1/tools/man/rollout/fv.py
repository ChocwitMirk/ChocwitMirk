import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);g=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)
def add(V,F,c):
    me=bpy.data.meshes.new('b');me.from_pydata(g(V).tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);me.materials.append(c)
k=np.load('fit.npz');a=np.load('asm.npz');M=mat('s',(.62,.36,.22));off=np.array([1.15,0,0]);T=k['T']
add(a['loV']-off,a['loT'],M);add(k['Q']+k['d'],T,M);add(k['Q']+off,T,M)
studio(8)
for c,p in {'f':(0,-9,.80),'b':(0,9,.8),'q':(5,-7,.8)}.items():shot('/tmp/w/shots/fv'+c+'.jpg',1500,760,p,(0,0,.60),fov=19)

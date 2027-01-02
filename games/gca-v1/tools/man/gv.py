import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);g=lambda V:np.stack([V[:,0],-V[:,2],V[:,1]],1)
def add(V,F,c,sub=0):
    me=bpy.data.meshes.new('b');me.from_pydata(g(V).tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(o);me.materials.append(c)
    if sub:
        m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=sub
V=np.load('bb.npz')['V0'];d=np.load('src.npz');S_,T_,L_=d['S0'],d['T0'],d['L0'];q=S_[T_==4];add(V,np.concatenate([np.stack([L_[q],L_[q+1],L_[q+2]],1),np.stack([L_[q],L_[q+2],L_[q+3]],1)]),mat('s',(.62,.36,.22)))
cols=dict(boxer=(.8,.8,.8),tee=(.75,.75,.75),jeans=(.08,.16,.4))
for n in sys.argv[2:]:k=np.load('g_%s.npz'%n);add(k['V'],k['T'],mat(n,cols[n],.8),1)
studio(12);S='/tmp/w/shots/gv';v=sys.argv[1]
C={'f':(0,-7,.80),'q':(4.5,-5.4,.80),'b':(0,7,.8),'s':(7,0,.8)}
for c in v:shot(S+c+'.jpg',700,1100,C[c],(0,0,.60),fov=9.8)

import bpy,numpy as np,sys
q=np.load('/tmp/w/new/shoe_hi.npz');bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
C=np.array([(.55,.03,.035),(.55,.03,.035),(.85,.85,.85),(.12,.09,.09)])[q['part']]
def ob(V,T,C):
    me=bpy.data.meshes.new('m');me.from_pydata((V*[1,1,1])[:,[0,2,1]].tolist(),[],T[:,::-1].tolist());me.update();me.shade_smooth();at=me.color_attributes.new('c','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype(np.float32).ravel());o=bpy.data.objects.new('o',me);sc.collection.objects.link(o)
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.6;a=m.node_tree.nodes.new('ShaderNodeAttribute');a.attribute_name='c';m.node_tree.links.new(a.outputs['Color'],b.inputs['Base Color']);me.materials.append(m)
ob(q['v'],q['T'],C);ob(q['cV'],q['cT'],np.full((len(q['cV']),3),.85))
from mathutils import Vector
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.37,.42,1);l=bpy.data.lights.new('s','SUN');l.energy=3;l.angle=.3;lo=bpy.data.objects.new('s',l);sc.collection.objects.link(lo);lo.rotation_euler=(.6,.3,2.6)
v=sys.argv[1];P=dict(a=(-.35,.55,.28),b=(.6,.15,.12),c=(0.01,.25,.7))[v];c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=P;d=Vector((.01,.07,.08))-Vector(P);co.rotation_euler=d.to_track_quat('-Z','Y').to_euler();c.lens=70;sc.camera=co
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=sc.render.resolution_y=640;sc.render.filepath='/tmp/w/shots/sh_%s.png'%v;sc.view_settings.view_transform='Standard';bpy.ops.render.render(write_still=True)

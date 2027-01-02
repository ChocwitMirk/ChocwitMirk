import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
sc=bpy.context.scene
keep={'GEO-body_male_realistic':0,'GEO-body_male_stylized':1.2,'GEO-head_stylized':2.3,'GEO-head_sculpting_realistic':2.9}
for o in list(bpy.data.objects):
    r=o
    while r.parent: r=r.parent
    if r.name not in keep or o.type!='MESH': bpy.data.objects.remove(o,do_unlink=True)
for n,x in keep.items():
    o=bpy.data.objects[n]; print(n,o.location,o.rotation_euler[:],o.scale[:]); o.location=(x,0,o.location.z if 'body' in n else 1.3)
    for m in o.modifiers:
        if m.type=='MULTIRES': m.levels=m.total_levels; m.render_levels=m.total_levels
for o in list(sc.view_layers[0].layer_collection.children): o.exclude=False
for o in bpy.data.objects:
    o.hide_render=False;o.hide_set(False)
    if o.name not in sc.objects: sc.collection.objects.link(o)
import sys;sys.path.insert(0,'/tmp/w/new');from rl import *
studio(16);sk=mat('s',(.62,.36,.22))
for o in bpy.data.objects:
    if o.type=='MESH': o.data.materials.clear();o.data.materials.append(sk)
shot('/tmp/w/shots/r0.jpg',1700,850,(1.45,-6,.9),(1.45,0,.9),3.9)
shot('/tmp/w/shots/r0b.jpg',900,900,(.0,6,1.1),(0,0,1.1),1.3)

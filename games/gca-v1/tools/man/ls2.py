import bpy
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
for o in bpy.data.objects:
    n=o.name.lower()
    if o.type=='MESH' and not n.startswith(('geo-','head','jaw','eye','hand -','foot -','hand  -')) : print(o.name,[round(v,4) for v in o.matrix_world.translation],o.parent.name if o.parent else '')
b=bpy.data.objects['GEO-body_male_realistic'];print('BODY',b.matrix_world.translation)

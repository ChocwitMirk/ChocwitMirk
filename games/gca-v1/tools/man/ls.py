import bpy
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
for o in bpy.data.objects:
    m=o.data if o.type=='MESH' else None
    print(o.name,o.type,len(m.vertices) if m else '',len(m.polygons) if m else '',[ (x.type,getattr(x,'total_levels',getattr(x,'levels',''))) for x in o.modifiers],[u.name for u in m.uv_layers] if m else '',tuple(round(d,3) for d in o.dimensions),o.parent.name if o.parent else '', len(m.shape_keys.key_blocks) if m and m.shape_keys else '')

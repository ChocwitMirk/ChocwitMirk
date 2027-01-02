import bpy,numpy as np
def get(me):
    n=len(me.vertices);V=np.empty(n*3);me.vertices.foreach_get('co',V);V=V.reshape(-1,3)
    nl=len(me.loops);L=np.empty(nl,int);me.loops.foreach_get('vertex_index',L);S=np.empty(len(me.polygons),int);me.polygons.foreach_get('loop_start',S);T=np.empty(len(me.polygons),int);me.polygons.foreach_get('loop_total',T)
    U=np.empty(nl*2);me.uv_layers[0].data.foreach_get('uv',U);return V,L,S,T,U.reshape(-1,2)
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
for n in ['GEO-body_male_realistic']:
    o=bpy.data.objects[n];out={}
    for lv in (0,1,2):
        for m in o.modifiers:
            if m.type=='MULTIRES': m.levels=lv;m.render_levels=lv
        dg=bpy.context.evaluated_depsgraph_get();dg.update();e=o.evaluated_get(dg);me=e.to_mesh();V,L,S,T,U=get(me);print(lv,V.shape,set(T))
        for k,v in zip('VLSTU',(V,L,S,T,U)):out[k+str(lv)]=v
    V,L,S,T,U=get(o.data);print('raw',V.shape,abs(V-out['V0']).max(),abs(out['V1'][:len(V)]-V).max(),abs(out['V2'][:len(V)]-V).max())
    for s in 'LR':
        q=bpy.data.objects[n+'.eye.'+s];print(s,q.matrix_world.translation-o.matrix_world.translation,len(q.data.vertices))
    fs={a.name:a for a in o.data.attributes};print(list(fs))
    np.savez('/tmp/w/new/src.npz',**out)

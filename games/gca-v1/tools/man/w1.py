# source skeleton (game axes: x left, y up, z front) and heat weights on the sculpt, carried to the finer levels
import bpy,numpy as np,json,sys
from mathutils import Vector
def fing(tip,pts):return pts
J={'spine':[(0,.90,0),(0,1.0,0)],'spine001':[(0,1.0,0),(0,1.11,0)],'spine002':[(0,1.11,0),(0,1.24,-.01)],'spine003':[(0,1.24,-.01),(0,1.40,-.025)],'spine004':[(0,1.40,-.025),(0,1.495,.0)],'spine005':[(0,1.495,.0),(0,1.683,.0)],
'shoulder':[(.03,1.375,-.0),(.175,1.345,-.012)],'upper_arm':[(.187,1.335,-.012),(.268,1.105,-.0)],'forearm':[(.268,1.105,-.0),(.347,.893,.055)],'hand':[(.347,.893,.055),(.40,.80,.10)],
'thigh':[(.095,.86,0),(.131,.476,.003)],'shin':[(.131,.476,.003),(.172,.085,-.05)],'foot':[(.172,.085,-.05),(.195,.02,.075)],'toe':[(.195,.02,.075),(.205,.01,.15)]}
F={'f1':[(.392,.838,.125),(.4105,.7975,.135),(.4189,.7735,.1525),(.4196,.7525,.1635),(.415,.7416,.1658)],
'f2':[(.392,.832,.1065),(.4215,.784,.1145),(.4302,.7570,.1285),(.4326,.7320,.1405),(.4301,.7172,.1411)],
'f3':[(.392,.832,.088),(.4215,.779,.093),(.4293,.7520,.1005),(.4278,.7280,.1095),(.4238,.7124,.1115)],
'f4':[(.390,.835,.072),(.414,.779,.0675),(.4195,.7605,.0636),(.4232,.7390,.0625),(.4249,.7207,.0649)],
'f0':[(.362,.868,.085),(.3705,.836,.1315),(.3693,.8225,.1525),(.3702,.8028,.1723)]}
for k,p in F.items():
    for i in range(1 if k!='f0' else 0,len(p)-1): J[k+'_'+str(i)]=[p[i],p[i+1]]
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
o=bpy.data.objects['GEO-body_male_realistic'];sc=bpy.context.scene
if o.name not in sc.collection.objects:sc.collection.objects.link(o)
o.location=(0,0,0);o.hide_set(False)
a=bpy.data.armatures.new('a');A=bpy.data.objects.new('a',a);sc.collection.objects.link(A);bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='EDIT')
C={}
for n,(p,q) in J.items():
    for s,x in ((('L',1),('R',-1)) if not n.startswith('spine') else (('',1),)):
        b=a.edit_bones.new(n+s);b.head=(x*p[0],-p[2],p[1]);b.tail=(x*q[0],-q[2],q[1]);C[n+s]=b.name
bpy.ops.object.mode_set(mode='OBJECT')
for m in o.modifiers:
    if m.type=='MULTIRES':m.levels=0
bpy.ops.object.select_all(action='DESELECT');o.select_set(True);A.select_set(True);bpy.context.view_layer.objects.active=A
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for m in list(o.modifiers):
    if m.type=='ARMATURE':o.modifiers.remove(m)
names=[g.name for g in o.vertex_groups];print(names)
out={'names':np.array(names)}
for lv in (0,1,2):
    for m in o.modifiers:
        if m.type=='MULTIRES':m.levels=lv
    dg=bpy.context.evaluated_depsgraph_get();dg.update();e=o.evaluated_get(dg);me=e.to_mesh();W=np.zeros((len(me.vertices),len(names)),np.float32)
    for v in me.vertices:
        for g in v.groups:W[v.index,g.group]=g.weight
    s=W.sum(1);print(lv,len(W),s.min(),s.max(),(s<.01).sum());out['W'+str(lv)]=W/np.maximum(s,1e-6)[:,None]
np.savez_compressed('/tmp/w/new/w.npz',**out);json.dump({'J':J},open('/tmp/w/new/j.json','w'))

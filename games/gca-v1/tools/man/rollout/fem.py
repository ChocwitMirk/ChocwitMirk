# the female sculpt has the same points as the male one: its shape, put on the same bones, minus the male shape
import bpy,numpy as np
from warp import *
def get(me):
    V=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',V);return V.reshape(-1,3)
bpy.ops.wm.open_mainfile(filepath='/tmp/w/new/hb.blend',use_scripts=False)
o=bpy.data.objects['GEO-body_female_realistic']
for m in o.modifiers:
    if m.type=='MULTIRES':m.levels=2;m.render_levels=2
dg=bpy.context.evaluated_depsgraph_get();dg.update();F=G(get(o.evaluated_get(dg).to_mesh()));M0=S[2];Wt=W[2]
print('same mesh',F.shape==M0.shape,F.min(0),F.max(0),M0.min(0),M0.max(0))
# each part of her laid on his by size, turn and place along the bone, so only the shape is left
def lay(a,b,w):
    w=w/w.sum();ca,cb=(w[:,None]*a).sum(0),(w[:,None]*b).sum(0);A,B=a-ca,b-cb;U,s,Vt=np.linalg.svd((A*w[:,None]).T@B);R=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T;return lambda p:(p-ca)@R.T+cb,R
GR=dict(torso=['spine','spine001','spine002','spine003','shoulderL','shoulderR','spine004'],head=['spine005'])
for s in 'LR':
    GR.update({'ua'+s:['upper_arm'+s],'fa'+s:['forearm'+s],'hd'+s:['hand'+s]+[n for n in NAMES if n[0]=='f' and n[1].isdigit() and n[-1]==s],'th'+s:['thigh'+s],'sh'+s:['shin'+s],'ft'+s:['foot'+s,'toe'+s]})
sc=M0[:,1].max()/F[:,1].max();F=F*sc;out=np.zeros_like(F);tot=np.zeros(len(F))
for k,bs in GR.items():
    w_=Wt[:,[NAMES.index(b) for b in bs]].sum(1);f,R=lay(F,M0,w_*(w_>.5)+1e-9);q=f(F)
    # along the bone, the same length
    if k!='head':
        c=(w_[:,None]*M0).sum(0)/w_.sum();u=np.linalg.svd((M0-c)[w_>.6],full_matrices=False)[2][0];a,b=(q-c)@u,(M0-c)@u;m=w_>.6;g=np.polyfit(a[m],b[m],1);q=q+((g[0]*a+g[1])-a)[:,None]*u
    out+=w_[:,None]*q;tot+=w_
F=out/tot[:,None]
A_=warp(F,Wt);B_=warp(M0,Wt);d=A_-B_;np.savez('/tmp/w/new/fem.npz',d=d,M=B_,F=A_);print('delta mm',np.percentile(np.linalg.norm(d,axis=1)*1000,[50,90,99,100]))

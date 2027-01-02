# hang the finished clothes on the same bones as the body under them
import bpy,numpy as np,sys
from scipy.spatial import cKDTree
import trimesh
from mesh import loops,vnormals
def weights(V,BV,BW,T):
    d,i=cKDTree(BV).query(V,k=8);w=1/(d+.004)**2;w/=w.sum(1)[:,None];W=(BW[i]*w[:,:,None]).sum(1)
    from scipy.sparse import coo_matrix,diags
    # points that share a place share their weights
    u,inv=np.unique(np.round(V*1e5).astype(int),axis=0,return_inverse=True);inv=inv.ravel();t=inv[T];e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);n=len(u);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A=((A+A.T)>0).astype(float);D=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    Q=np.zeros((n,BW.shape[1]));c=np.bincount(inv,minlength=n);np.add.at(Q,inv,W);Q/=c[:,None]
    for _ in range(6):Q=.5*Q+.5*(D@Q)
    Q/=Q.sum(1)[:,None];return Q[inv]
def cover(BV,BN,names,near=0):
    m=np.zeros(len(BV),np.uint8)
    for k,g in enumerate(names):
        f=np.load('f_%s.npz'%g);V,T=f['V'],f['T'][~f['rim']];t=trimesh.Trimesh(V,T,process=False)
        from mathutils.bvhtree import BVHTree
        bt=BVHTree.FromPolygons(V.tolist(),T.tolist());fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);r_=[bt.ray_cast(p,n,.07) for p,n in zip((BV-BN*.002).tolist(),BN.tolist())];hit=np.array([q[0] is not None and float(fn[q[2]]@n)>0 for q,n in zip(r_,BN)])
        if near:hit|=cKDTree(trimesh.Trimesh(V,T,process=False).sample(60000)).query(BV)[0]<near
        t2=trimesh.Trimesh(V,T,process=True);ed=[l for l in loops(t2.faces) if len(l)>12];E=np.concatenate([t2.vertices[l] for l in ed]);far=cKDTree(E).query(BV)[0]>(.022 if g=='tee' else .008)
        m|=((hit&far).astype(np.uint8)<<k);print(g,(hit&far).mean(),[len(l) for l in ed])
    return m
def tangents(V,T,N,uv):
    """the same tangents the pictures were baked with, one per corner"""
    me=bpy.data.meshes.new('t');me.from_pydata(V.tolist(),[],T.tolist());me.update();me.shade_smooth();me.normals_split_custom_set_from_vertices(N.tolist());me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.asarray(uv,float).ravel());me.calc_tangents();n=len(me.loops);t=np.empty(n*3);s=np.empty(n);me.loops.foreach_get('tangent',t);me.loops.foreach_get('bitangent_sign',s);return np.c_[t.reshape(-1,3),s]

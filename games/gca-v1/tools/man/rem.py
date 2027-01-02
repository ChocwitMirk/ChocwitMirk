import pymeshlab as ml,numpy as np
def remesh(V,T,L,sel=None,it=8,adapt=False,check=.0008):
    """even triangles of edge length L; sel(centres)->bool picks faces"""
    m=ml.MeshSet(verbose=False);m.add_mesh(ml.Mesh(np.asarray(V,float),np.asarray(T,np.int32)))
    kw={}
    if sel is not None:m.compute_selection_by_condition_per_face(condselect=sel);kw=dict(selectedonly=True)
    m.meshing_isotropic_explicit_remeshing(iterations=it,targetlen=ml.PureValue(L),adaptive=adapt,checksurfdist=True,maxsurfdist=ml.PureValue(check),featuredeg=60,**kw)
    q=m.current_mesh();return q.vertex_matrix().copy(),q.face_matrix().copy()
def clean(V,T,hole=40):
    """one manifold sheet: no doubled faces, no pinched points, pin holes closed"""
    from mesh import loops,comps,compact
    for it in range(12):
        m=ml.MeshSet(verbose=False);m.add_mesh(ml.Mesh(np.asarray(V,float),np.asarray(T,np.int32)))
        m.meshing_remove_duplicate_vertices();m.meshing_remove_duplicate_faces();m.meshing_remove_null_faces();m.meshing_repair_non_manifold_edges(method='Remove Faces')
        q=m.current_mesh();V,T=q.vertex_matrix().copy(),q.face_matrix().copy()
        e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);u,i,c=np.unique(e,axis=0,return_inverse=True,return_counts=True);i=i.ravel();b=(c[i]==1).reshape(3,-1).T;B=u[c==1];n=np.bincount(B.ravel(),minlength=len(V))
        bad=(n[T]>2).any(1)|(b.sum(1)>=2)
        c_=comps(T,len(V));big=np.bincount(c_).argmax();bad|=(c_[T[:,0]]!=big)
        if not bad.any():break
        V,T,_=compact(V,T[~bad],{})
    m=ml.MeshSet(verbose=False);m.add_mesh(ml.Mesh(V,T.astype(np.int32)))
    try:m.meshing_close_holes(maxholesize=hole,newfaceselected=False,selfintersection=False)
    except Exception as x:print('holes',x)
    q=m.current_mesh();return q.vertex_matrix().copy(),q.face_matrix().copy()
def pins(V,T,n=14):
    from mesh import loops
    for l in loops(T):
        if 3<=len(l)<=n:c=len(V);V=np.r_[V,V[l].mean(0)[None]];T=np.r_[T,[(l[i],l[(i+1)%len(l)],c) for i in range(len(l))]]
    return V,T
def tidy(V,T,L=.006):
    for _ in range(3):V,T=clean(V,T);V,T=pins(V,T);V,T=remesh(V,T,L,it=5)
    V,T=clean(V,T);return pins(V,T)
def fair(V,T,keep=5):
    """each edge of the cloth becomes one even line, the cloth near it follows"""
    from mesh import loops;from scipy.sparse import coo_matrix,diags
    L=[np.array(l) for l in loops(T) if len(l)>12];bd=np.concatenate(L);D0=np.zeros_like(V)
    for l in L:
        P=V[l];s=np.r_[0,np.cumsum(np.linalg.norm(np.roll(P,-1,0)-P,axis=1))];M=512;u=np.linspace(0,s[-1],M,endpoint=False);Q=np.stack([np.interp(u,s,np.r_[P[:,i],P[0,i]]) for i in range(3)],1);F=np.fft.rfft(Q,axis=0);k=np.arange(len(F));kp=1.75 if P[:,1].mean()>.95 and abs(P[:,0].mean())<.05 else keep;F*=np.exp(-(k/kp/1.4)**4)[:,None];Q=np.fft.irfft(F,M,axis=0)
        from scipy.spatial import cKDTree
        D0[l]=Q[cKDTree(Q).query(P)[1]]-P
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(V),)*2).tocsr();A=((A+A.T)>0).astype(float);D=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    X=D0.copy();m=np.zeros(len(V),bool);m[bd]=True
    for _ in range(14):X=np.where(m[:,None],D0,D@X)
    return V+X,L

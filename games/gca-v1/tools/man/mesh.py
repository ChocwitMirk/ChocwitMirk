import numpy as np
def clip(V,T,c,atts):
    """keep c>0. V (n,3), T tris, c per vertex, atts dict name->(per-vertex array). returns V,T,atts,loop edges"""
    k=c>0;n=k[T].sum(1);out=[T[n==3]];newV=[];newA={a:[] for a in atts};memo={};base=len(V)
    def cut(i,j):
        key=(min(i,j),max(i,j))
        if key not in memo:
            t=c[i]/(c[i]-c[j]);memo[key]=base+len(newV);newV.append(V[i]+(V[j]-V[i])*t)
            for a in atts:newA[a].append(atts[a][i]+(atts[a][j]-atts[a][i])*t)
        return memo[key]
    ex=[]
    for t in T[(n>0)&(n<3)]:
        for r in range(3):
            a,b,d=t[r],t[(r+1)%3],t[(r+2)%3]
            if k[a] and not k[b] and not k[d]:p,q=cut(a,b),cut(a,d);ex.append((a,p,q));break
            if k[a] and k[b] and not k[d]:p,q=cut(b,d),cut(a,d);ex+=[(a,b,p),(a,p,q)];break
    V=np.r_[V,np.array(newV).reshape(-1,3)];atts={a:np.concatenate([atts[a],np.array(newA[a])]) if newA[a] else atts[a] for a in atts};T=np.concatenate([out[0],np.array(ex,int).reshape(-1,3)])
    return compact(V,T,atts)
def compact(V,T,atts):
    u,i=np.unique(T,return_inverse=True);return V[u],i.reshape(-1,3),{a:atts[a][u] for a in atts}
def loops(T):
    e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);s=set(map(tuple,e.tolist()));nx={}
    for a,b in s:
        if (b,a) not in s:nx.setdefault(b,[]).append(a)   # walked against the faces, so the filling faces the same way
    L=[]
    while nx:
        a=next(iter(nx));l=[a];
        while True:
            q=nx.get(l[-1])
            if not q:break
            b=q.pop()
            if not q:del nx[l[-1]]
            if b==a:break
            l.append(b)
        L.append(l)
    return sorted(L,key=len,reverse=True)
def comps(T,n):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    return cc(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(n,n)),directed=False)[1]
def zipper(V,A,B,c,ax=(0,2)):
    """triangles between closed loops A and B (both walked against their own faces), around the y axis through c"""
    ang=lambda i:np.arctan2(V[i][:,ax[1]]-c[ax[1]],V[i][:,ax[0]]-c[ax[0]])
    A=np.array(A);B=np.array(B)[::-1];a=np.unwrap(ang(A));b=np.unwrap(ang(B))
    if a[-1]<a[0]:A=A[::-1];a=np.unwrap(ang(A));fl=True
    else:fl=False
    if b[-1]<b[0]:B=B[::-1]
    j=np.argmin(np.abs(np.angle(np.exp(1j*(ang(B)-a[0])))));B=np.roll(B,-j);b=np.unwrap(ang(B));b+=a[0]+np.angle(np.exp(1j*(b[0]-a[0])))-b[0]
    a=np.r_[a,a[0]+2*np.pi];b=np.r_[b,b[0]+2*np.pi];n,m=len(A),len(B);i=j=0;T=[]
    while i<n or j<m:
        if j>=m or (i<n and a[i+1]<=b[j+1]):T.append((A[i%n],A[(i+1)%n],B[j%m]));i+=1
        else:T.append((A[i%n],B[(j+1)%m],B[j%m]));j+=1
    return np.array(T),fl
def vnormals(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);o=np.zeros_like(V)
    for i in range(3):np.add.at(o,T[:,i],n)
    return o/np.maximum(np.linalg.norm(o,axis=1),1e-12)[:,None]

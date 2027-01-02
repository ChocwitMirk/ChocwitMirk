# the old body laid on the new man: every old point gets a place on his skin. Everything made for the old body (clothes, tattoos, wounds)
# follows through a field of moves kept on a lattice
import json,numpy as np,struct,scipy.sparse as sp,sys
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
o=json.load(open('/tmp/w/new/old.json'));P=np.array(o['P']).reshape(-1,3);J=np.array(o['J']).reshape(-1,4);W=np.array(o['W']).reshape(-1,4);I=np.array(o['F'] if 'F' in o else o['I']).reshape(-1,3);N0=np.array(o['N']).reshape(-1,3)
b=open('/home/user/chocwitmirk/games/gca-v1/assets/characters/man/man.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];X=json.loads(b[20:20+n])['asset']['extras']
inv={k:np.array(v).reshape(4,4).T for k,v in zip(X['bones'],X['inv'])};oi={k:np.array(v).reshape(4,4).T for k,v in zip(o['names'],o['inv'])}
# bones the new man doesn't have move like their parent
PAR={'Bone_019':'handR','Bone_020':'handR','Bone_024':'handL','Bone_025':'handL','Bone_029':'handL','Bone_030':'handR','headfront':'spine005','spine006_end':'spine005','toeL':'footL','toeL_end':'footL','toeR':'footR','toeR_end':'footR'}
B=np.array([np.linalg.inv(inv[PAR.get(k,k)])@oi[PAR.get(k,k)] for k in o['names']])   # old bind -> the new man's bind
def pose(P,J,W,N=None):
    M=np.einsum('nk,nkij->nij',W,B[J]);Q=np.einsum('nij,nj->ni',M[:,:3,:3],P)+M[:,:3,3]
    if N is None:return Q
    K=np.einsum('nij,nj->ni',np.linalg.inv(M[:,:3,:3]).transpose(0,2,1),N);return Q,K/np.linalg.norm(K,axis=1,keepdims=True).clip(1e-9)
GR={'torso':0,'neck':1,'head':2,'armL':3,'armR':4,'foreL':5,'foreR':6,'handL':7,'handR':8,'thighL':9,'thighR':10,'shinL':11,'shinR':12,'footL':13,'footR':14}
def grp(k):
    k=PAR.get(k,k)
    if k[:4]=='spin':return GR['head'] if k=='spine005' else GR['neck'] if k=='spine004' else 0
    if k[:8]=='shoulder':return 0
    if k[:9]=='upper_arm':return GR['arm'+k[-1]]
    if k[:7]=='forearm':return GR['fore'+k[-1]]
    if k[0]=='f' and k[1].isdigit():return GR['hand'+k[-1]]
    return GR[k] if k in GR else 0
if __name__=='__main__':
    used=np.unique(I[(I[:,0]!=I[:,1])]);key=np.round(P*2e4).astype(int);u,first,wi=np.unique(key[used],axis=0,return_index=True,return_inverse=True);wi=wi.ravel()
    at=np.full(len(P),-1);at[used]=wi;T=at[I];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];F=used[first];print('old',len(used),'welded',len(F),'tris',len(T))
    gw=np.zeros((len(F),15));np.add.at(gw,(np.repeat(np.arange(len(F)),4),np.array([grp(k) for k in o['names']])[J[F]].ravel()),W[F].ravel())
    Q,NQ=pose(P[F],J[F],W[F],N0[F])
    a=np.load('/tmp/w/new/asm.npz');w=np.load('/tmp/w/new/w.npz',allow_pickle=True);nm=[str(x) for x in w['names']];hV,hN,hW=a['hiV'],a['hiN'],a['hiW'];g=np.array([grp(k) for k in nm]);hg=np.zeros((len(hV),15));
    for k in range(len(nm)):hg[:,g[k]]+=hW[:,k]
    hg/=hg.sum(1,keepdims=True).clip(1e-9);gw/=gw.sum(1,keepdims=True).clip(1e-9)
    m=len(F);E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(m,m)).tocsr();A=((A+A.T)>0).astype(float);D=np.array(A.sum(1)).ravel();L=sp.diags(1/D.clip(1))@A-sp.identity(m);LL=(L.T@L).tocsc()
    d=np.zeros((m,3));nrm=NQ.copy()
    # on the legs and arms a point first slides to the same share of the way round and along (the bones are the same); then the nearest skin
    keep=np.where(gw[:,2]<.5,1.,.0)   # the head has a map of its own
    for it,(lam,kn,kg) in enumerate([(300,.05,.10),(100,.05,.10),(40,.05,.08),(15,.045,.08),(6,.04,.06),(2.5,.035,.06),(1,.03,.05),(.5,.02,.05),(.25,.02,.04)]):
        tree=cKDTree(np.hstack([hV,hN*kn,hg*kg]));pos=Q+d;dist,i=tree.query(np.hstack([pos,nrm*kn,gw*kg]),k=6)
        ww=1/(dist**2+1e-7);ww/=ww.sum(1,keepdims=True);tp=np.einsum('nk,nkj->nj',ww,hV[i]);tn=np.einsum('nk,nkj->nj',ww,hN[i]);tn/=np.linalg.norm(tn,axis=1,keepdims=True).clip(1e-9)
        # mostly along the normal late on, so the points don't bunch up
        t=tp-Q;s=((tp-pos)*tn).sum(1,keepdims=True)*tn+d;mix=.0 if it<3 else min(1,(it-2)*.25);t=t*(1-mix)+s*mix
        ok=keep*((nrm*tn).sum(1)>.2)*(np.linalg.norm(tp-pos,axis=1)<(.2 if it<3 else .06));wt=sp.diags(ok+1e-4)
        S=splu((wt+lam*LL).tocsc());d=np.stack([S.solve(wt@t[:,k]) for k in range(3)],1)
        q=Q+d;f=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]);nrm=np.zeros((m,3))
        for k in range(3):np.add.at(nrm,T[:,k],f)
        nrm/=np.linalg.norm(nrm,axis=1,keepdims=True).clip(1e-12);sg=np.sign((nrm*NQ).sum(1).mean());nrm*=sg
        e=np.abs(((tp-q)*tn).sum(1))[keep>0];print(it,lam,'off mm mean %.1f p95 %.1f p99 %.1f max %.1f'%tuple(1000*x for x in(e.mean(),*np.percentile(e,[95,99]),e.max())),'skip',int((ok[keep>0]==0).sum()))
    np.savez('/tmp/w/new/fit.npz',F=F,at=at,T=T,Q=Q,NQ=NQ,d=d,n=nrm,P0=P[F],N0=N0[F],gw=gw,J=J[F],W=W[F])

import numpy as np,json,sys
from warp import *;from glb import GLB;from pose import bone
a=np.load('asm.npz');V,T,N,W=a['loV'],a['loT'],a['loN'],a['loW'];uv=np.load('louv.npy')
# the bones a point can hang on: the game's own, and the new fingers
GB=['spine','spine001','spine002','spine003','spine004','spine005']+[b+s for b in('shoulder','upper_arm','forearm','hand','thigh','shin','foot') for s in 'LR']
FB=[n for n in NAMES if n[0]=='f' and n[1].isdigit()];BN=GB+FB;ix={n:i for i,n in enumerate(BN)}
def skinw(W):
    Q=np.zeros((len(W),len(BN)))
    for i,n in enumerate(NAMES):Q[:,ix[n if n in ix else bone(n)]]+=W[:,i]
    J=np.argsort(-Q,axis=1)[:,:4];w=np.take_along_axis(Q,J,1);w[w<.004]=0;return J,w/w.sum(1)[:,None]
FR={}
for n in FB:
    s=1 if n[-1]=='L' else -1;A,B=(np.array(p)*np.array([s,1,1]) for p in FJ[n[:-1]]);e=(B-A)/np.linalg.norm(B-A);p=np.array([-.55*s,0,-.85]) if n[1]=='0' else np.array([-s,0,0.]);X=np.cross(e,p);X/=np.linalg.norm(X);M=np.eye(4);M[:3,0]=X;M[:3,1]=e;M[:3,2]=np.cross(X,e);M[:3,3]=A
    k,i=n[:-1].split('_');par=k+'_'+str(int(i)-1)+n[-1];FR[n]=(M,par if par in FB else 'hand'+n[-1])
MAT={n:(BIND[n] if n in BIND else FR[n][0]) for n in BN}
EX=dict(bones=BN,inv=[np.round(np.linalg.inv(MAT[n]).T.ravel(),6).tolist() for n in BN],fing={n:dict(p=FR[n][1],m=np.round((np.linalg.inv(MAT[FR[n][1]])@FR[n][0]).T.ravel(),6).tolist()) for n in FB},eye=EYE.tolist(),er=ER)
def split(V,N,T,uv,W):
    global TG
    from wear import tangents
    tg=tangents(V,T,N,uv);L=T.ravel();key=np.round(np.c_[L,uv*65535,tg[:,3]]).astype(np.int64);u,f,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=L[f];TG=np.zeros((len(u),4));np.add.at(TG,inv,tg);TG[:,:3]/=np.linalg.norm(TG[:,:3],axis=1)[:,None]+1e-9;TG[:,3]=np.sign(TG[:,3]);return V[vi],N[vi],inv.reshape(-1,3),uv[f],W[vi],vi
if __name__=='__main__':
    from wear import *;CL=['boxer','jeans','tee'];cov=cover(V,N,CL);EX['cloth']={'shoe':{'k':1}};fo=(sum(W[:,NAMES.index(x)] for x in ('footL','footR','toeL','toeR'))>.5)&(V[:,1]<.125);cov=cov|(fo.astype(np.uint8)<<3);EX['cover']=CL+['shoe'];bb=np.load('bb.npz')
    CL=CL+['long','hoodie','tank','shorts'];g=GLB();v,n,t,u,w,vi=split(V,N,T,uv,W);J,w4=skinw(w);g.mesh('body',v,n,t,np.c_[u[:,0],1-u[:,1]],J,w4,cov=cov[vi],G=TG)
    for c in CL:
        f=np.load('f_%s.npz'%c);q=weights(f['V'],bb['V2'],bb['W2'],f['T']);a_=f['uv'].reshape(-1,3,2);P_=f['V'][f['T']];rm=~f['rim'];uvA=np.abs((a_[:,1]-a_[:,0])[:,0]*(a_[:,2]-a_[:,0])[:,1]-(a_[:,1]-a_[:,0])[:,1]*(a_[:,2]-a_[:,0])[:,0])[rm].sum()/2;A3=np.linalg.norm(np.cross(P_[:,1]-P_[:,0],P_[:,2]-P_[:,0]),axis=1)[rm].sum()/2
        EX['cloth'][c]=dict(k=round(float(np.sqrt(uvA/A3)),4));cv,cn,ct,cu,cw,_=split(f['V'],f['N'],f['T'],f['uv'],q);cj,c4=skinw(cw);g.mesh(c,cv,cn,ct,np.c_[cu[:,0],1-cu[:,1]],cj,c4,G=TG);print(c,len(cv),len(ct),EX['cloth'][c])
    # sneakers: the left one, and its mirror image; each hangs on its foot, the collar follows the leg a little
    f=np.load('f_shoe.npz');sv,sn,st,su=f['V'],f['N'],f['T'],f['uv'];iF,iS=BN.index('footL'),BN.index('shinL');wl=np.zeros((len(sv),len(NAMES)));k=np.clip((sv[:,1]-.125)/.05,0,1)*.55;wl[:,NAMES.index('footL')]=1-k;wl[:,NAMES.index('shinL')]=k;wr=np.zeros_like(wl);wr[:,NAMES.index('footR')]=1-k;wr[:,NAMES.index('shinR')]=k
    mi=np.array([-1,1,1]);fl=st[:,::-1];SV=np.r_[sv,sv*mi];SN=np.r_[sn,sn*mi];ST=np.r_[st,fl+len(sv)];SU=np.r_[su,su.reshape(-1,3,2)[:,::-1].reshape(-1,2)];cv,cn,ct,cu,cw,_=split(SV,SN,ST,SU,np.r_[wl,wr]);cj,c4=skinw(cw);cs=cover(cv,cn,['jeans'],.011)*2;g.mesh('shoe',cv,cn,ct,np.c_[cu[:,0],1-cu[:,1]],cj,c4,G=TG,cov=cs);print('shoe',len(cv),len(ct))
    # hair, stubble and brows hang on the head
    f=np.load('f_hair.npz');hd=lambda n:np.eye(len(NAMES))[np.full(n,NAMES.index('spine005'))]
    for nm,k in (('hair',''),('fade','s'),('brow','b')):
        hv,hn,ht,hu=f[k+'V'],f[k+'N'],f[k+'T'],f[k+'U'];cv,cn,ct,cu,cw,_=split(hv,hn,ht,np.c_[hu[:,0],1-hu[:,1]][ht.ravel()],hd(len(hv)));cj,c4=skinw(cw);g.mesh(nm,cv,cn,ct,np.c_[cu[:,0],1-cu[:,1]],cj,c4,G=TG);print(nm,len(cv),len(ct))
    g.save('man.glb',EX);print(len(v),len(t))
    from PIL import Image
    import skin2
    c=Image.open('tex_c2.png').convert('RGB');c.save('man_c.webp',quality=88);Image.open('tex_n2.png').convert('RGB').save('man_n.webp',quality=90)
    ao=Image.open('tex_a.png').convert('L').resize((1024,1024));r=Image.open('tex_r.png').convert('RGB').split()[0].resize((1024,1024));Image.merge('RGB',(ao,r,Image.new('L',(1024,1024),0))).save('man_orm.webp',quality=86)

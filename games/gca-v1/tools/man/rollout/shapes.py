# body types as moves of the new man's points: thin, heavy, woman. 0 = the muscular man of the owner's picture
import numpy as np,json
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
from scipy.interpolate import PchipInterpolator as PI
from sk import *
a=np.load('/tmp/w/new/asm.npz');V,T,N,W=a['loV'].astype(float),a['loT'],a['loN'],a['loW'];NAMES=[str(n) for n in np.load('/tmp/w/new/w.npz')['names']]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
u,inv=np.unique(np.round(V*1e5).astype(int),axis=0,return_inverse=True);inv=inv.ravel();t=inv[T];e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);n=len(u);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A=((A+A.T)>0).astype(float);AV=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
c=np.bincount(inv,minlength=n)
def smooth(X,it,k=.5,m=None):
    Y=np.zeros((n,X.shape[1]));np.add.at(Y,inv,X);Y/=c[:,None];mm=None
    if m is not None:mm=np.zeros(n);np.add.at(mm,inv,m);mm=(mm/c)[:,None]
    for _ in range(it):
        D=AV@Y-Y;Y=Y+k*(D if mm is None else D*mm)
    return Y[inv]
def w_of(*b):return sum(W[:,i] for i,q in enumerate(NAMES) if (q[:-1] if q[-1] in 'LR' else q) in b)
head=w_of('spine005');fing=sum(W[:,i] for i,q in enumerate(NAMES) if q[0]=='f' and q[1].isdigit());hand=w_of('hand')+fing;foot=w_of('foot','toe');X,Y,Z=V.T;ax=np.abs(X)
body=np.clip(1-head-hand-foot,0,1)
# the line through the middle of each part
pj=lambda q:(BIND[q+'L'][:3,3]+BIND[q+'R'][:3,3]*np.array([-1,1,1]))/2
SH,EL,WR,HI,KN,AN=map(pj,('upper_arm','forearm','hand','thigh','shin','foot'))
# limb slices: middle of the skin round the bone at each share of the way
def core(bs,p,q,lo=-.2,hi=1.2,k=15):
    d=q-p;L=np.linalg.norm(d);d=d/L;w=w_of(*bs);m=(w>.5)&(X>0);tt=(V[m]-p)@d/L;xs=np.linspace(0,1,k);C=[]
    for s in xs:
        g=np.exp(-((tt-s)/.06)**2)[:,None]*w[m][:,None];r=V[m]-p-((V[m]-p)@d)[:,None]*d;C.append((g*r).sum(0)/g.sum())
    C=np.array(C);f=PI(xs,C);return lambda P:(lambda s:p+s[:,None]*L*d+f(np.clip(s,0,1)))(((P-p)@d)/L),(lambda P:((P-p)@d)/L)
PART={'upper_arm':core(['upper_arm'],SH,EL),'forearm':core(['forearm'],EL,WR),'thigh':core(['thigh'],HI,KN),'shin':core(['shin'],KN,AN)}
def rad(P,b,k=21):   # how wide a part is along its bone
    ax_,sh=PART[b];m=(w_of(b)>.5)&(X>0);t=sh(V[m]);r=np.linalg.norm(P[m]-ax_(V[m]),axis=1);xs=np.linspace(-.1,1.1,k);return PI(xs,[(lambda g:(g*r).sum()/g.sum())(np.exp(-((t-x)/.05)**2)+1e-9) for x in xs])
def half(P,c_,k=40):   # half the width and depth of the trunk at each height
    m=w_of('spine','spine001','spine002','spine003')>.5;ys=np.linspace(.5,1.0,k);q=P[m][:,c_]-(0 if c_==0 else -.012);return PI(ys,[(lambda g:((g*q*q).sum()/g.sum())**.5)(np.exp(-((V[m][:,1]-y)/.02)**2)+1e-9) for y in ys])
def back(P):   # smoothed without getting thinner
    R={b:(rad(V,b),rad(P,b)) for b in PART};hx,hz=(half(V,0),half(P,0)),(half(V,2),half(P,2));O=np.zeros_like(P);tot=np.zeros(len(P))
    for i,q in enumerate(NAMES):
        b=q[:-1] if q[-1] in 'LR' else q;w=W[:,i]
        if not (w>0).any():continue
        fl=np.array([-1 if q[-1]=='R' else 1,1,1]);p=P*fl;v=V*fl
        if b in PART:ax_,sh=PART[b];t=np.clip(sh(v),-.1,1.1);c_=ax_(v);k=(R[b][0](t)/R[b][1](t))[:,None];y=c_+(p-c_)*k
        elif b in ('spine','spine001','spine002','spine003','shoulder'):h=np.clip(Y,.5,1.0);y=np.stack([p[:,0]*hx[0](h)/hx[1](h),p[:,1],-.012+(p[:,2]+.012)*hz[0](h)/hz[1](h)],1)
        else:y=v*.5+p*.5 if b=='spine004' else v
        O+=w[:,None]*(y*fl);tot+=w
    return O/tot[:,None]
def scale(P,prof):
    """prof: part -> (share of the way, width)"""
    O=np.zeros_like(P);tot=np.zeros(len(P))
    for i,q in enumerate(NAMES):
        b=q[:-1] if q[-1] in 'LR' else q;w=W[:,i]
        if not (w>0).any():continue
        fl=np.array([-1 if q[-1]=='R' and b!='spine' else 1,1,1]);p=P*fl
        if b in PART and b in prof:
            ax_,sh=PART[b];k=PI(*zip(*prof[b]))(np.clip(sh(p),prof[b][0][0],prof[b][-1][0]))[:,None];c_=ax_(p);y=c_+(p-c_)*k
        elif b in ('spine','spine001','spine002','spine003','spine004','shoulder') and 'tx' in prof:
            kx,kz=PI(*zip(*prof['tx']))(np.clip(P[:,1],.45,1.1)),PI(*zip(*prof['tz']))(np.clip(P[:,1],.45,1.1));cz=-.012;y=np.stack([p[:,0]*kx,p[:,1],cz+(p[:,2]-cz)*kz],1)
        elif b in ('hand',) or (q[0]=='f' and q[1].isdigit()):
            k=prof.get('hand',1);d=WR;y=d+(p-d)*np.array([k,1,k]) if k!=1 else p
        else:y=p
        O+=w[:,None]*(y*fl);tot+=w
    return O/tot[:,None]
neckk=w_of('spine004')
soft=back(smooth(V,50,.5,body));soft=smooth(soft,4,.5,body);soft2=soft
# ---- thin: little muscle, narrow chest, straight thin arms and legs, big joints
S0=V+(soft-V)*(body*.85)[:,None]
S=scale(S0,dict(upper_arm=[(-.3,.70),(0,.66),(.25,.59),(.55,.58),(.85,.66),(1.1,.68)],forearm=[(-.2,.67),(0,.68),(.3,.58),(.6,.60),(1,.74),(1.2,.76)],thigh=[(-.3,.70),(0,.66),(.3,.60),(.65,.62),(1,.74),(1.2,.74)],shin=[(-.2,.74),(0,.73),(.3,.60),(.6,.62),(1,.80),(1.2,.84)],
  tx=[(.45,.74),(.55,.76),(.65,.79),(.74,.80),(.82,.76),(.9,.71),(.97,.74),(1.02,.80),(1.1,.84)],tz=[(.45,.72),(.55,.70),(.65,.70),(.74,.70),(.82,.72),(.9,.74),(.97,.78),(1.03,.82),(1.1,.88)],hand=.90))
S[:,2]+=.004*ss(.86,.9,Y)*ss(1.0,.96,Y)*body
# ---- heavy: muscle under a soft layer; belly, sides, chest, thighs
H0=V+(soft2-V)*(body*.9)[:,None];nn=smooth(N,20);nn/=np.linalg.norm(nn,axis=1)[:,None].clip(1e-9)
fr=ss(-.03,.09,Z);tor=np.clip(w_of('spine','spine001','spine002','spine003','shoulder'),0,1);bell=lambda v,c_,w:np.exp(-((v-c_)/w)**2)
amt=tor*(.085*fr*bell(Y,.705,.105)*ss(.21,.02,ax)+.036*bell(Y,.70,.095)+.022*fr*bell(Y,.885,.05)*bell(ax,.085,.06)+.018*bell(Y,.90,.09)+.018*bell(Y,.56,.07)*(1-fr))+w_of('thigh')*.014*ss(.30,.40,Y)*ss(.60,.50,Y)+w_of('shin')*.008+w_of('upper_arm')*.012+w_of('forearm')*.008+neckk*.016
H0=scale(H0,dict(thigh=[(-.3,1.0),(0,1.0),(.4,1.08),(.75,1.12),(1,1.0),(1.2,1.0)],shin=[(-.2,1.0),(0,1.0),(.3,.98),(1,1.04),(1.2,1.0)],upper_arm=[(-.3,1.0),(0,1.0),(.5,1.02),(1,1.1),(1.2,1.1)],forearm=[(-.2,1.1),(0,1.1),(.4,1.0),(1,1.06),(1.2,1.0)]))
H=H0+smooth(nn*amt[:,None],12)
H[:,1]-=smooth((.012*tor*fr*bell(Y,.68,.06))[:,None],10)[:,0]
# ---- woman: from the female sculpt (fem.py), on the thinner base
f=np.load('/tmp/w/new/fem.npz');bb=np.load('/tmp/w/new/bb.npz')['V2'];d_,i_=cKDTree(bb).query(V,k=6);w_=1/(d_+1e-3)**2;w_/=w_.sum(1)[:,None];Fd=(f['d'][i_]*w_[:,:,None]).sum(1);Fd=smooth(Fd,6)*np.clip(1-head-foot,0,1)[:,None]
F0=V+(soft-V)*(body*.80)[:,None]
F=scale(F0,dict(upper_arm=[(-.3,.84),(0,.84),(.3,.80),(.6,.80),(1.1,.84)],forearm=[(-.2,.84),(0,.84),(.3,.80),(.6,.80),(1,.86),(1.2,.86)],thigh=[(-.3,1.0),(0,1.02),(.3,1.04),(.65,.98),(1,.92),(1.2,.92)],shin=[(-.2,.92),(0,.92),(.3,.86),(.6,.82),(1,.86),(1.2,.90)],
  tx=[(.45,1.0),(.55,1.03),(.62,1.02),(.70,.90),(.77,.86),(.84,.90),(.9,.87),(.97,.88),(1.02,.86),(1.1,.90)],tz=[(.45,1.0),(.55,1.02),(.65,.96),(.74,.90),(.82,.94),(.9,.94),(.97,.90),(1.03,.88),(1.1,.92)],hand=.84))+Fd*np.array([.8,1,1.])
b_=np.exp(-(((ax-.078)/.052)**2+((Y-.868)/.046)**2))*ss(.0,.05,Z)*tor;F=F+smooth(np.stack([0*b_,-.004*b_,.030*b_],1),10)
nk=ss(.965,1.0,Y)*ss(1.085,1.05,Y)*(1-np.clip(w_of('upper_arm'),0,1));rr=np.hypot(X,Z-.0);hk=np.maximum(ss(1.060,1.085,Y),ss(.0985,.110,rr)*ss(1.02,1.040,Y))*np.clip(w_of('spine005','spine004'),0,1)
def tidy(D):
    D=D*(1-hk)[:,None];return smooth(D,40,.5,np.clip(nk*1.5,0,1)*ss(1.045,1.02,Y))
ku=ss(.985,1.03,Y)*np.clip(w_of('spine004','spine005'),0,1)*(1-hk)
for q,f_ in((S,.80),(F,.76),(H,1.10)):
    t_=np.stack([X*f_,Y,-.006+(Z+.006)*f_],1);q[:]=q*(1-ku)[:,None]+t_*ku[:,None]
S,H,F=[V+tidy(q-V) for q in (S,H,F)]
np.savez('/tmp/w/new/shp.npz',S=S-V,H=H-V,F=F-V)
for k,q in dict(man=V,thin=S,heavy=H,woman=F).items():
    print(k,'shoulders %.3f chest %.3f waist %.3f hips %.3f  thigh %.3f  upper arm %.3f'%tuple([2*np.abs(q[(np.abs(Y-y)<.012)&(tor>.5)][:,0]).max() for y in(.95,.88,.75,.60)]+[np.ptp(q[(np.abs(Y-.43)<.012)&(X>0)][:,0]),2*np.median(np.linalg.norm(q-PART['upper_arm'][0](q),axis=1)[(np.abs(PART['upper_arm'][1](V)-.5)<.07)&(w_of('upper_arm')>.8)&(X>0)])]))

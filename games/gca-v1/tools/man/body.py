# second pass, on the finest level: a boxy head, lids round the eyeballs, stronger muscles
from warp import *
from scipy.sparse import coo_matrix,diags,identity
from scipy.sparse.linalg import spsolve,cg
V0=S[2];F=d['L2'].reshape(-1,4);N=len(V0);Wt=W[2]
e=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr();A=((A+A.T)>0).astype(float);AV=diags(1/np.asarray(A.sum(1)).ravel())@A
def smooth(X,n,k=.5,m=None):
    for _ in range(n):
        D=AV@X-X;X=X+k*(D if m is None else D*m[:,None])
    return X
def normals(V):
    n=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]);o=np.zeros_like(V)
    for i in range(4):np.add.at(o,F[:,i],n)
    return o/np.maximum(np.linalg.norm(o,axis=1),1e-12)[:,None]
def w_of(*b):return sum(Wt[:,i] for i,n in enumerate(NAMES) if (n[:-1] if n[-1] in 'LR' else n) in b)
hw=w_of('spine005');Ws=Wt*1.0
for _ in range(70):
    Q=AV@Ws;k=(w_of('thigh','shin','foot','toe','spine','spine001')>.02)[:,None]*.6;Ws=Ws+k*(Q-Ws)
V=warp(V0,Ws/Ws.sum(1)[:,None])
# evens out kinks where two ways of moving meet
def joint(a,b):x=np.minimum(w_of(*a),w_of(*b))*2;return np.clip(x,0,1)
# ---- muscles: what stands out from a smoothed body stands out more
fing=w_of(*[n[:-1] for n in NAMES if n[0]=='f' and n[1].isdigit()]);body=np.clip(1-hw*1.0-fing-w_of('hand','foot','toe')*.8,0,1)*(1-ss(1.0,1.05,V[:,1])*.7)
leg=ss(.62,.50,V[:,1])*(np.abs(V[:,0])<.30);body*=1-.75*leg;B=smooth(V,160);dt=V-B;V=V+(smooth(dt,5))*(body*MUSC if (MUSC:=.55) else 0)[:,None]
# ---- rounder and simpler, as in the picture: soft limbs with one kneecap, full round chest muscles
lg=w_of('thigh','shin');ar=w_of('upper_arm','forearm');V=V+(smooth(V,90)-V)*(np.clip(lg,0,1)*.9*ss(.60,.52,V[:,1]))[:,None];V=V+(smooth(V,30)-V)*(np.clip(ar,0,1)*.75)[:,None]
nn_=normals(V);X_,Y_,Z_=V.T;ax_=np.abs(X_);front=ss(.0,.045,Z_)*ss(-.1,.35,nn_[:,2]);tors=w_of('spine','spine001','spine002','spine003','shoulder','upper_arm')
ch=front*tors*ss(.825,.85,Y_)*ss(1.0,.975,Y_)*ss(.185,.165,ax_);V=V+(smooth(V,120)-V)*(ch*.85)[:,None]
def pec(x,y):
    a=np.abs(x);u=(a-.080)/np.where(a<.080,.0775,.092);yb=.851+.030*np.clip(1-a/.045,0,1)**2+.055*np.clip((a-.10)/.075,0,1)**2;v=np.where(y<.925,(y-.925)/(.925-yb),(y-.925)/.085);q=(np.abs(u)**2.3+np.abs(v)**2.3)**(1/2.3);lo_=np.clip(-v,0,1);e=.70*lo_;return .0265*(1-ss(0,1,(q-e)/(1.10-e)))
dp=(nn_*.5+np.array([0,0,.5]))*(pec(X_,Y_)*ss(.0,.03,Z_)*ss(-.1,.35,nn_[:,2])*np.clip(tors*1.5,0,1))[:,None];V=V+smooth(dp,14)
# ---- stomach: three soft pairs, a line down the middle, a navel; the sides run into it
nn_=normals(V);X_,Y_,Z_=V.T;ax_=np.abs(X_);fr_=ss(.0,.04,Z_)*ss(.0,.5,nn_[:,2])*np.clip(w_of('spine','spine001','spine002','spine003')*1.5,0,1);bel=fr_*ss(.66,.70,Y_)*ss(.862,.845,Y_);V=V+(smooth(V,140)-V)*(bel*.9)[:,None];nn_=normals(V);X_,Y_,Z_=V.T;ax_=np.abs(X_)
bl=np.zeros(len(V))
for y0,y1,w_,a_ in ((.792,.846,.090,.0092),(.746,.788,.086,.0104),(.688,.742,.076,.0080)):
    u=(ax_-.006-w_/2)/(w_/2);v=(Y_-(y0+y1)/2-.006*np.clip(ax_/.07,0,1)**2)/((y1-y0)/2);q_=(np.abs(u)**2.6+np.abs(v)**2.6)**(1/2.6);bl=np.maximum(bl,a_*(1-ss(.25,1.12,q_)))
bl=bl-.0034*np.exp(-(X_/.0065)**2)*ss(.70,.73,Y_)*ss(.865,.84,Y_)-.0034*np.exp(-((ax_-.100+.10*np.clip(.76-Y_,0,1))/.010)**2)*ss(.70,.73,Y_)*ss(.85,.82,Y_)
V=V+smooth(np.array([0,0,1.])*(bl*fr_)[:,None],5);V=V+smooth(np.array([0,0,1.])*((-.0085*np.exp(-(X_/.0058)**2-((Y_-.736)/.0075)**2)+.0020*np.exp(-(X_/.014)**2-((Y_-.736)/.015)**2))*fr_)[:,None],1)
up=ss(.90,.94,Y_)*ss(1.06,1.03,Y_)*np.clip(w_of('spine003','spine004','shoulder','upper_arm'),0,1)*(1-front*ss(.97,.95,Y_));V=V+(smooth(V,40)-V)*(up*.6)[:,None]
V=V-np.array([0,0,1])*(.0060*np.exp(-(X_/.0065)**2)*front*tors*ss(.84,.87,Y_)*ss(1.0,.97,Y_))[:,None]
V=V+np.array([0,0,1])*(.020*ss(.44,.37,V[:,1])*ss(.15,.25,V[:,1])*np.clip(lg,0,1))[:,None]
for x_ in (1,-1):
    p=KN*np.array([x_,1,1])+np.array([-x_*.012,.030,0]);q=(V-p)/np.array([.027,.031,1]);V=V+nn_*(.0190*np.exp(-(q[:,:2]**2).sum(1)**1.2)-.0045*np.exp(-((q[:,0]/1.5)**2+((q[:,1]+1.75)/.8)**2))-.003*np.exp(-((q[:,0]/1.5)**2+((q[:,1]-1.9)/.7)**2)))[:,None]*ss(.1,.5,nn_[:,2])[:,None]
V=V+(smooth(V,4)-V)*np.clip(ch+lg,0,1)[:,None]
# ---- the head's own shape: a rounded box, as in the picture
X=V0;yj=np.where(X[:,2]<.02,1.512+.0*X[:,2],1.512-(X[:,2]-.02)*.62);he=ss(-.016,.010,X[:,1]-yj)*ss(.3,.8,hw)   # source height: below the jaw is neck
px=lambda *a:[(1640-v)*S_PX for v in a]
ys,a_=zip(*sorted(zip(px(430,424,415,400,380,350,300,250,190,140,110,90,75,66,62),np.array([90,104,120,136,147,154,157,157.5,153,139,121,99,74,50,36])*S_PX)))
wid=PI(ys,a_)
zf=PI(px(440,424,412,395,370,330,280,230,180,140,110,90,75,66,62)[::1],np.array([.055,.080,.104,.1175,.123,.1235,.122,.1205,.119,.1135,.102,.085,.064,.038,.002]))if False else None
yy=px(440,424,412,395,370,330,280,230,180,140,110,90,75,66,62);zz=[.060,.084,.106,.119,.1245,.1255,.1235,.1215,.1195,.1135,.102,.086,.067,.052,.040];zf=PI(yy,zz)
yb=px(440,400,360,320,270,220,170,130,100,80,68,62);zb=PI(yb,[-.085,-.100,-.113,-.125,-.135,-.140,-.1385,-.131,-.116,-.094,-.075,-.062])
CZ=-.008;EXP=2.75
CC=np.array([0,1.205,-.012])
def g(P_):
    y=P_[:,1];yc=np.clip(y,ys[0],ys[-1]-1e-5);a=wid(yc);z=P_[:,2]-CZ;f=np.where(z>0,zf(np.clip(y,yy[0],yy[-1]))-CZ,CZ-zb(np.clip(y,yb[0],yb[-1])))
    return np.where((y>=ys[-1])|(y<ys[0]),9,np.abs(P_[:,0]/np.maximum(a,1e-4))**EXP+np.abs(z/np.maximum(f,1e-4))**EXP-1)
def box(V):
    u=V-CC;l=np.linalg.norm(u,axis=1);u=u/l[:,None];lo=np.full(len(V),.02);hi=np.full(len(V),.30)
    for _ in range(26):
        m=(lo+hi)/2;q=g(CC+u*m[:,None])>0;hi=np.where(q,m,hi);lo=np.where(q,lo,m)
    return CC+u*lo[:,None]
HS=smooth(V,30);T=box(HS)
# plain places take the box; eyes, nose, mouth and ears ride along
def near(p,r):return 1-ss(r*.75,r*1.25,np.linalg.norm((V-np.array(p))*np.array([1,1,.6]),axis=1))
def ell(c,rx,ry):
    c=np.array(c);d=V-c;return np.where(V[:,2]>.04,1-ss(.72,1.28,np.sqrt((d[:,0]/rx)**2+(d[:,1]/ry)**2)),0)
ears=np.maximum.reduce([((X[:,0]*x>.0705)&(X[:,1]>1.521)&(X[:,1]<1.587)&(X[:,2]<.054)&(X[:,2]>.010)).astype(float) for x in (1,-1)])
fe=np.maximum.reduce([ell(P(440,308,0),.0265,.019),ell(P(440,275,0),.0165,.038),ell(P(440,356,0),.030,.0155)]+[ell([x*EYE[0],EYE[1]+.001,0],.033,.0285) for x in(1,-1)])
feat=np.maximum(fe,ears);T=smooth(T,40,.5,(he>.5).astype(float))
D=(T-HS);plain=(he>.5)&(feat<.5)
# harmonic fill of the way to go over the features, softened everywhere
D[~plain]=0;act=he>.02
M_=np.where(plain,1.,0.);Dn=D.copy()
free=act&~plain
fi=np.where(free)[0];L_=(identity(N)-AV).tocsr();rhs=-(L_[fi]@np.where(free[:,None],0,Dn));Dn[fi]=spsolve(L_[fi][:,fi].tocsc(),rhs)
Dn=smooth(Dn*he[:,None],25);fk=smooth(feat[:,None],6)[:,0];bx=smooth(box(V),8);hk=ss(.6,1,he);V=(V+Dn)*(1-hk*(1-fk))[:,None]+bx*(hk*(1-fk))[:,None]
an=ss(.235,.19,V[:,1])*ss(.085,.11,V[:,1]);V=smooth(V,60,.5,an)
np.savez('/tmp/w/new/ears.npz',ears=ears)
# symmetric: the sculpt is, the two halves are matched once and averaged
np.savez('/tmp/w/new/bb.npz',V2=V,V0=V[:len(S[0])]);print(V.min(0),V.max(0))
n=normals(V)
for x_ in (1,-1):
    f_=(V[:,2]>0)&(n[:,2]>0);p=np.array([x_*.124,.874]);dd=np.hypot(V[:,0]-p[0],V[:,1]-p[1]);V+=n*((.0016*np.exp(-(dd/.0105)**4)+.0034*np.exp(-(dd/.0042)**3))*f_)[:,None]
n=normals(V);np.savez('/tmp/w/new/bb.npz',V2=V,V0=V[:len(S[0])],N2=n,W2=Ws/Ws.sum(1)[:,None])
for y in (1.0,1.015,1.03,1.045,1.06,1.07):
    q=V[(abs(V[:,1]-y)<.004)&(w_of('spine004','spine003','spine005')>.3)&(np.abs(V[:,0])<.14)];print(y,q.min(0).round(3),q.max(0).round(3),len(q))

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
# ---- the head's own shape: a rounded box, as in the picture
X=V0;yj=np.where(X[:,2]<.02,1.512+.0*X[:,2],1.512-(X[:,2]-.02)*.62);he=ss(-.016,.010,X[:,1]-yj)*ss(.3,.8,hw)   # source height: below the jaw is neck
px=lambda *a:[(1640-v)*S_PX for v in a]
ys,a_=zip(*sorted(zip(px(430,424,415,400,380,350,300,250,190,140,110,90,75,66,62),np.array([90,104,120,136,147,154,157,157.5,155,146,134,118,97,62,10])*S_PX)))
wid=PI(ys,a_)
zf=PI(px(440,424,412,395,370,330,280,230,180,140,110,90,75,66,62)[::1],np.array([.055,.080,.104,.1175,.123,.1235,.122,.1205,.119,.1135,.102,.085,.064,.038,.002]))if False else None
yy=px(440,424,412,395,370,330,280,230,180,140,110,90,75,66,62);zz=[.060,.084,.106,.119,.1245,.1255,.1235,.1215,.1195,.1135,.102,.086,.066,.040,.002];zf=PI(yy,zz)
yb=px(440,400,360,320,270,220,170,130,100,80,68,62);zb=PI(yb,[-.085,-.100,-.113,-.125,-.135,-.140,-.1385,-.131,-.116,-.094,-.06,-.01])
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
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
n0=normals(V0);zface=lambda V:box_z(V[:,0],V[:,1])
def box_z(x,y):
    y=np.clip(y,ys[0],ys[-1]-1e-5);a=wid(y);return CZ+(zf(np.clip(y,yy[0],yy[-1]))-CZ)*np.maximum(1-np.abs(np.clip(x/a,-.98,.98))**EXP,0)**(1/EXP)
el=np.linalg.norm(V0[e[:,0]]-V0[e[:,1]],axis=1);GR=coo_matrix((el,(e[:,0],e[:,1])),(N,N)).tocsr();GR=GR.maximum(GR.T)
# ---- mouth: lips as raised, rounded bands on the face, meeting in one line
reg=np.where((hw>.5)&(np.abs(V0[:,0])<.05)&(V0[:,1]>1.47)&(V0[:,1]<1.54)&(V0[:,2]>.05))[0];q=V0[reg];tr=cKDTree(q[:,:2]);hid=np.zeros(N,bool)
for i,nn in zip(reg,tr.query_ball_point(q[:,:2],.0013)):hid[i]=(V0[reg[nn],2]>V0[i,2]+.0035).any()
ym=(1640-355)*S_PX;HWM=.0238;ls=1.5022;vis=np.zeros(N,bool);vis[reg]=True;vis&=~hid;upv=V0[:,1]>ls
bx_=np.linspace(-.03,.03,31);gy=[]
for xx in bx_:
    m=vis&(np.abs(V[:,0]-xx)<.0025);m2=np.abs(V[:,1]-ym)<.012;u=V[m&upv&m2,1];l=V[m&~upv&m2,1];gy.append((u.min()+l.max())/2 if len(u) and len(l) else np.nan)
gy=np.array(gy);ok=~np.isnan(gy);gy=np.interp(bx_,bx_[ok],gy[ok]);gy=np.convolve(np.pad(gy,2,'edge'),np.ones(5)/5,'valid')
def lips(x,y):
    u=np.abs(x)/HWM;uc=np.clip(u,0,1);yl=ym-.0032*np.minimum(u,1.3)**2+.0008*np.exp(-(x/.006)**2);hu=.0088*(1-uc**2.3)*(1-.2*np.exp(-(x/.0038)**2))+1e-4;hl=.0108*(1-uc**2.6)+1e-4
    d=y-yl;v=np.clip(d/hu,0,1);w_=np.clip(-d/hl,0,1);in_=ss(1.02,.86,u)
    h=in_*(.0042*np.sin(np.pi*v**.62)**.9*(d>0)+.0052*np.sin(np.pi*w_**.68)**.9*(d<=0))
    h-=.0042*np.exp(-(d/.00125)**2)*ss(1.14,.95,u)+.0012*np.exp(-((u-1.03)/.10)**2-(d/.004)**2)
    h+=.0016*np.exp(-(x/.020)**2-((y-ym-.002)/.013)**2)-.0020*np.exp(-(x/.013)**2-((y-ym+.0165)/.0042)**2)-.0011*np.exp(-(x/.0032)**2)*ss(.0075,.011,y-ym)*ss(.024,.018,y-ym)
    return h,yl,(d<hu)&(d>-hl)&(u<1)
rM=np.sqrt((V[:,0]/.036)**2+((V[:,1]-ym)/np.where(V[:,1]>ym,.0205,.027))**2);wM=(1-ss(.72,1.0,rM))*(V[:,2]>.05)*(hw>.5)
ny=ym-.0032*(V[:,0]/HWM)**2*(np.abs(V[:,0])<HWM*1.3)+(V[:,1]-np.interp(V[:,0],bx_,gy));y2=V[:,1]+(ny-V[:,1])*np.exp(-((V[:,1]-ym)/.014)**2)*ss(.040,.026,np.abs(V[:,0]))
y2=np.where(vis&upv,np.maximum(y2,lips(V[:,0],y2)[1]+2e-4),np.where(vis,np.minimum(y2,lips(V[:,0],y2)[1]-2e-4),y2))
h,yl,LIP=lips(V[:,0],y2);zt=box_z(V[:,0],y2)+h;zt=np.where(hid,np.minimum(V[:,2],box_z(V[:,0],y2)-.0065),zt);yt=np.where(hid&(wM>.5),yl,y2)
V[:,1]+=(yt-V[:,1])*wM;V[:,2]+=(zt-V[:,2])*wM
# ---- eyes: lids with a thickness round the eyeball, a fold above, and a soft hollow round them
se=np.array([.0329,1.5737,.1218]);fc=np.array([.03496,1.5735]);BAG=np.zeros(N,bool);LIDE=np.zeros(N)
for x in (1,-1):
    sgn=np.array([x,1,1]);q=V0*sgn-se;l=np.linalg.norm(q,axis=1);core=(l<.0155)&(((n0*sgn)*q).sum(1)/np.maximum(l,1e-6)<-.45)&(hw>.5);BAG|=core
    g_=dijkstra(GR,indices=np.where(core)[0],min_only=True,limit=.045);far=~np.isfinite(g_);g_=np.where(far,.045,g_);d_=V0[:,:2]*np.array([x,1])-fc;st=1+1.25*(1-ss(.002,.022,g_));ph=np.arctan2(d_[:,1]*st,d_[:,0]);K_=1.95
    t_=(g_-.0006)*K_;cs,sn=np.cos(ph),np.sin(ph);R_=1/((np.abs(cs/.0248)**2.1+np.abs(sn/np.where(sn>0,.0199,.0196))**2.1)**(1/2.1))+.0022*np.exp(-((np.abs(ph)-np.pi+.15)/.20)**2)
    RIM=.0034;rho=R_+np.maximum(t_-RIM,0)*(1-.0*t_);X_=x*(EYE[0]+rho*cs);Y_=EYE[1]+rho*sn
    lo_=np.sqrt(np.maximum((ER+.0004)**2-rho**2,1e-8));hi_=np.sqrt(np.maximum((ER+.0038)**2-rho**2,0))
    rk=np.clip(t_/RIM,0,1);zl=EYE[2]+np.where(t_<RIM,lo_+(hi_-lo_)*np.sin(rk*np.pi/2),hi_)
    ups=ss(-.15,.35,sn);zf_=box_z(X_,Y_)-.0030*np.exp(-((rho-.033)/.008)**2)*(1+.5*ups)
    kk=.0035;dd=zl-zf_;zs=zf_+.5*(dd+np.sqrt(dd*dd+kk*kk))-.0004
    off=rho-R_;zs-=ups*.0024*np.exp(-((off-.0088)/.0013)**2)+(1-ups)*.0009*np.exp(-((off-.0068)/.0018)**2);zs+=ups*.0012*np.exp(-((off-.0118)/.0022)**2)
    near_=(hw>.5)&(V[:,0]*x>0)&(V[:,2]>.05)&~far;wE=np.where(near_,1-ss(.036,.050,rho),0)
    T_=np.stack([X_,Y_,zs],1);c=EYE*sgn;q2=V-c;l2=np.linalg.norm(q2,axis=1);inb=core|(near_&(t_<0))
    T_[inb]=c+(np.stack([x*R_*cs*.9,R_*sn*.9,lo_],1)[inb]/np.linalg.norm(np.stack([R_*cs*.9,R_*sn*.9,lo_],1)[inb],axis=1)[:,None])*(ER*.95-np.minimum(.010,np.maximum(0,.004-g_[inb])*0+l[inb]*0))[:,None]
    deep=core&(g_<=0);cd=dijkstra(GR,indices=np.where(~core)[0],min_only=True,limit=.03);cd=np.where(np.isfinite(cd),cd,.03);T_[deep]-=np.stack([(T_[deep,0]-c[0])*.5,(T_[deep,1]-c[1])*.5,np.full(deep.sum(),0)],1)*np.minimum(cd[deep]/.008,1)[:,None];T_[deep,2]-=np.minimum(cd[deep]*3,.03)
    V=V+(T_-V)*np.where(inb,1,wE)[:,None]
np.savez('/tmp/w/new/marks.npz',LIP=LIP&(wM>.3)&~hid,hid=hid,BAG=BAG,he=he)
# symmetric: the sculpt is, the two halves are matched once and averaged
np.savez('/tmp/w/new/b1.npz',V2=V,V0=V[:len(S[0])]);print(V.min(0),V.max(0))

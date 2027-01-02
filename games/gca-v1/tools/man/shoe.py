# low-top sneaker as a distance field in the foot's own space (s out, u up, f forward): upper, tongue, sole, sock; laces as flat cords
import bpy,numpy as np,sys,time
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import PchipInterpolator as PI
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from warp import NAMES,AN
from mesh import *;from rem import *
t0=time.time();b=np.load('bb.npz');V=b['V2'];F=np.array([.5721,0,.8202]);O=np.array([.8202,0,-.5721]);Og=np.array([AN[0],0,AN[2]])
m=(V[:,0]>.05)&(V[:,1]<.26);q=V[m]-Og;L=np.c_[q@O,q[:,1],q@F];nq=b['N2'][m];LN_=np.c_[nq@O,nq[:,1],nq@F]
H=.0016;lo=np.array([-.085,-.012,-.100]);hi=np.array([.105,.235,.245]);n=np.ceil((hi-lo)/H).astype(int);S_,U_,F_=[lo[i]+H*np.arange(n[i]) for i in range(3)]
s,u,f=np.meshgrid(S_,U_,F_,indexing='ij');s=s.astype(np.float32);u=u.astype(np.float32);f=f.astype(np.float32)
ss=lambda a,b_,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b_-a),0,1))
def smin(a,b_,k):h=np.clip(.5+.5*(b_-a)/k,0,1);return b_+(a-b_)*h-k*h*(1-h)
def smax(a,b_,k):return -smin(-a,-b_,k)
# outline seen from above: half width and centre line for every place along the foot
fk=[-.070,-.066,-.056,-.040,-.010,.030,.070,.110,.140,.165,.185,.200,.210,.2145];wk=[.004,.017,.029,.0375,.0425,.0435,.0510,.0620,.0650,.0630,.0560,.0440,.0270,.004]
ck=[.011,.011,.011,.011,.0125,.0135,.0135,.0125,.0105,.0070,.0030,-.0005,-.003,-.004]
wf=PI(fk,wk);cf=PI(fk,ck);fc=np.clip(F_,fk[0]+1e-4,fk[-1]-1e-4);HW=wf(fc);CE=cf(fc)
# flat distance to the outline
th=np.linspace(fk[0],fk[-1],500);ol=np.r_[np.c_[cf(th)+wf(th),th],np.c_[cf(th)-wf(th),th][::-1]];g2=np.stack(np.meshgrid(S_,F_,indexing='ij'),-1).reshape(-1,2);d2=cKDTree(ol).query(g2)[0];ins=(np.abs(g2[:,0]-np.interp(g2[:,1],F_,CE))<np.interp(g2[:,1],F_,HW))&(g2[:,1]>fk[0])&(g2[:,1]<fk[-1]);d2=np.where(ins,-d2,d2).reshape(len(S_),len(F_));d2=gaussian_filter(d2,1.2)[:,None,:].astype(np.float32)
# sole: a thick white cup, a little wider than the upper, rounded at top and bottom, lifted at the toe
lift=.010*ss(.14,.215,f)**1.5+.003*ss(-.045,-.07,f);top=.0350+.0055*ss(.02,-.06,f)+.0035*ss(.14,.21,f);uu=u-lift*ss(.03,.0,u);bot=-.0062+lift*.8
du=np.maximum(uu-top,bot-uu);r_=.0065;a=np.maximum(d2-.0055+r_+.0015*ss(.02,.0,u),-1);c_=du+r_;SO=np.sqrt(np.maximum(a,0)**2+np.maximum(c_,0)**2)+np.minimum(np.maximum(a,c_),0)-r_
SO=SO+.0011*np.exp(-((uu-(top-.0098))/.0011)**2)                       # the line round the sole
# upper: full round toe, rising to the instep, hugging the heel
tk=[-.072,-.050,-.02,.02,.05,.075,.10,.13,.155,.175,.192,.205,.214];hk=[.128,.150,.160,.168,.146,.126,.108,.0905,.0810,.0740,.0655,.0550,.0430];TP=PI(tk,hk)(np.clip(F_,tk[0],tk[-1]))
rl=np.clip((u-.022)/np.maximum(TP[None,None,:]-.022,.01),0,None);ta=np.interp(F_,[-.07,-.02,.05,.10,.15,.21],[.10,.16,.34,.30,.16,.06])   # leans in towards the top
pw=2.35;nrm=((np.abs(s-CE)/np.maximum(HW*(1),.003))**pw);inn=d2+.0015+ .0
W_=HW[None,None,:]*(1-ta[None,None,:]*ss(.25,1.,rl)*.9);e_=((np.abs(s-CE[None,None,:])/np.maximum(W_,.003))**2.5+rl**3.0)**(1/2.7)
R0=np.sqrt((s-CE[None,None,:])**2+(u-.03)**2)+1e-5;UP=np.maximum(R0*(1-1/np.maximum(e_,.05)),d2+.001*0);UP=gaussian_filter(np.clip(UP,-.03,.05),1.6)
UP=smax(UP,d2+.0008+.016*ss(.05,.150,u)*ss(.03,-.03,f),.004);UP=np.maximum(UP,.018-u)
# the leg, for the collar
lg=cKDTree(L);mk=(u>.045)&(u<.215)&(f<.13);qq=np.stack([s[mk],u[mk],f[mk]],1);dd,ii=lg.query(qq,k=5);w=1/(dd+2e-3)**2;w/=w.sum(1)[:,None];sd=(((qq[:,None]-L[ii])*LN_[ii]).sum(2)*w).sum(1);LEG=np.full(s.shape,.05,np.float32);LEG[mk]=sd;LEG=gaussian_filter(LEG,2.)
ang=np.arctan2(s-.006,f+.006)   # 0 = front
cl=.1180+.018*np.cos(ang)**2*(np.cos(ang)<0)+.010*ss(1.0,.55,np.abs(ang))*1.0                # height of the collar: low at the sides, up at the heel and eyelets
pad=.0085+.0030*ss(.045,.012,np.abs(u-cl+.012));COL=LEG-pad*ss(.06,.10,u);COL=np.maximum(COL,f-.060);UPc=smin(UP,COL,.018)
UPc=np.maximum(UPc,.018-u);UPc=smax(UPc,np.minimum(-(LEG-.0030),(u-(cl-.036))),.002)
UPc=smax(UPc,u-cl,.0055)
# throat: an opening over the instep with the tongue in it
tc=.0125;thw=np.interp(F_,[-.02,.03,.075,.118,.126],[.0240,.0230,.0200,.0165,.001])[None,None,:]
thr=np.maximum(np.abs(s-tc)-thw,np.maximum(f-.124,-(f+.005)));thr=np.maximum(thr,.070-u)
# tongue: sits on the instep, sticks up in front of the leg
TG=np.maximum(np.abs(LEG-.0065)-.0042,np.maximum(np.abs(s-tc)-.030+.006*ss(.165,.190,u),np.maximum(u-.187+((s-tc)/.055)**2*.02,-(f-.000))));TG=gaussian_filter(TG,1.2)
TG2=np.maximum(UP+.0026,np.maximum(np.abs(s-tc)-.032,np.maximum(f-.135,.055-u)));TG=smin(TG,TG2,.010)
TG=np.where(u>.05,TG,.05)
UPo=smax(UPc,-thr,.0022)
# eyelet strips: a second layer of leather beside the opening and a toe piece
SK=np.maximum(np.abs(LEG-.0016)-.0014,np.maximum(u-.152,.085-u))
BODY=np.minimum(np.minimum(UPo,TG),SO);ALL=np.minimum(BODY,SK)
ALL[0]=ALL[-1]=.02;ALL[:,0]=.02;ALL[:,:,0]=ALL[:,:,-1]=.02;ALL[:,-1]=.02
v,T,_,_=marching_cubes(ALL,0,spacing=(H,)*3);co=(v/H).T;v=v+lo;T=T[:,::-1]
g=lambda A:map_coordinates(A.astype(np.float32),co,order=1)
part=np.argmin(np.stack([g(UPo),g(TG),g(SO),g(SK)],1),1)   # 0 upper 1 tongue 2 sole 3 sock
if np.sum(np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])*v[T[:,0]])<0:T=T[:,::-1]
# what can't be seen goes: the inside of the shoe under the sock
c=comps(T,len(v));big=np.bincount(c).argmax();print('mc',len(T),np.sort(np.bincount(c))[-4:],time.time()-t0)
legv=g(LEG);keep=~((legv<.0012)&(v[:,1]>.03)&(v[:,1]<.16)&(part!=2))
nr=vnormals(v,T)
# laces
TOPS=np.minimum(UPo,TG);top_=np.full((len(S_),len(F_)),np.nan)
iu=np.argmax((TOPS[:,::-1]<0),axis=1);anyh=(TOPS<0).any(1);top_=np.where(anyh,U_[::-1][iu],np.nan)
E0=[(-.0235,.1100),(-.0255,.0900),(-.0275,.0700),(-.0290,.0500),(-.0300,.0310)]   # eyelets from toe to ankle: side offset, forward
from scipy.interpolate import RegularGridInterpolator as RG
gr=np.gradient(TOPS,H);rt=RG((S_,U_,F_),TOPS,bounds_error=False,fill_value=.05);rg=[RG((S_,U_,F_),x,bounds_error=False,fill_value=0) for x in gr]
def onto(P,off):
    for _ in range(14):
        d=rt(P)-off;G=np.stack([x(P) for x in rg],1);G/=np.linalg.norm(G,axis=1)[:,None]+1e-6;P=P-G*d[:,None]*.8
    return P,G
def eyelet(i,sd):
    o,f0=E0[i];P=np.array([[tc+sd*-o,float(np.interp(f0,F_,TP)),f0]]);return onto(P,.0)[0][0]
cords=[]
def cord(A,B,lift_,r=(.0046,.0016),n=9):
    t=np.linspace(0,1,n);P=A+(B-A)*t[:,None];P,G=onto(P,.0028);P=P+G*(lift_*np.sin(np.pi*t)**.7)[:,None];P[0]=A-G[0]*.002;P[-1]=B-G[-1]*.002
    for _ in range(2):P[1:-1]=.5*P[1:-1]+.25*(P[2:]+P[:-2])
    tt=np.gradient(P,axis=0);tt/=np.linalg.norm(tt,axis=1)[:,None];N=G-(G*tt).sum(1)[:,None]*tt;N/=np.linalg.norm(N,axis=1)[:,None];Bn=np.cross(tt,N);a=np.linspace(0,2*np.pi,7)[:-1];rx=np.r_[.75,np.ones(n-2),.75]
    V_=(P[:,None]+Bn[:,None]*(np.cos(a)*r[0])[None,:,None]*rx[:,None,None]+N[:,None]*(np.sign(np.sin(a))*np.abs(np.sin(a))**.8*r[1])[None,:,None]).reshape(-1,3);k=6;T_=[]
    for i in range(n-1):
        for j in range(k):a0,a1,b0,b1=i*k+j,i*k+(j+1)%k,(i+1)*k+j,(i+1)*k+(j+1)%k;T_+=[(a0,a1,b1),(a0,b1,b0)]
    T_=np.array(T_);fn_=np.cross(V_[T_[:,1]]-V_[T_[:,0]],V_[T_[:,2]]-V_[T_[:,0]]);T_=T_ if np.mean(((V_[T_[:,0]]-np.repeat(P,k,0)[T_[:,0]])*fn_).sum(1))>0 else T_[:,::-1];print('cord',(np.mean(((V_[T_[:,0]]-np.repeat(P,k,0)[T_[:,0]])*fn_).sum(1))>0));L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];cords.append((V_,np.array(T_),np.c_[np.repeat(L_,k),np.tile(np.cos(a)*r[0],n)]))
for i in range(4):cord(eyelet(i,-1),eyelet(i+1,1),.0010);cord(eyelet(i,1),eyelet(i+1,-1),.0026)
cord(eyelet(0,-1),eyelet(0,1),.0022);cord(eyelet(4,-1),eyelet(4,1),.0046);cord(eyelet(2,-1),eyelet(2,1),.0046)
eyes=np.array([eyelet(i,k) for i in range(5) for k in(-1,1)])
np.savez('shoe_hi.npz',leg=0,v=v,T=T,n=nr,part=part,keep=keep,eyes=eyes,cV=np.concatenate([c[0] for c in cords]),cT=np.concatenate([c[1]+sum(len(k[0]) for k in cords[:i]) for i,c in enumerate(cords)]),cU=np.concatenate([c[2] for c in cords]),F=F,O=O,Og=Og,legd=legv,d2=map_coordinates(np.repeat(d2,1,1)[:,0,:],co[[0,2]],order=1),thr=g(thr))
print('hi',len(v),len(T),'cords',len(cords),time.time()-t0)

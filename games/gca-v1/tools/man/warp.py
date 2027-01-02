import numpy as np,json
from scipy.spatial.distance import cdist
from scipy.interpolate import PchipInterpolator as PI
from sk import *
d=np.load('/tmp/w/new/src.npz');w=np.load('/tmp/w/new/w.npz');NAMES=[str(n) for n in w['names']];J=json.load(open('/tmp/w/new/j.json'))['J']
G=lambda V:np.stack([V[:,0],V[:,2],-V[:,1]],1)
S=[G(d['V%d'%k]) for k in (0,1,2)];W=[w['W%d'%k] for k in (0,1,2)]
S_PX=.000863
def P(px,py,z):return [(px-440)*S_PX,(1640-py)*S_PX,z]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- head: landmarks on the sculpt and where they belong in the owner's picture
V1=S[1]
def fr(px,py):
    x=(px-350)*.3/700;y=1.57+(350-py)*.3/700;m=np.hypot(V1[:,0]-x,V1[:,1]-y)<.0045;q=V1[m];i=q[:,2].argmax();return [x,y,q[i,2]]
def sd(z,y):
    m=(np.hypot(V1[:,2]-z,V1[:,1]-y)<.006)&(V1[:,0]>.03);q=V1[m];return [q[:,0].max(),y,z]
def bk(x,y):
    m=(np.hypot(V1[:,0]-x,V1[:,1]-y)<.008);q=V1[m];return [x,y,q[:,2].min()]
def tp(x,z):
    m=(np.hypot(V1[:,0]-x,V1[:,2]-z)<.008)&(V1[:,1]>1.55);q=V1[m];return [x,q[:,1].max(),z]
EYE=np.array([(494-440)*S_PX,(1640-243)*S_PX,.0985]);ER=.0300   # the eyeball
def E(px,py,o=.0022):
    p=P(px,py,0);q=(ER+o)**2-(p[0]-EYE[0])**2-(p[1]-EYE[1])**2;return [p[0],p[1],EYE[2]+max(q,0)**.5]
LM=[ # eyes
(fr(402,345),E(465,249)),(fr(461,347),E(525,246)),(fr(430,331),E(493,220)),(fr(430,356),E(493,267)),
(fr(414,335),E(475,229)),(fr(447,335),E(512,227)),(fr(414,353),E(476,262)),(fr(447,354),E(512,261)),(fr(430,322),E(493,211,.005)),(fr(430,370),E(493,279,.006)),
# brows
(fr(392,312),P(470,198,.128)),(fr(430,300),P(505,184,.123)),(fr(470,318),P(540,200,.103)),(fr(350,308),P(440,196,.129)),
# nose
(fr(350,345),P(440,246,.131)),(fr(350,390),P(440,283,.1435)),(fr(350,430),P(440,309,.155)),(fr(388,438),P(461,313,.1345)),(fr(350,453),P(440,327,.1375)),(fr(374,447),P(455,321,.140)),
# mouth
(fr(417,511),P(467,356,.1265)),(fr(350,490),P(440,345,.1385)),(fr(350,504),P(440,353,.1372)),(fr(350,511),P(440,354.5,.1368)),(fr(385,504),P(454,354,.1345)),(fr(385,511),P(454,355,.134)),(fr(350,530),P(440,368,.1365)),(fr(385,492),P(454,347,.136)),(fr(385,528),P(454,366,.134)),
# chin and jaw
(fr(350,552),P(440,378,.131)),(fr(350,588),P(440,402,.131)),([0,1.57+(350-622)*.3/700,.105],P(440,425,.100)),(fr(420,590),P(495,404,.1235)),(fr(440,560),P(525,392,.116)),
([.034,1.452,.07],P(500,425,.075)),([.046,1.468,.045],P(545,420,.04)),([0,1.452,.055],P(440,424,.045)),
(fr(485,540),P(564,395,.07)),(sd(.055,1.50),P(575,385,.035)),(sd(.03,1.50),P(583,378,-.005)),
# cheeks
(fr(440,400),P(512,300,.123)),(fr(430,455),P(500,345,.127)),(fr(470,420),P(560,320,.096)),(sd(.07,1.535),P(590,330,.045)),(sd(.045,1.53),P(593,325,.01)),(fr(486,375),P(566,262,.088)),
# forehead, temples, crown, back
(fr(350,250),P(440,150,.122)),(fr(430,245),P(505,145,.113)),(fr(480,260),P(556,150,.088)),(sd(.09,1.61),P(590,190,.05)),(sd(.05,1.615),P(595,185,.0)),
(fr(350,160),P(440,95,.095)),(fr(440,165),P(520,95,.082)),(sd(.05,1.66),P(566,105,-.0)),(tp(0,.05),P(440,66,.0)),(tp(.05,.045),P(510,74,-.005)),(tp(0,0),P(440,76,-.07)),(tp(.045,0),P(508,86,-.07)),
(bk(0,1.63),P(440,150,-.138)),(bk(.045,1.62),P(520,160,-.122)),(sd(-.03,1.60),P(575,190,-.09)),(bk(0,1.56),P(440,240,-.147)),(bk(.04,1.55),P(520,250,-.13)),(sd(-.01,1.55),P(590,255,-.065)),
(bk(0,1.50),P(440,345,-.118)),(bk(.035,1.49),P(510,350,-.105)),(sd(.0,1.49),P(576,350,-.06)),
]
def ear():
    m=(V1[:,0]>.073)&(V1[:,1]>1.50)&(V1[:,1]<1.60)&(V1[:,2]<.06);q=V1[m];return q
q=ear();ex,ey0,ey1=q[:,0].max(),q[:,1].min(),q[:,1].max()
q=q[(q[:,1]>1.522)&(q[:,1]<1.586)&(q[:,2]>.012)&(q[:,2]<.053)];ec=np.array([.073,1.554,.035]);et=np.array(P(590,281,-.010))
for p in (q[q[:,1].argmax()],q[q[:,1].argmin()],q[q[:,0].argmax()],q[q[:,2].argmin()],q[q[:,2].argmax()],ec,q[np.argmin(abs(q[:,1]-1.54)-q[:,0])],q[np.argmin(abs(q[:,1]-1.57)-q[:,0])]):
    LM.append((p.tolist(),(et+(p-ec)*np.array([1.45,1.30,1.25])).tolist()))
s=[];t=[]
for a,b in LM:
    s.append(a);t.append(b)
    if abs(a[0])>.004:s.append([-a[0],a[1],a[2]]);t.append([-b[0],b[1],b[2]])
    else:s[-1][0]=0;t[-1][0]=0
s=np.array(s,float);t=np.array(t,float)
def rbf(s,t,lam=1e-4):
    n=len(s);K=cdist(s,s)+lam*np.eye(n)*-1;A=np.zeros((n+4,n+4));A[:n,:n]=K;A[:n,n]=1;A[:n,n+1:]=s;A[n,:n]=1;A[n+1:,:n]=s.T;c=np.linalg.solve(A,np.r_[t,np.zeros((4,3))]);return lambda X:np.concatenate([cdist(X[i:i+20000],s)@c[:n]+c[n]+X[i:i+20000]@c[n+1:] for i in range(0,len(X),20000)])
HEAD=rbf(s,t)
# ---- torso
ymap=PI([.6,.80,.85,.93,.97,1.0145,1.10,1.186,1.27,1.36,1.40,1.43,1.49,1.6],[.33,.495,.545,.635,.69,.741,.798,.852,.895,.975,1.008,1.027,1.072,1.15])
xmap=PI([.3,.55,.69,.741,.80,.85,.9,.96,1.0,1.03,1.2],[1.08,1.06,1.01,1.05,1.04,1.02,1.04,1.16,1.2,1.3,1.5])
zmap=PI([.3,.55,.70,.80,.88,1.0,1.03,1.2],[1.0,1.03,1.02,1.05,1.10,1.12,1.3,1.4])
def torso(V):
    y=ymap(np.clip(V[:,1],.6,1.6));return np.stack([V[:,0]*xmap(np.clip(y,.3,1.2)),y,(V[:,2]-.0)*zmap(np.clip(y,.3,1.2))-.008],1)
# ---- limbs
def frame(a,b,f):
    a,b=np.array(a,float),np.array(b,float);e=b-a;L=np.linalg.norm(e);e/=L;f=np.array(f,float);f-=f@e*e;f/=np.linalg.norm(f);return a,L,np.stack([e,f,np.cross(e,f)],1)
def seg(src,dst,k,kz=None,f=(0,0,1),g=None):
    a,L,R=frame(*src,f);A,M,Q=frame(*dst,g if g is not None else f);x,y=zip(*k);kp=PI(x,y);kq=PI(*zip(*kz)) if kz else kp
    def go(V):
        q=(V-a)@R;t=np.clip(q[:,0]/L,x[0],x[-1]);return A+np.stack([q[:,0]*M/L,q[:,1]*kq(t),q[:,2]*kp(t)],1)@Q.T
    return go
pj=lambda n:(BIND[n+'L'][:3,3]*np.array([1,1,1])+BIND[n+'R'][:3,3]*np.array([-1,1,1]))/2
SH,EL,WR,HI,KN,AN=map(pj,('upper_arm','forearm','hand','thigh','shin','foot'));KN=KN+np.array([-.010,.012,0]);AN=AN+np.array([-.018,0,0]);TO=np.array([.240,.02,.125])
M={}
HK=1.0
M['upper_arm']=seg(J['upper_arm'],(SH,EL),[(-.3,1.12),(0,1.16),(.3,1.2),(.6,1.26),(1,1.32),(1.3,1.32)])
M['forearm']=seg(J['forearm'],(EL,WR),[(-.3,1.32),(0,1.34),(.3,1.44),(.6,1.42),(.85,1.35),(1,1.26),(1.3,1.2)])
ha,hl,hR=frame(*J['hand'],(0,0,1));hQ=np.stack([pj('hand')*0]*3);hQ=frame(WR,WR+(BIND['handL'][:3,1]),BIND['handL'][:3,2])[2]
# the sculpt's hand hangs bent forward a little: keep it in line with the forearm's way of hanging
def hand(V,k=1.2):return WR+((V-ha)@hR*np.array([.97,k,k*1.15]))@hQ.T
M['hand']=hand;FJ={}
fl,fr_=.86,1.5
for n in range(5):
    ks=[i for i in range(4) if 'f%d_%d'%(n,i) in J];A=hand(np.array([J['f%d_%d'%(n,ks[0])][0]]))[0]
    for i in ks:
        a,b=map(np.array,J['f%d_%d'%(n,i)]);B=A+(hand(b[None])[0]-hand(a[None])[0])*fl
        M['f%d_%d'%(n,i)]=seg((a,b),(A,B),[(-.5,fr_),(1.5,fr_)],[(-.5,fr_*.96),(1.5,fr_*.96)],f=(1,0,0),g=hQ@(hR.T@np.array([1,0,0])));FJ['f%d_%d'%(n,i)]=(A,B);A=B
M['thigh']=seg(J['thigh'],(HI,KN),[(-.3,1.05),(0,1.06),(.35,1.12),(.7,1.22),(1,1.36),(1.3,1.42)],[(-.3,1.03),(0,1.03),(.5,1.08),(1,1.25),(1.3,1.3)])
M['shin']=seg(J['shin'],(KN,AN),[(-.3,1.36),(0,1.36),(.3,1.44),(.6,1.45),(1,1.5),(1.3,1.5)],[(-.3,1.25),(0,1.25),(.3,1.34),(1,1.25)])
YA=rot((0,1,0),radians(7))
def foot(V):
    q=V-np.array([.172,.0,-.05]);yy=PI([-.02,0,.03,.085,.2],[-.02,0,.04,.118,.262])(np.clip(q[:,1],-.02,.2));return np.stack([q[:,0]*1.28,q[:,1]*0,q[:,2]*1.02],1)@YA.T+np.array([AN[0],0,AN[2]])+np.stack([yy*0,yy,yy*0],1)
M['foot']=M['toe']=foot
TOR={'spine','spine001','spine002','spine003','shoulder','spine004'}
def warp(V,W):
    out=np.zeros_like(V);flip=np.array([-1,1,1]);T=torso(V);H=HEAD(V)
    for i,n in enumerate(NAMES):
        b=n[:-1] if n[-1] in 'LR' else n;k=W[:,i:i+1]
        if b in TOR:out+=k*T
        elif b=='spine005':out+=k*H
        else:out+=k*(M[b](V) if n[-1]=='L' else M[b](V*flip)*flip)
    return out
if __name__=='__main__':
    import time;t0=time.time()
    O=[warp(S[i],W[i]) for i in (0,1,2)];np.savez('/tmp/w/new/b0.npz',V0=O[0],V1=O[1],V2=O[2]);print(time.time()-t0,O[1].min(0),O[1].max(0))
    for a,b in LM[-4:]:print(np.round(a,3),np.round(b,3))

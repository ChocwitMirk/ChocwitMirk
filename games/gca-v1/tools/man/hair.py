# short hair with a fade, and brows: a sculpted cap with painted strands, small tufts on top of it, a stubble layer on the skin
import bpy,numpy as np,sys,time
from PIL import Image,ImageDraw
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import PchipInterpolator as PI
from mesh import *;from rem import *;from paint import noise
from warp import EYE,S_PX
t0=time.time();rng=np.random.default_rng(3);h=np.load('head.npz');hv,hn,hj=h['v'],h['n'],h['jaw'];up=hv[:,1]>1.06;hv,hn,hj=hv[up],hn[up],hj[up];tr=cKDTree(hv)
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));C=np.array([0,1.225,-.012]);Ax=np.array([0,1,-.42]);Ax/=np.linalg.norm(Ax);Fw=np.cross(np.array([1,0,0]),Ax);TM=2.35;PS=.395
def polar(P):
    d=P-C;r=np.linalg.norm(d,axis=1);d=d/r[:,None];th=np.arccos(np.clip(d@Ax,-1,1));ph=np.arctan2(d[:,0],d@Fw);return np.c_[.4+PS*th/TM*np.sin(ph),.4+PS*th/TM*np.cos(ph)],r
def unpolar(uv):
    q=(uv-.4)/PS*TM;th=np.linalg.norm(q,axis=1);ph=np.arctan2(q[:,0],q[:,1]);return Ax*np.cos(th)[:,None]+(np.array([1,0,0])*np.sin(ph)[:,None]+Fw*np.cos(ph)[:,None])*np.sin(th)[:,None]
hd=(hv-C)/np.linalg.norm(hv-C,axis=1)[:,None];td=cKDTree(hd)
def surf(uv):i=td.query(unpolar(uv))[1];return hv[i],hn[i]
zt=PI([1.10,1.16,1.20,1.24,1.27,1.288,1.31],[.022,.036,.058,.081,.096,.105,.125])
def line(P):
    """how far inside the hairline (metres, + = hair)"""
    x,y,z=P.T;ax=np.abs(x);yl=1.2955-.0016*np.cos(ax/.030)+.006*ss(.07,.1,ax)+.0016*(noise(P,120)-.5);a=np.where(z>.0,y-yl,.05);b=zt(np.clip(y,1.10,1.31))-z;k=.010;q=np.clip(.5+.5*(a-b)/k,0,1);h_=b+(a-b)*q+k*q*(1-q);c=(ax-.1075-.49*np.clip(1.287-y,0,None)+.0016*(noise(P,120,3)-.5))*.9;c=np.where(z>.0,c,h_);h_=np.where(z>.0,np.maximum(y-yl,np.where(z<.045,np.maximum(c,b),c)),h_);return h_
def fade(P):
    """0 skin .. 1 full hair, going up the sides and the back"""
    y=P[:,1];z=P[:,2];t=ss(-.02,-.115,z);u=.020*ss(.01,.08,z);return ss(1.196-.088*t+u,1.306-.066*t-u*.6,y+.006*(noise(P,40)-.5))
def notear(P):
    i=tr.query(P)[1];return hj[i]<.0030
def thick(P):
    y=P[:,1];return ss(-.001,.016,line(P))*ss(.66,.98,fade(P))*(.0020+.0088*ss(1.262,1.322,y)*(.85+.5*(noise(P,38)-.5))+.0016*ss(1.24,1.30,y)*(noise(P,95)-.3))
# cap
bpy.ops.wm.read_factory_settings(use_empty=True);f=h['f'];f=f[:,::-1];k=(h['v'][f][:,:,1].min(1)>1.13);Vc,Tc,_=compact(h['v'],f[k],{});me=bpy.data.meshes.new('a');me.from_pydata(Vc.tolist(),[],Tc.tolist());o=bpy.data.objects.new('a',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('d','DECIMATE');m.ratio=40000/len(Tc);e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();Vc=np.array([x.co[:] for x in e.vertices]);Tc=np.array([p.vertices[:] for p in e.polygons])
Vc,Tc=remesh(Vc,Tc,.0095,it=7);i=tr.query(Vc)[1];Vc=Vc+hn[i]*((hv[i]-Vc)*hn[i]).sum(1)[:,None]
def region(c,V,T):v,t,_=clip(V,T,c,{});q=comps(t,len(v));b=np.bincount(q[t[:,0]]);return compact(v,t[b[q[t[:,0]]]>30],{})[:2]
ear=np.where(notear(Vc),1,-1)*.01;cap=region(np.minimum(np.minimum(line(Vc)+.0005,(fade(Vc)-.66)*.05),ear),Vc,Tc);V1,T1=cap;i=tr.query(V1)[1];N1=hn[i];tk=thick(V1);bd=np.unique(np.concatenate([l for l in loops(T1)]));V1=V1+N1*(tk-.0006)[:,None];V1[bd]-=N1[bd]*.0005
st=region(np.minimum(np.minimum(line(Vc)+.004,(fade(Vc)-.015)*.05),ear),Vc,Tc);V2,T2=st;N2=hn[tr.query(V2)[1]];V2=V2+N2*.0007
print('cap',len(T1),'stubble',len(T2),time.time()-t0)
# the picture: thousands of strands, root to tip, along the way the hair grows
SS=4096;SC=PS/TM/.160;Ic=Image.new('L',(SS,SS),40);Ih=Image.new('L',(SS,SS),0);Ia=Image.new('L',(SS,SS),0);dc,dh,da=(ImageDraw.Draw(x) for x in (Ic,Ih,Ia))
def flow(uv,j=.28):
    d=uv-.4;a=np.arctan2(d[:,1],d[:,0]);P3=np.c_[uv*1.0,uv[:,:1]*0];a=a+1.9*(noise(P3,9)-.5)+1.1*(noise(P3,26,5)-.5)+rng.normal(0,j,len(uv));return np.c_[np.cos(a),np.sin(a)]
def strands(uv,L,lo,hi,w,a_=None,wob=.35):
    d=flow(uv);d2=flow(uv,.05);sh=rng.uniform(lo,hi,len(uv));px=uv*SS
    for i in range(len(uv)):
        l=L[i]*SC*SS;p0=px[i];p1=p0+d[i]*l*.5;dd=d[i]*(1-wob)+d2[i]*wob;p2=p1+dd*l*.5;s=sh[i]
        for A,B,q,ww in((p0,p1,.72,w),(p1,p2,1.,max(1,w-1))):
            t=[tuple(A),tuple(B)];dc.line(t,int(s*q),ww);dh.line(t,int(60+s*.7*q),ww)
            if a_ is not None:da.line(t,int(a_[i]),ww)
M=90000;uv=rng.uniform(.01,.79,(M,2));uv=uv[np.linalg.norm(uv-.4,axis=1)<PS*.98];P,_N=surf(uv);li=line(P);fa=fade(P);ne=notear(P)
k=(li>-.0005)&ne&(rng.random(len(P))<ss(.02,.95,fa)**.8*1.0+.02*(fa>.05))&(fa>.015);u_=uv[k];fk=fa[k];lk=li[k]
short=fk<.72;strands(u_[short],.0022+.0035*fk[short],70,150,3,(165+90*ss(.1,.6,fk[short])))
strands(u_[~short],.007+.006*rng.random((~short).sum()),60,235,6,np.full((~short).sum(),255.))
uv=rng.uniform(.05,.75,(26000,2));P,_N=surf(uv);k=(line(P)>.002)&notear(P)&(fade(P)>.75);strands(uv[k],.009+.007*rng.random(k.sum()),85,255,5,np.full(k.sum(),255.))
print('strands',time.time()-t0)
# tufts (right) and brows (below)
def px4(x,y):return (x*SS,y*SS)
CW=.20/4
for c in range(4):
    for j in range(46):
        x0=rng.uniform(.14,.86);b=rng.normal(0,.10);x1=np.clip(.5+(x0-.5)*rng.uniform(.25,1.0)+b,.06,.94);L=rng.uniform(.55,1.);s=rng.uniform(60,255);q=None;n_=6;pts=[px4(.80+CW*(c+x0+(x1-x0)*t**1.6),.785*L*t+.004) for t in np.linspace(0,1,n_)]
        for A,B,t in zip(pts[:-1],pts[1:],np.linspace(0,1,n_-1)):w=int(round(13*(1-t*.8)));v_=int(s*(.55+.45*t));dc.line([A,B],v_,w);dh.line([A,B],int(60+s*.7),w);da.line([A,B],255,w)
# a brow in a flat strip: u from nose to temple, v across
BT=PI([0,.12,.45,.75,1],[.36,.44,.46,.33,.07])   # half thickness along it
for s_ in range(2):
    y0=.80+.10*s_
    for j in range(2600):
        u=rng.beta(1.15,1.25);bt=BT(u);v=rng.uniform(-1,1);an=np.interp(u,[0,.12,.35,1],[1.15,.75,.30,.06])*(.75+.25*rng.random())-(.55*v*ss(.1,.5,u));L=rng.uniform(.035,.065)*(1-.35*u);s=rng.uniform(40,230);x=.02+.95*u;y=.5+v*bt*.92
        pts=[(x+L*t*np.cos(an*(1-.3*t)),y+L*6.0*t*np.sin(an*(1-.5*t))*.9) for t in (0,.5,1)]
        if max(p[0] for p in pts)>.995:continue
        pts=[px4(a*.79,y0+.10*np.clip(b,.02,.98)) for a,b in pts];ln=max(3,int(9*(1-.3*u)))
        for A,B,w,q in zip(pts[:-1],pts[1:],(ln,max(2,ln-4)),(.75,1)):dc.line([A,B],int(s*q),w);dh.line([A,B],int(60+s*.7),w);da.line([A,B],255,w)
S2=2048;ds=lambda I:np.asarray(I.resize((S2,S2),Image.LANCZOS)).astype(float)/255;c,hh,al=ds(Ic),ds(Ih),ds(Ia)
uvg=np.stack(np.meshgrid((np.arange(512)+.5)/512,(np.arange(512)+.5)/512),-1).reshape(-1,2);P,_N=surf(uvg);under=(ss(-.001,.004,line(P))*ss(.03,.85,fade(P))*.80*notear(P)).reshape(512,512);under=np.asarray(Image.fromarray((under*255).astype(np.uint8)).resize((S2,S2),Image.BICUBIC)).astype(float)/255;yy,xx=np.mgrid[0:S2,0:S2];cz=(xx<S2*.795)&(yy<S2*.795);al=np.where(cz,1-(1-al)*(1-under),al)
hs=gaussian_filter(hh,.7);gy,gx=np.gradient(hs);k=S2/SC*.00060;k=.0011*S2*SC*1.0;n=np.stack([-gx*k,-gy*k,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=2)[...,None]
# dark places where the strands are low; images are stored top row first with v going down, as the game reads them
bz=(yy>S2*.798)&(xx<S2*.80);bu_=(xx/S2/.79).clip(0,1);bv_=((yy/S2-.80)%.10)/.10;q_=np.abs(bv_-.5)/(.5*BT(bu_)*1.55+1e-3);al=np.where(bz&(bu_>.015)&(bu_<.985),1-(1-al)*(1-.97*ss(1.0,.72,q_)*ss(.985,.93,bu_)*ss(.015,.04,bu_)),al)
lum=(.16+.84*c)*(.55+.45*np.clip(hs*1.3,0,1));Image.fromarray((np.dstack([lum**(1/2.2)]*3+[al])*255).clip(0,255).astype(np.uint8),'RGBA').save('hair_c.webp',quality=84,alpha_quality=80)
n[...,1]*=-1;Image.fromarray(((n*.5+.5)*255).clip(0,255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save('hair_n.webp',quality=86)
Image.fromarray((np.dstack([lum*al]*3)*255).astype(np.uint8)).resize((1000,1000)).save('/tmp/w/shots/z.jpg')
# tufts as small cards that stand up a little from the cap
ta=cKDTree(V1);M=int(sys.argv[1]) if len(sys.argv)>1 else 1300
uv=rng.uniform(.05,.75,(M*8,2));P,N=surf(uv);li=line(P);fa=fade(P);tt=thick(P);k=(li>.0005)&(tt>.0028)&notear(P);idx=np.where(k)[0]
# evenly spread
keep=[];tree=None;pp=P[idx];order=rng.permutation(len(idx));r0=.0054;grid={}
for i in order:
    key=tuple((pp[i]//r0).astype(int));ok=True
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c_ in(-1,0,1):
                for j in grid.get((key[0]+a,key[1]+b,key[2]+c_),()):
                    if np.sum((pp[i]-pp[j])**2)<r0*r0:ok=False
    if ok:grid.setdefault(key,[]).append(i);keep.append(i)
idx=idx[np.array(keep)];uv,P,N,tt,li=uv[idx],P[idx],N[idx],tt[idx],li[idx];fl=flow(uv,.35);Q,_=surf(uv+fl*.012);d=Q-P;d-=(d*N).sum(1)[:,None]*N;d/=np.linalg.norm(d,axis=1)[:,None]+1e-9
n=len(P);L=(.0085+.0075*rng.random(n))*ss(.001,.0095,tt)**.6;edge=ss(.012,.002,li);d=d*(1-.0*edge)[:,None];upk=.42+.45*rng.random(n);D=d+N*upk[:,None];D/=np.linalg.norm(D,axis=1)[:,None];side=np.cross(N,D);side/=np.linalg.norm(side,axis=1)[:,None];ro=rng.normal(0,.45,n);side=side*np.cos(ro)[:,None]+np.cross(D,side)*np.sin(ro)[:,None];w=.0036+.0016*rng.random(n);B=P+N*(tt*.72)[:,None]-D*.002
mid=B+D*(L*.55)[:,None];tip=mid+(D*.8+d*.5)*(L*.5)[:,None];cv=np.stack([B-side*w[:,None],B+side*w[:,None],mid-side*w[:,None]*.95,mid+side*w[:,None]*.95,tip-side*w[:,None]*.7,tip+side*w[:,None]*.7],1);cn=np.repeat((N*.8+D*.35)[:,None],6,1);cn/=np.linalg.norm(cn,axis=2)[:,:,None]
c=rng.integers(0,4,n);x0=.80+CW*(c+.04);x1=.80+CW*(c+.96);cu=np.stack([np.c_[x,np.full(n,y)] for x,y in((x0,.004),(x1,.004),(x0,.42),(x1,.42),(x0,.788),(x1,.788))],1)
ct=np.array([(0,1,3),(0,3,2),(2,3,5),(2,5,4)]);ct=(ct[None]+np.arange(n)[:,None,None]*6).reshape(-1,3);print('tufts',n,len(ct),time.time()-t0)
# brows: a lens of hair that follows the face; picture points (in the 931 x 1690 reference)
q=lambda x,y:((216+x*.6747-440)*S_PX,(1640-(30+y*.6747))*S_PX)
IN=np.array([(371,250),(392,242),(419,232),(440,229),(461,239),(478,258)],float);HT=np.array([9.5,11.0,10.5,8.8,5.8,1.6])*.92
c_=np.array([q(*p) for p in IN]);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c_,axis=0),axis=1))];t/=t[-1];nu,nw=19,7;uu=np.linspace(0,1,nu);cx,cy=PI(t,c_[:,0])(uu),PI(t,c_[:,1])(uu);ht=PI(t,HT*.6747*S_PX)(uu);tx,ty=np.gradient(cx),np.gradient(cy);ln=np.hypot(tx,ty);tx/=ln;ty/=ln
BV=[];BU=[];BT_=[];BN=[]
fm=(hv[:,2]>.06)&(hv[:,1]>1.18);f2=cKDTree(hv[fm][:,:2])
for sgn in(1,-1):
    o_=len(BV)*nu*nw;ww=np.linspace(-1.35,1.35,nw);X=cx[:,None]-ty[:,None]*ww*ht[:,None];Y=cy[:,None]+tx[:,None]*ww*ht[:,None];pq=np.c_[sgn*X.ravel(),Y.ravel()];j=f2.query(pq)[1];p=np.c_[pq,hv[fm][j][:,2]];nn=hn[fm][j];lens=(np.sqrt(np.clip(1-(ww/1.35)**2,0,1))[None]*.0017*ss(-.02,.10,uu)[:,None]*(1-.55*uu)[:,None]+.0004).ravel();BV.append(p+nn*lens[:,None]);b=nn+np.c_[-ty[:,None].repeat(nw,1).ravel()*np.tile(ww,nu)*.5*sgn,tx[:,None].repeat(nw,1).ravel()*np.tile(ww,nu)*.5,np.zeros(nu*nw)];BN.append(b/np.linalg.norm(b,axis=1)[:,None])
    g=np.arange(nu*nw).reshape(nu,nw);a,b,c0,d0=g[:-1,:-1].ravel(),g[1:,:-1].ravel(),g[1:,1:].ravel(),g[:-1,1:].ravel();T_=np.r_[np.c_[a,b,c0],np.c_[a,c0,d0]];T_=T_ if sgn>0 else T_[:,::-1];BT_.append(T_+o_)
    BU.append(np.c_[(.005+.985*np.repeat(uu,nw))*.79,.80+.10*(sgn<0)+.10*np.clip(.5+np.tile(ww,nu)*.5/1.35*.98,.01,.99)])
BV,BU,BT_,BN=map(np.concatenate,(BV,BU,BT_,BN));fn=np.cross(BV[BT_[:,1]]-BV[BT_[:,0]],BV[BT_[:,2]]-BV[BT_[:,0]]);print('brow faces out',(fn[:,2]>0).mean())
u1,u2=polar(V1)[0],polar(V2)[0];Nc=vnormals(V1,T1);sm=Nc@np.eye(3)
solid=dict(V=np.r_[V1,cv.reshape(-1,3)],N=np.r_[sm,cn.reshape(-1,3)],T=np.r_[T1,ct+len(V1)],U=np.r_[u1,cu.reshape(-1,2)])
np.savez('f_hair.npz',**{k:v for k,v in solid.items()},sV=V2,sN=N2,sT=T2,sU=u2,bV=BV,bN=BN,bT=BT_,bU=BU);print('done',time.time()-t0)

# the head and neck, sculpted as a distance field: rounded box, neck, nose, lids, lips, the sculpt's ears; meshed finely
import numpy as np,sys,time
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
from warp import *
exec(open('/tmp/w/new/body.py').read().split("# ---- the head's own shape")[1].split("HS=smooth(V,30)")[0].split('\n',1)[1].split("ys,a_=")[1].join(["px=lambda *a:[(1640-v)*S_PX for v in a]\nys,a_=",""]))
t0=time.time();H=float(sys.argv[1]) if len(sys.argv)>1 else .002
lo=np.array([-.172,.955,-.158]);hi=np.array([.172,1.372,.172]);n_=np.ceil((hi-lo)/H).astype(int);X,Y,Z=[lo[i]+H*np.arange(n_[i]) for i in range(3)]
x,y,z=np.meshgrid(X,Y,Z,indexing='ij',sparse=False);x=x.astype(np.float32);y=y.astype(np.float32);z=z.astype(np.float32);ax=np.abs(x)
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def sph(c,r):return np.sqrt((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)-r
def asph(c,r):return np.sqrt((ax-c[0])**2+(y-c[1])**2+(z-c[2])**2)-r
def cap(a,b,ra,rb,px_=None):
    px_=x if px_ is None else px_;a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((px_-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1);return np.sqrt((px_-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
# A: the box
Yc=np.clip(Y,ys[0],ys[-1]-1e-5);aw=wid(Yc);zfr=zf(np.clip(Y,yy[0],yy[-1]))-CZ;zba=CZ-zb(np.clip(Y,yb[0],yb[-1]))
aw=np.maximum(aw,.004)[None,:,None];F_=np.where(z>CZ,np.maximum(zfr,.004)[None,:,None],np.maximum(zba,.004)[None,:,None]);rr=np.sqrt(x**2+(z-CZ)**2)+1e-6
rho=((ax/aw)**EXP+(np.abs(z-CZ)/F_)**EXP)**(1/EXP);A=rr*(1-1/np.maximum(rho,.02));A=np.maximum(A,-.06)
A=np.maximum(A,np.maximum(ys[0]+.004-y,y-ys[-1]));A=gaussian_filter(A,.0042/H).astype(np.float32);j_=Y>1.28;A[:,j_]+=(gaussian_filter(A[:,j_],.012/H,mode='nearest')-A[:,j_])*ss(1.305,1.34,Y[j_])[None,:,None]
def face_h():
    ym=(1640-355)*S_PX;HWM=.0238;u=ax/HWM;uc=np.clip(u,0,1);yl=ym+.0010-.0050*np.minimum(u,1.3)**2+.0008*np.exp(-(x/.006)**2);hu=.0072*(1-uc**2.3)*(1-.2*np.exp(-(x/.0038)**2))+1e-4;hl=.0112*(1-uc**2.6)+1e-4
    d=y-yl;v=np.clip(d/hu,0,1);w_=np.clip(-d/hl,0,1);in_=ss(1.05,.62,u)
    h=in_*(.0042*np.sin(np.pi*v**.9)*(.35+.65*ss(0,.35,v))*(d>0)+.0054*np.sin(np.pi*w_**.9)*(.35+.65*ss(0,.35,w_))*(d<=0))
    h-=.0002*np.exp(-(d/.0016)**2)*ss(1.10,.8,u)+.0014*np.exp(-((u-1.06)/.16)**2-(d/.0045)**2)
    h+=.0026*np.exp(-(x/.024)**2-((y-ym-.000)/.014)**2)-.0022*np.exp(-(x/.014)**2-((y-ym+.0172)/.0045)**2)-.0009*np.exp(-(x/.0034)**2)*ss(.0085,.012,y-ym)*ss(.024,.018,y-ym)
    h+=.0035*np.exp(-(x/.024)**2-((y-(1640-402)*S_PX)/.016)**2)                                         # chin
    h+=.0022*np.exp(-((ax-.052)/.030)**2-((y-(1640-196)*S_PX-.006*(1-((ax-.052)/.03)**2)*0)/.011)**2)      # brow ridge
    h-=.0022*np.exp(-(x/.010)**2-((y-(1640-205)*S_PX)/.02)**2)
    h+=.0030*np.exp(-((ax-.075)/.035)**2-((y-(1640-318)*S_PX)/.028)**2)                                     # cheeks
    return h,(d<hu)&(d>-hl)&(u<1)
h,LP=face_h();D=A-h*ss(.02,.06,z)
# nose
P3=lambda px_,py,zz:np.array([(px_-440)*S_PX,(1640-py)*S_PX,zz])
nose=cap(P3(440,232,.1135),P3(440,285,.1275),.0085,.0100);nose=smin(nose,cap(P3(440,285,.1275),P3(440,308,.1385),.0100,.0125),.006)
nose=smin(nose,asph(P3(454,312,.1275),.0083),.010);nose=smin(nose,cap(P3(440,316,.136),P3(440,324,.124),.0062,.006),.005)
D=smin(D,nose,.0125)
# lids: a shell round the eyeball, cut open, with a fold above
qx,qy=ax-EYE[0],y-EYE[1];ph=np.arctan2(qy,qx);rh=np.sqrt(qx**2+qy**2)+1e-6;cs,sn=qx/rh,qy/rh
R_=1/((np.abs(cs/.0250)**2.15+np.abs(sn/np.where(sn>0,.0178,.0188))**2.15)**(1/2.15))+.0016*np.exp(-((np.abs(ph)-np.pi+.18)/.22)**2)
off=rh-R_;ball=asph(EYE,ER);ups=ss(-.1,.4,sn)
D=D+.0020*np.exp(-((rh-.036)/.009)**2)*ss(.05,.09,z)*(.6+.6*ups)
D=smin(D,np.maximum(ball-.0036,-(ball+.012)),.0055)
g1=np.sqrt((off-.0092)**2*1.0+(ball-.0036-.0004)**2);np.where(ups>0,smax(D,-(g1-.0019+(1-ups)*.004),.0030),D)
g2=np.sqrt((off-.0072)**2+(ball-.0036-.0012)**2);D=np.where(ups<1,smax(D,-(g2-.0001+ups*.004),.0038),D)
opening=np.where(z>EYE[2],np.maximum(off,-(z-EYE[2])),9);D=smax(D,-opening,.0022);D=smax(D,-(ball-.0004),.0008)
# nostrils
nl=np.sqrt(((ax-.0088)/1.15)**2+((y-(1640-324)*S_PX)/.8)**2+((z-.1335)/1.5)**2)-.0034;D=smax(D,-nl,.003)
# ears from the sculpt
b=np.load('/tmp/w/new/bb.npz');ea=np.load('/tmp/w/new/ears.npz')['ears']>.5;V=b['V2'];NN=b['N2'];eL=ea&(V[:,0]>0);ve,ne=V[eL],NN[eL];from scipy.interpolate import RegularGridInterpolator as RG;kp=RG((X,Y,Z),A,bounds_error=False,fill_value=1)(ve)>.0016;ve,ne=ve[kp],ne[kp]
m=(ax>ve[:,0].min()-.008)&(y>ve[:,1].min()-.01)&(y<ve[:,1].max()+.01)&(z>ve[:,2].min()-.01)&(z<ve[:,2].max()+.01);q=np.stack([ax[m],y[m],z[m]],1);dd,ii=cKDTree(ve).query(q,k=4)
w_=1/(dd+1e-5)**2;w_/=w_.sum(1)[:,None];sd_=((q[:,None]-ve[ii])*ne[ii]).sum(2);sd_=(sd_*w_).sum(1);sd_=np.where(dd[:,0]>.0055,np.maximum(np.abs(dd[:,0]),sd_),np.where(sd_>0,np.maximum(sd_,dd[:,0]*.8),sd_));E_=np.full(x.shape,9,np.float32);E_[m]=sd_
D=smin(D,gaussian_filter(np.where(E_>.03,.03,E_),.5),.005)
# neck, and the shoulders it grows out of
nk=np.sqrt((x/1.16)**2+((z+.006)/.98)**2)
tn=np.clip((1.075-y)/.09,0,1);nr=.0775+.010*tn**2;NK=(nk-nr)*1.0;NK=np.maximum(NK,y-1.11);NK=NK-.0030*np.exp(-((ax-.010-.55*np.clip(y-.985,0,1))/.010)**2)*ss(.02,.05,z)*ss(1.05,1.02,y)*ss(.975,.99,y)
Wb=b['W2'];hb=sum(Wb[:,i] for i,nm in enumerate(NAMES) if nm=='spine005');C0=np.array([0,1.06,-.01]);RS=.137
bod=(hb<.75)&(np.linalg.norm(V-C0,axis=1)<.24)&(V[:,1]<1.05);vb,nb_=V[bod],NN[bod]
m=(y<1.07)&(np.sqrt(x**2+(y-C0[1])**2+(z-C0[2])**2)<.165);q=np.stack([x[m],y[m],z[m]],1);dd,ii=cKDTree(vb).query(q,k=6);w_=1/(dd+1e-4)**2;w_/=w_.sum(1)[:,None];BD=np.full(x.shape,.05,np.float32);BD[m]=((q[:,None]-vb[ii])*nb_[ii]).sum(2).__mul__(w_).sum(1);BD=np.maximum(BD,(y-1.045)*1.0)
BD=gaussian_filter(BD,.003/H);out=smin(NK,BD,.02);far=ss(.118,.134,np.sqrt(x**2+(y-C0[1])**2+(z-C0[2])**2));out=np.where(y<1.07,out*(1-far)+BD*far,out)
D=smin(D,out,.007)
D[0]=D[-1]=.02;D[:,:,0]=np.maximum(D[:,:,0],.02)
v,f,_n,_=marching_cubes(D,0,spacing=(H,H,H));v=v+lo;f=f[:,::-1]
# normals of the field
gx=np.gradient(D,H);from scipy.ndimage import map_coordinates
co=((v-lo)/H).T;nn=np.stack([map_coordinates(g,co,order=1) for g in gx],1);nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
# onto the surface once more
dv=map_coordinates(D,co,order=1);v=v-nn*dv[:,None]*0
# keep: everything above the collar, and not the back of the eyeball's hole
keepv=(np.linalg.norm(v-C0,axis=1)<RS)|(v[:,1]>1.055)
for s_ in (1,-1):
    l=np.linalg.norm(v-EYE*np.array([s_,1,1]),axis=1);keepv&=~((l<ER+.0015)&(v[:,2]<EYE[2]+.010))
J_=map_coordinates(A,co,order=1);LV=map_coordinates(LP.astype(np.float32)*(z>.08),co,order=1);np.savez('/tmp/w/new/head.npz',jaw=J_,lip=LV,offe=map_coordinates(np.where(z>EYE[2],off,.05).astype(np.float32),co,order=1),v=v,f=f,n=nn,keep=keepv,C0=C0,RS=RS);print(len(v),len(f),time.time()-t0,v.min(0),v.max(0))

# fine skin detail drawn per pixel, where the sculpt's points are too far apart: belly button, lines between muscles, freckles
import numpy as np;from PIL import Image
P=np.load('/tmp/w/new/pos.npy').astype(float)[::-1];c=np.asarray(Image.open('/tmp/w/new/tex_c.png').convert('RGB')).astype(float)/255;n=np.asarray(Image.open('/tmp/w/new/tex_n.png').convert('RGB')).astype(float)/255*2-1
x,y,z=P[...,0],P[...,1],P[...,2];ax=np.abs(x);ok=(np.abs(P).sum(2)>.01)&(y<1.5)&(y>-.1);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));F=ok&(z>.03)
c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);h=np.zeros(x.shape);dk=np.zeros(x.shape)
g=lambda d,w:np.exp(-(d/w)**2)
# between the chest muscles, and down the stomach
dk+=F*.34*g(x,.0032)*ss(.852,.875,y)*ss(.985,.955,y)+F*.16*g(x,.010)*ss(.85,.88,y)*ss(.985,.94,y);h-=F*.0011*g(x,.0032)*ss(.852,.875,y)*ss(.985,.955,y)
dk+=F*.20*g(x,.0036)*ss(.742,.760,y)*ss(.845,.83,y);h-=F*.0008*g(x,.0036)*ss(.742,.760,y)*ss(.845,.83,y)
bow=.006*np.clip(ax/.07,0,1)**2
for y0,a in((.789,.20),(.7445,.16)):q=F*g(y-y0-bow,.0042)*ss(.094,.070,ax)*ss(.002,.014,ax);dk+=a*q;h-=.0007*q
q=F*g(ax-.100+.10*np.clip(.76-y,0,1),.006)*ss(.71,.74,y)*ss(.84,.81,y);dk+=.10*q
# belly button
r=np.sqrt((x/.0060)**2+((y-.7355)/.0078)**2);q=F*ss(1.15,.45,r);dk+=.72*q;h-=.0030*q;rim=F*g(r-1.45,.35)*(y>.7355-.002);h+=.0009*rim;dk-=.06*rim
c*=(1-np.clip(dk,-.1,.85))[...,None]*np.array([1,1,1])+np.clip(dk,0,.85)[...,None]*np.array([.16,.03,.01])
# freckles and tiny marks: face, shoulders, arms
rg=np.random.default_rng(11);ys,xs=np.where(ok);face=(y>1.08)&(z>.02)&ok;sh=(y>.80)&(y<1.0)&ok&(ax>.12)
H,W=x.shape;yy,xx=np.mgrid[-6:7,-6:7]
def spots(m,k,a,b):
    global c
    py,px=np.where(m);i=rg.integers(0,len(py),k)
    for j in i:
        r_=rg.uniform(a,b);st=rg.uniform(.10,.30);e=np.exp(-((yy**2+xx**2)/r_**2))*st;y0,x0=py[j],px[j]
        if 6<y0<H-7 and 6<x0<W-7:c[y0-6:y0+7,x0-6:x0+7]*=1-e[...,None]*np.array([.45,.75,.85])
spots(face,420,1.0,2.3);spots(sh,260,.9,1.9)
du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);lu=np.linalg.norm(du,axis=2);lv=np.linalg.norm(dv,axis=2);gd=ok&(lu<.003)&(lv<.003)&(lu>1e-5)&(lv>1e-5)
gx=np.where(gd,np.gradient(h,axis=1)/np.maximum(lu,1e-5),0);gy=np.where(gd,np.gradient(h,axis=0)/np.maximum(lv,1e-5),0);n[...,0]-=np.clip(gx,-1,1);n[...,1]+=np.clip(gy,-1,1);n/=np.linalg.norm(n,axis=2)[...,None]+1e-9
s=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055);Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)).save('/tmp/w/new/tex_c2.png');Image.fromarray((np.clip(n*.5+.5,0,1)*255+.5).astype(np.uint8)).save('/tmp/w/new/tex_n2.png')

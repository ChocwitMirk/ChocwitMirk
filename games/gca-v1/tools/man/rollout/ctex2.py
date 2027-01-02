# seams, stitches, hems, pockets and stripes, drawn per pixel where they belong on the body
import numpy as np,sys
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom,distance_transform_edt
from warp import SH,EL,KN,WR
from paint import noise
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));ga=lambda s,w:np.exp(-(s/w)**2)
def seg(px,py,pts):
    d=np.full(px.shape,9.);s=np.zeros(px.shape);L=0
    for (ax,ay),(bx,by) in zip(pts[:-1],pts[1:]):
        l=np.hypot(bx-ax,by-ay);t=np.clip(((px-ax)*(bx-ax)+(py-ay)*(by-ay))/l**2,0,1);q=np.hypot(px-ax-t*(bx-ax),py-ay-t*(by-ay));m=q<d;d=np.where(m,q,d);s=np.where(m,L+t*l,s);L+=l
    return d,s
def curve(p,n=40):
    from scipy.interpolate import PchipInterpolator as PI;p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],n);return list(map(tuple,np.c_[PI(t,p[:,0])(u),PI(t,p[:,1])(u)]))
def paint(G):
    f=np.load('f_%s.npz'%G);P=f['POS'].astype(float);x,y,z=P[...,0],P[...,1],P[...,2];ax=np.abs(x);K=list(f['K']);DK={k:f['DK'][...,i].astype(float) for i,k in enumerate(K)};ok=(np.abs(P).sum(2)>.01)
    h=np.zeros(x.shape);col=np.ones(x.shape+(3,))*.94;own=np.zeros(x.shape);ro=np.full(x.shape,.86);pf=P.reshape(-1,3)
    nz=lambda s,o=0:noise(pf*np.array(s),1,o).reshape(x.shape)
    def groove(d,w=.0011,a=.0007):
        nonlocal h,col;q=ga(d,w);h-=a*q;col*=(1-.20*q)[...,None]
    def stitch(d,s,c=None,ln=.0042,w=.00075,a=.0006):
        nonlocal h,col,own;r=np.abs((s/ln)%1-.5)*2;q=ga(d,w)*ss(.86,.55,r);h+=a*q-.0004*ga(d,w*2.2);e=ga(d,w*2.4)*(1-q);col*=(1-.13*e)[...,None]
        if c is not None:col=col*(1-q[...,None])+np.array(c)*q[...,None];own=np.maximum(own,q)
        else:col=col*(1-.0*q[...,None])+.03*q[...,None]
    def raised(m,a=.0010):
        nonlocal h;h+=a*m
    front=z>-.012;ang=np.arctan2(z+.01,x)*.15
    if G=='boxer':
        dw,dh=DK['waist'],DK['hem'];W=.044;b=ss(W+.0006,W-.0006,dw);raised(b,.0012);h+=b*.00016*np.sin(ang/.0026*2*np.pi)*ss(.002,.005,dw);B,R_=np.array([.055,.17,.56]),np.array([.62,.035,.05]);e=.0006
        c=np.ones(x.shape+(3,))*.93
        for lo_,hi_,k in((.0105,.0200,B),(.0275,.0365,R_)):q=(ss(lo_-e,lo_+e,dw)*ss(hi_+e,hi_-e,dw))[...,None];c=c*(1-q)+k*q
        col=col*(1-b[...,None])+c*b[...,None];own=np.maximum(own,b);groove(dw-W-.0006,.0011,.0011);stitch(dw-W+.0022,ang);stitch(dw-.0022,ang)
        groove(dh-.0215,.0010,.0006);raised(ss(.0222,.0208,dh),.0006);lg=np.arctan2(z-.0,ax-.13)*.09;stitch(dh-.0185,lg);stitch(dh-.0155,lg)
        F=front&(dw>W);C=curve([(.066,.662),(.0645,.625),(.058,.585),(.044,.548),(.024,.523),(0,.512)]);d,s=seg(ax,y,C);d=np.where(F,d,9);groove(d,.0011,.0009);stitch(np.abs(d-.0034),s);stitch(np.abs(d-.0066),s)
        C=curve([(.053,.566),(.063,.53),(.074,.495),(.083,.462)]);d,s=seg(ax,y,C);d=np.where(front&(dh>.0),d,9);groove(d,.0011,.0009);stitch(np.abs(d-.0034),s);ins=seg(ax,y,[(0,.66),(0,.50)])[0];groove(np.where(~front&(dw>W),np.abs(ax),9),.0011,.0010);stitch(np.where(~front&(dw>W),np.abs(ax-.0036),9),y)
        h+=.00025*(nz((70,70,70))-.5)
    if G=='tank':
        dn,ds,dh=DK['neck'],DK['sleeve'],DK['hem']
        for D_ in(dn,ds):W=.0105;b=ss(W+.0005,W-.0005,D_);raised(b,.0012);groove(D_-W-.0006,.0010,.0009);stitch(np.abs(D_-W*.5),y+z,w=.0005)
        groove(dh-.0200,.0010,.0006);raised(ss(.0206,.0194,dh),.0005);stitch(dh-.0172,ang);stitch(dh-.0142,ang);rb=ang/.0026*2*np.pi;h+=.00016*np.sin(rb)*ss(.011,.014,np.minimum(dn,ds));h+=.00018*(nz((80,80,80))-.5)
    if G in('tee','long','hoodie'):
        dn,ds,dh=DK['neck'],DK['sleeve'],DK['hem'];W=.0175;b=ss(W+.0005,W-.0005,dn);raised(b,.0014);h+=b*.00028*np.sin(np.arctan2(z-.01,x)*.11/.0030*2*np.pi)*ss(.0015,.004,dn)*ss(W,W-.003,dn);groove(dn-W-.0006,.0011,.0011);a_=np.arctan2(z-.01,x)*.12;stitch(dn-W-.0042,a_)
        sl=(EL-SH)/np.linalg.norm(EL-SH);al=(ax-SH[0])*sl[0]+(y-SH[1])*sl[1];ap=np.arctan2(z+.01,(ax-SH[0])*sl[1]-(y-SH[1])*sl[0])*.08
        fa=(WR-EL)/np.linalg.norm(WR-EL);apf=np.arctan2(z-(EL[2]+WR[2])/2,(ax-EL[0])*fa[1]-(y-EL[1])*fa[0])*.045
        if G=='long':   # shirt cuffs with a button, a yoke behind and a chest pocket
            W2=.034;b=ss(W2+.0005,W2-.0005,ds);raised(b,.0016);groove(ds-W2-.0006,.0012,.0012);stitch(np.abs(ds-W2+.0036),apf);stitch(np.abs(ds-.0036),apf)
            for i_ in range(1):
                d=np.hypot(ds-W2/2,apf-.045);q=ss(.0058,.0050,d);h+=q*.0018;col=col*(1-q[...,None])+.86*q[...,None];own=np.maximum(own,q);groove(d-.0066,.0009,.0008)
            Yk=.965-.10*np.abs(ax-.02);d=np.where((z<-.012)&(ax<.19),np.abs(y-Yk),9);groove(d,.0012,.0010);stitch(np.where(d<8,np.abs(y-Yk+.0040),9),ax)
            PK=[(.055,.900),(.125,.900),(.125,.835),(.090,.822),(.055,.835),(.055,.900)];F_=(z>-.012)&(x>0);d,s=seg(x,y,PK);ins=(x>.055)&(x<.125)&(y<.900)&(y>np.interp(x,[.055,.09,.125],[.835,.822,.835]));d=np.where(F_,d,9);raised(F_*np.where(ins,ss(0,.0012,d),0),.0014);groove(np.where(ins,9,d),.0013,.0010);stitch(np.where(ins,np.abs(d-.0034),9),s);groove(np.where(ins&F_,np.abs(y-.884),9),.0010,.0006)
        if G=='hoodie':   # ribbed cuffs and hem, a pocket for the hands
            for D_,A_ in((ds,apf),(dh,ang)):W2=.040;b=ss(W2+.0006,W2-.0006,D_);raised(b,.0006);h+=b*.0007*np.sin(A_/.0042*2*np.pi);col*=(1-.10*b*(.5-.5*np.sin(A_/.0042*2*np.pi)))[...,None];groove(D_-W2-.0008,.0016,.0018)
            PK=[(.050,.775),(.098,.715),(.104,.655),(0,.655)];F_=z>-.012;d,s=seg(ax,y,[(0,.775)]+PK[:3]+[(0,.655)]);ins=(y<.775)&(y>.655)&(ax<np.interp(y,[.655,.715,.775],[.104,.098,.050]));d=np.where(F_,d,9);raised(F_*np.where(ins,ss(0,.0020,d),0),.0030);groove(np.where(ins,9,d),.0020,.0018);stitch(np.where(ins,np.abs(d-.0042),9),s);stitch(np.where(ins,np.abs(d-.0075),9),s)
        for D_,A_ in(((ds,ap),(dh,ang)) if G=='tee' else ((dh,ang),) if G=='long' else ()):groove(D_-.0200,.0010,.0006);raised(ss(.0206,.0194,D_),.0005);stitch(D_-.0172,A_);stitch(D_-.0142,A_)
        al=(ax-SH[0]-.016-.10*(y-.90));d=np.where(y>.765,np.abs(al),9);groove(d,.0012,.0011);stitch(np.where(d<8,np.abs(al+.0045),9),y)
        h+=.00022*(nz((80,80,80))-.5)
    if G in('jeans','shorts'):
        O=(.50,.25,.075);dw,dh=DK['waist'],DK['hem'];W=.036;F=front&(dw>W);Bk=~front&(dw>W)
        zc=np.interp(y,[.05,.2,.34,.5,.7],[.03,.012,.005,-.005,-.005]);axc=np.interp(y,[.05,.2,.34,.5],[.196,.19,.163,.13]);outer=ax>axc
        st=nz((420,26,420));col*=(.80+.24*st+.10*nz((900,900,900),5)+.10*nz((9,9,9),9))[...,None]
        fade=.34*ga(np.hypot((ax-.135)/.9,(y-.50)/1.6),.07)*front+.30*ga(np.hypot(ax-.160,(y-.37)),.05)*front+.16*ga(np.hypot(ax-.10,(y-.57)),.06)*(~front);col*=(1+fade)[...,None]
        b=ss(W+.0006,W-.0006,dw);raised(b,.0016);groove(dw-W-.0008,.0012,.0014);stitch(dw-.0042,ang,O);stitch(dw-W+.0042,ang,O)
        HW=.0165 if G=='jeans' else .026;groove(dh-HW,.0010,.0008);raised(ss(HW+.0007,HW-.0007,dh),.0009);stitch(dh-HW+.003,np.arctan2(z-.03,ax-.196)*.08,O)
        d=np.where((y<.645),np.abs(z-zc),9);groove(np.where(outer,d,9),.0013,.0012);groove(np.where(~outer&(y<.50),d,9),.0013,.0012);stitch(np.where(~outer&(y<.50),np.abs(z-zc-.0042),9),y,O)
        C=curve([(.070,.655),(.078,.628),(.100,.606),(.135,.596),(.19,.593)]);d,s=seg(ax,y,C);d=np.where(F,d,9);raised(F*ss(.0012,-.0012,np.where(y>np.interp(ax,[c[0] for c in C],[c[1] for c in C]),d,-d))*0,.001);groove(d,.0015,.0016);s1=np.where(F&(y<np.interp(ax,[c[0] for c in C],[c[1] for c in C])),d,9);stitch(np.abs(s1-.0040),s,O);stitch(np.abs(s1-.0085),s,O)
        groove(np.where(F&(y>.515),np.abs(x),9),.0014,.0016);C=curve([(.030,.655),(.0295,.638),(.024,.617),(.010,.603),(.002,.599)]);d,s=seg(x,y,C);d=np.where(F,d,9);stitch(d,s,O);stitch(np.abs(d-.0045),s,O)
        groove(np.where(Bk&(y>.50),ax,9),.0014,.0016);stitch(np.where(Bk&(y>.50),np.abs(ax-.0042),9),y,O)
        Yk=.618+.20*np.maximum(ax-.0,0);d=np.where(Bk,np.abs(y-Yk),9);groove(d,.0013,.0013);stitch(np.where(Bk,np.abs(y-Yk+.0042),9),ax,O)
        PK=[(.040,.602),(.122,.612),(.124,.545),(.084,.522),(.043,.536),(.040,.602)];d,s=seg(ax,y,PK);ins=(ax>.04)&(ax<.123)&(y<.602+.12*(ax-.04))&(y>np.interp(ax,[.043,.084,.124],[.536,.522,.545]));d=np.where(Bk,d,9);raised(Bk*np.where(ins,ss(0,.0012,d),0),.0016);groove(np.where(ins,9,d),.0014,.0012);stitch(np.where(ins,np.abs(d-.0036),9),s,O)
        # belt loops, button and rivets
        for xx in (.055,.135):
            q=ss(.0068,.0058,np.abs(ax-xx))*ss(W+.006,W+.005,dw)*ss(.0002,.001,dw)*(front if xx<.1 else 1);raised(q,.0022);groove(np.where(dw<W+.005,np.abs(np.abs(ax-xx)-.0066),9),.0010,.0010);stitch(np.where((dw<W+.004),np.abs(np.abs(ax-xx)-.0036),9),y,O)
        for cx,cy,r_,hh in((.0,None,.0085,.0024),(.073,.648,.0032,.0012),(.165,.5965,.0032,.0012)):
            d=np.hypot(ax-cx,dw-.018) if cy is None else np.hypot(ax-cx,y-cy);d=np.where(front,d,9);q=ss(r_,r_*.86,d);h+=q*hh*(1-.35*ga(d,r_*.5));col=col*(1-q[...,None])+np.array([.45,.25,.12])*q[...,None];own=np.maximum(own,q);ro=ro*(1-q)+.32*q;groove(d-r_*1.15,.0011,.0009)
        h+=.00025*(nz((120,60,120))-.5)
    n_=f['NM'].astype(float)*2-1;n_[~ok]=(0,0,1);bad=n_[...,2]<.15;n_[bad]=(0,0,1);du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);lu=np.linalg.norm(du,axis=2);lv=np.linalg.norm(dv,axis=2);gd=(lu<.004)&(lv<.004)&(lu>1e-5)&(lv>1e-5)
    gx=np.where(gd,np.gradient(h,axis=1)/np.maximum(lu,1e-5),0);gy=np.where(gd,np.gradient(h,axis=0)/np.maximum(lv,1e-5),0);n_[...,0]-=np.clip(gx,-1.2,1.2);n_[...,1]-=np.clip(gy,-1.2,1.2);n_/=np.linalg.norm(n_,axis=2)[...,None]
    ao=np.clip(zoom(f['AO'][...,0],2,order=1),0,1)**1.15;ao=np.where(ok,ao,1);col*=(.90+.10*ao)[...,None]
    fill=lambda a:a  # margins already filled by the bake
    sr=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055);im=lambda a:Image.fromarray((np.clip(a,0,1)[::-1]*255+.5).astype(np.uint8))
    im(sr(np.clip(col,0,1))).save('%s_c.webp'%G,quality=86);im(n_*.5+.5).save('%s_n.webp'%G,quality=88);im(np.stack([ao,np.clip(ro,0,1),own],2)).save('%s_orm.webp'%G,quality=84)
    print(G,'texel mm',np.median(lu[gd])*1000)
def shoe():
    f=np.load('f_shoe.npz');P=f['POS'].astype(float);s,u,fw=P[...,0],P[...,1],P[...,2];M=f['MSK'].astype(float);E=f['EXT'].astype(float);ok=np.abs(P).sum(2)>.004;tc=.0125;a=np.abs(s-tc);la=ss(.02,.35,M[...,2]);so,sk=M[...,0]*(1-la),M[...,1]*(1-la);up=np.clip(1-so-sk-la,0,1);thr=E[...,0];tong=ss(.4,.6,E[...,2])*up
    h=np.zeros(s.shape);col=np.ones(s.shape+(3,))*.94;own=np.zeros(s.shape);ro=np.full(s.shape,.50);pf=P.reshape(-1,3);nz=lambda k,o=0:noise(pf*np.array(k),1,o).reshape(s.shape)
    def groove(d,w=.0010,am=.0008,m=up,c=.22):
        nonlocal h,col;q=ga(d,w)*m;h-=am*q;col*=(1-c*q)[...,None]
    def stitch(d,t,m=up,ln=.0040,w=.00065):
        nonlocal h,col;r=np.abs((t/ln)%1-.5)*2;q=ga(d,w)*ss(.88,.6,r)*m;h+=.0005*q-.0005*ga(d,w*2.4)*m;e=ga(d,w*2.4)*(1-q)*m;col*=(1-.30*e)[...,None];col=np.clip(col*(1+.25*q)[...,None],0,1)
    sh=up*(1-tong)
    # eyelet strip beside the opening, and the lines that run from it down to the sole
    st=sh*ss(.062,.070,u)*(fw<.131);h+=.0010*ss(.0192,.0180,thr)*st;groove(thr-.0190,.0010,.0006,st);stitch(thr-.0160,fw+a*.5,st);stitch(thr-.0035,fw+a*.5,st)
    C=curve([(.140,.088),(.128,.072),(.117,.055),(.112,.032)]);d,t=seg(fw,u,C);V=sh*(a>.026);h+=.0009*V*ss(-.0006,.0006,np.interp(u,[c[1] for c in C[::-1]],[c[0] for c in C[::-1]])-fw)*ss(.095,.085,u);groove(d,.0011,.0008,V);stitch(np.abs(d-.0032)*(1)+9*(fw>np.interp(u,[c[1] for c in C[::-1]],[c[0] for c in C[::-1]])),t,V)
    # the line across the toe
    d=np.where(fw>.10,fw-(.158-5.2*np.minimum(a,.05)**2),9);groove(d,.0010,.0006,sh*(a<.048));stitch(d+.0032,s,sh*(a<.048))
    # side panel and heel piece
    C=curve([(-.012,.036),(-.010,.062),(-.004,.090),(.004,.108)]);d,t=seg(fw,u,C);groove(d,.0011,.0008,V);stitch(np.abs(d-.0032),t,V);C=curve([(.006,.110),(.040,.106),(.066,.092),(.080,.068),(.086,.036)]);d,t=seg(fw,u,C);groove(d,.0011,.0008,V);stitch(np.abs(d-.0032),t,V)
    ang=np.arctan2(s-.006,fw+.006);cl=.1290+.014*np.cos(ang)**2*(np.cos(ang)<0)+.010*ss(1.0,.55,np.abs(ang));B=sh*(fw<.03);d=cl-u;groove(d-.0165,.0013,.0009,B);stitch(d-.0195,ang*.05,B);groove(np.where(fw<-.03,a-.0,9),.0010,.0008,sh)
    # tongue edge, sole line, eyelets
    d=np.where(u>.12,.187-((s-tc)/.055)**2*.02-u,9);stitch(np.minimum(np.abs(d-.006),np.abs(np.where(u>.145,.0265-a,9)-.002)),s+u,tong)
    top=.0350+.0055*ss(.02,-.06,fw)+.0035*ss(.14,.21,fw);c=np.ones(s.shape+(3,))*np.array([.90,.895,.885]);c*=(1-.10*ga(u-.0075,.006)*0-.30*ga(np.minimum(np.abs(u-top+.0098-.010*ss(.14,.215,fw)**1.5),.02),.0011))[...,None]
    w=so[...,None];col=col*(1-w)+c*w;own=np.maximum(own,so);ro=ro*(1-so)+.62*so;h+=so*ss(top-.011,top-.013,u)*(.00030*(nz((260,260,260))-.5)+.00022*(nz((520,520,520),3)-.5))
    w=sk[...,None];rb=.5+.5*np.cos(ang*.045/.0030*2*np.pi);col=col*(1-w)+np.array([.115,.085,.085])*(.8+.3*rb)[...,None]*w;own=np.maximum(own,sk);ro=ro*(1-sk)+.92*sk;h+=sk*.0004*rb
    wv=.5+.5*np.cos(E[...,0]/.0021*2*np.pi)*np.cos((E[...,1]-1)/.0021*2*np.pi);w=la[...,None];col=col*(1-w)+np.array([.88,.87,.86])*(.86+.16*wv)[...,None]*w;own=np.maximum(own,la);ro=ro*(1-la)+.88*la;h+=la*.00022*wv
    for e in f['eyes']:
        d=np.linalg.norm(P-e,axis=2);m=up;r=ga(d-.0040,.0011)*m;h+=.0010*r;col=col*(1-r[...,None])+np.array([.56,.24,.15])*r[...,None];own=np.maximum(own,r);ro=ro*(1-r)+.35*r;k=ss(.0032,.0024,d)*m;h-=.0012*k;col*=(1-.85*k)[...,None]
    # leather: pebbles and soft creases
    lz=up;g1=nz((330,330,330));g2_=nz((170,170,170),4);h+=lz*(.00042*(np.abs(g1-.5)*2)+.00030*(g2_-.5));col*=(1-lz*.10*(.5-np.abs(g1-.5))*1.0+lz*.06*(nz((40,40,40),2)-.5))[...,None]
    n_=f['NM'].astype(float)*2-1;n_[~ok]=(0,0,1);b=n_[...,2]<.15;n_[b]=(0,0,1);du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);lu=np.linalg.norm(du,axis=2);lv=np.linalg.norm(dv,axis=2);gd=(lu<.002)&(lv<.002)&(lu>1e-5)&(lv>1e-5)
    gx=np.where(gd,np.gradient(h,axis=1)/np.maximum(lu,1e-5),0);gy=np.where(gd,np.gradient(h,axis=0)/np.maximum(lv,1e-5),0);n_[...,0]-=np.clip(gx,-1.1,1.1);n_[...,1]-=np.clip(gy,-1.1,1.1);n_/=np.linalg.norm(n_,axis=2)[...,None]
    ao=np.clip(zoom(f['AO'][...,0],2,order=1),0,1)**1.2;ao=np.where(ok,ao,1);col*=(.85+.15*ao)[...,None];sr=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055);im=lambda a_:Image.fromarray((np.clip(a_,0,1)[::-1]*255+.5).astype(np.uint8))
    im(sr(np.clip(col,0,1))).save('shoe_c.webp',quality=88);im(n_*.5+.5).save('shoe_n.webp',quality=90);im(np.stack([ao,np.clip(ro,0,1),own],2)).save('shoe_orm.webp',quality=86);print('shoe texel mm',np.median(lu[gd])*1000)
if __name__=='__main__':
    for g in sys.argv[1:]:shoe() if g=='shoe' else paint(g)

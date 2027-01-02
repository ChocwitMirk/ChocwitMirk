import numpy as np
from warp import *
ssn=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
rng=np.random.default_rng(5);_g=rng.random((48,48,48))
def noise(V,f,o=0):
    p=V*f+o;i=np.floor(p).astype(int);t=p-i;t=t*t*(3-2*t);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+_g[(i[:,0]+a)%48,(i[:,1]+b)%48,(i[:,2]+c)%48]*(t[:,0]if a else 1-t[:,0])*(t[:,1]if b else 1-t[:,1])*(t[:,2]if c else 1-t[:,2])
    return r
def skin_paint(V,N,lip,offe,jaw,iW):
    """tint (linear, times the skin colour) and roughness for every point of the sculpt"""
    ax=np.abs(V[:,0]);y=V[:,1];z=V[:,2];g=lambda p,r,k=(1,1,1):np.exp(-((((np.stack([ax,y,z],1)-np.array(p))*np.array(k))**2).sum(1))/r**2)
    t=np.ones((len(V),3))*.93;red=np.zeros(len(V));S_=S_PX
    red+=.55*g((.085,1.135,.10),.045)+.9*g((0,1.150,.150),.020)+.35*g((.028,1.145,.13),.016)+.35*g((0,1.07,.12),.035)+.25*g((.05,1.25,.11),.05)
    ear=(ax>.136)&(y>1.12)&(y<1.23)&(z<.03);red+=np.where(ear,ssn(.136,.150,ax)*1.15,0)
    red+=iW['knuckle']*.8+iW['elbow']*.55+iW['knee']*.28+iW['shoulder']*.18+iW['palm']*.45
    red+=.30*(noise(V,22)-.5)+.22*(noise(V,55,7)-.5);red=np.clip(red,-.3,1.4)
    t*=1+red[:,None]*np.array([-.035,-.155,-.19])
    lum=1+.07*(noise(V,13,3)-.5)+.05*(noise(V,90,11)-.5);t*=lum[:,None]
    # lids: pink rim, a little shade in the fold, slightly darker under the eye
    fr=(z>.06)&(y>1.1);rim=np.where(fr,np.exp(-(np.maximum(offe,0)/.0022)**2)*(offe<.02),0);t*=1-rim[:,None]*np.array([.06,.26,.27]);un=np.where(fr&(y<EYE[1]),np.exp(-((offe-.009)/.006)**2),0);t*=1-un[:,None]*np.array([.05,.085,.06])
    lash=np.where(fr&(y>EYE[1]-.006),np.exp(-((offe-.0010)/.0014)**2),0);t*=1-.80*lash[:,None]*ssn(-.004,.010,y-EYE[1])[:,None]
    lp=ssn(.12,.75,lip)[:,None];t=t*(1-lp)+lp*np.array([.93,.68,.64])*.95*(1+.10*(noise(V,160,3)-.5))[:,None]*np.where(y>(1640-355)*S_,.90,1.02)[:,None]
    ln=np.exp(-((y-((1640-355)*S_+.0010-.0050*np.minimum(ax/.0238,1.3)**2+.0008*np.exp(-(V[:,0]/.006)**2)))/.0011)**2)*(ax<.0245)*(z>.1);t*=1-.28*ln[:,None]
    no_=np.exp(-((((ax-.0090)/.0050)**2+((y-(1640-324.5)*S_)/.0034)**2)**1.5))*(z>.115);t*=1-.72*no_[:,None]
    nip=np.hypot(ax-.124,y-.874);m=(N[:,2]>.1)&(z>0)&(jaw>.02);a=np.where(m,ssn(.0125,.0095,nip),0)[:,None];t=t*(1-a)+a*t*np.array([.80,.60,.56]);a=np.where(m,ssn(.006,.003,nip),0)[:,None];t*=1-a*np.array([.10,.16,.16])
    rough=.56+.05*(noise(V,40,1)-.5)-.10*g((0,1.15,.15),.03)-.05*g((0,1.25,.12),.06)-.16*lp[:,0]-.10*rim;rough+=.04*iW['palm']
    return np.clip(t,0,1),np.clip(rough,.2,.9)
def zones(V,N,W):
    from pose import bone
    c=lambda n:W[:,NAMES.index(n)];z={};sgn=V[:,0]>0
    fb=lambda k:sum(c('f%d_%d%s'%(n,k,s)) for n in range(5) for s in 'LR' if 'f%d_%d%s'%(n,k,s) in NAMES)
    kn=np.zeros(len(V))
    for n in range(5):
        for k in (1,2,3):
            nm='f%d_%d'%(n,k)
            if nm in FJ:
                for s in (1,-1):p=np.array(FJ[nm][0])*np.array([s,1,1]);kn=np.maximum(kn,np.exp(-(np.linalg.norm(V-p,axis=1)/.011)**2))
    hand=c('handL')+c('handR')+fb(1)+fb(2)+fb(3)+fb(0);out=np.where(sgn,1,-1)*N[:,0]   # the back of the hand looks out
    z['knuckle']=kn*np.clip(out,0,1)*hand;z['palm']=hand*np.clip(-out,0,1)*.8+hand*.15
    e_=np.minimum.reduce([np.linalg.norm(V-(EL*np.array([s,1,1])+np.array([0,0,-.05])),axis=1) for s in (1,-1)]);z['elbow']=np.exp(-(e_/.035)**2)
    k_=np.minimum.reduce([np.linalg.norm(V-(KN*np.array([s,1,1])+np.array([0,.02,.06])),axis=1) for s in (1,-1)]);z['knee']=np.exp(-(k_/.045)**2)
    s_=np.minimum.reduce([np.linalg.norm(V-(SH*np.array([s,1,1])+np.array([.03*s,.04,0])),axis=1) for s in (1,-1)]);z['shoulder']=np.exp(-(s_/.07)**2);return z

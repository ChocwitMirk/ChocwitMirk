import numpy as np;from PIL import Image,ImageDraw
d=np.load('src.npz');U=d['U0'];S=d['S0'];T=d['T0'];L=d['L0'];w=np.load('w.npz');W=w['W0'];nm=[str(n) for n in w['names']];b=np.load('bb.npz');V=b['V0']
im=Image.new('RGB',(1200,1200),'white');dr=ImageDraw.Draw(im);import colorsys
print(U.min(0),U.max(0))
for s,t in zip(S,T):
    vi=L[s:s+t];g=W[vi].mean(0).argmax();n=nm[g].rstrip('LR');c=tuple(int(255*q) for q in colorsys.hsv_to_rgb((hash(n)%97)/97,.5,.95));p=[(u*1200,1200-v*1200) for u,v in U[s:s+t]];dr.polygon(p,fill=c,outline=(60,60,60))
im.save('/tmp/w/shots/uv.png')

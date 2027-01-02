from sk import *
import numpy as np
w=np.load('/tmp/w/new/w.npz');NAMES=[str(n) for n in w['names']]
def bone(n):   # which game bone a source bone hangs on
    b,s=(n[:-1],n[-1]) if n[-1] in 'LR' else (n,'')
    return 'hand'+s if b[0]=='f' and b[1].isdigit() else ('foot'+s if b=='toe' else n)
def skin(V,Wt,P,extra={}):
    o=np.zeros_like(V)
    for i,n in enumerate(NAMES):
        b=bone(n);M=P[b]@np.linalg.inv(BIND[b]);M=M@extra.get(n,np.eye(4));o+=Wt[:,i:i+1]*(V@M[:3,:3].T+M[:3,3])
    return o

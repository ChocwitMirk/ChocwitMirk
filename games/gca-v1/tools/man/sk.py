import numpy as np,json
from math import radians,cos,sin
D=json.load(open('/tmp/w/new/dump.json'))
NM=D['names'];REST={n:np.linalg.inv(np.array(m).reshape(4,4).T) for n,m in zip(NM,D['inv'])}
IDLE={b['n']:np.array(b['w']).reshape(4,4).T for b in D['bones'] if b['n'] in NM}
PAR={b['n']:b['p'] for b in D['bones']}
def rot(ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+sin(a)*K+(1-cos(a))*K@K
def about(R,p):
    M=np.eye(4);M[:3,:3]=R;M[:3,3]=p-R@p;return M
# the pose the new man is modelled in: the file's rest pose with the arms hanging 62 degrees down and the elbows a little bent
ARM,ELB=radians(62),radians(13)
def bindpose():
    B={k:v.copy() for k,v in REST.items()}
    for s,x in (('L',1),('R',-1)):
        kids=[k for k in B if k in ('upper_arm'+s,'forearm'+s,'hand'+s)]+(['Bone_024','Bone_025','Bone_029'] if x>0 else ['Bone_019','Bone_020','Bone_030'])
        M=about(rot((0,0,1),-x*ARM),REST['upper_arm'+s][:3,3])
        for k in kids:B[k]=M@B[k]
        ax=B['forearm'+s][:3,1];side=np.cross(ax,(0,0,1));M=about(rot(side,ELB),B['forearm'+s][:3,3])
        for k in kids:
            if k!='upper_arm'+s:B[k]=M@B[k]
    return B
BIND=bindpose();BIND['spine005']=IDLE['spine005'].copy()   # the game shrinks its head bone: the new head is made at the size it is seen
if __name__=='__main__':
    for k in ('upper_armL','forearmL','handL','upper_armR','forearmR','handR','thighL','shinL','footL','toeL'):print(k,BIND[k][:3,3].round(3),BIND[k][:3,1].round(2),BIND[k][:3,2].round(2),'idle',IDLE[k][:3,3].round(3),IDLE[k][:3,1].round(2),IDLE[k][:3,2].round(2))

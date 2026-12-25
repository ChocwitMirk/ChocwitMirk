# Mixes GCA V1's gunshots from Motorcycle Metalhead Apocalypse's recordings (needs ffmpeg and numpy).
# Run from the repo root: python3 tools/gca-gunshots/bake.py
# The AK, SMG, sniper and auto shotgun keep some of their v1.0.21 clip on top, read from git at BASE.
import subprocess,numpy as np,os,tempfile
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','games'))
BASE='13a3cb2'
R=44100; M='motorcycle-metalhead/assets/audio/'; O=tempfile.mkdtemp()+'/'; OUT='gca-v1/assets/gca-audio/'
for n in ['rifle_01','rifle_02','rifle_03','smg_01','smg_02','sniper_01','sniper_02','autoshotgun_01','autoshotgun_02']:
    open(O+f'gun_{n}.mp3','wb').write(subprocess.run(['git','show',f'{BASE}:games/{OUT}gun_{n}.mp3'],capture_output=True,check=True).stdout)
def load(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','44100','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
    a=abs(x).max(1); x=x[max(0,int(np.argmax(a>.12*a.max()))-90):]          # start right at the shot
    return x/abs(x).max()
C={}
def lay(f,rate=1,gain=1,hold=9,tau=9,lp=0):   # play faster/slower, then let it ring: full level for `hold` s, decay with `tau`
    if f not in C: C[f]=load(f)
    x=C[f]; n=int(len(x)/rate); t=np.arange(n)*rate; y=np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
    if lp:
        F=np.fft.rfft(y,axis=0); q=np.fft.rfftfreq(n,1/R); y=np.fft.irfft(F/np.sqrt(1+(q/lp)**4)[:,None],n,axis=0)
    s=np.arange(n)/R; return y*gain*np.exp(-np.maximum(0,s-hold)/tau)[:,None]
def bake(name,length,*ls,drive=1.15):
    n=int(length*R); y=np.zeros((n,2))
    for l in ls: k=min(n,len(l)); y[:k]+=l[:k]
    y/=abs(y).max(); y=np.tanh(y*drive*1.2)/np.tanh(drive*1.2)      # gentle limiting: more body under the crack
    y[:44]*=np.linspace(0,1,44)[:,None]; f=int(.3*n); y[-f:]*=(np.cos(np.linspace(0,np.pi,f))*.5+.5)[:,None]
    y*=.86/abs(y).max()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','44100','-ac','2','-i','-','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1',OUT+name+'.mp3'],input=y.astype(np.float32).tobytes(),check=True)
m=lambda i:M+f'rifle_cand_{i}.mp3'
SG=M+'shotgun_fire.mp3'
boom=lambda g,hold=.18,tau=.2:lay(m(5),.62,g,hold,tau,900)
for i,(c,r) in enumerate([(1,1),(2,1.02),(3,1)],1):
    bake(f'gun_carbine_0{i}',.85,lay(m(c),r,1,.07,.17),lay(m(7),1.12,.55,.02,.04),boom(.22,.06,.09))
    bake(f'gun_rifle_0{i}',.95,lay(O+f'gun_rifle_0{i}.mp3',1,.8),lay(m(c),.8,.85,.08,.18),lay(m(6),.86,.45,.03,.05),boom(.36,.08,.1))
for i,r in((1,1.14),(2,1.22)):
    bake(f'gun_smg_0{i}',.55,lay(O+f'gun_smg_0{i}.mp3',1,.6),lay(m(7),r,1,.04,.075))
bake('gun_pistol_01',1.0,lay(m(6),1.04,1,.2,.3),boom(.2,.08,.1))
bake('gun_pistol_02',1.0,lay(m(7),.98,1,.2,.3),boom(.25,.08,.1))
bake('gun_magnum_01',1.5,lay(m(6),.82,1),boom(.5))
bake('gun_magnum_02',1.5,lay(m(7),.8,1),boom(.55))
for i,r in((1,1),(2,.93)):
    bake(f'gun_huntrifle_0{i}',1.15/r,lay(m(5),r,1),boom(.25))
    bake(f'gun_sniper_0{i}',1.5,lay(O+f'gun_sniper_0{i}.mp3',1,.9),lay(m(5),.8*r,.9,.5,.5),boom(.45,.3,.3))
    bake(f'gun_shotgun_0{i}',1.4,lay(SG,1 if i==1 else .94,1),boom(.5,.4,.3))      # Metalhead's own mix: the blast, with the rifle at 0.62 speed under it
    bake(f'gun_autoshotgun_0{i}',.95,lay(SG,1.14 if i==1 else 1.08,1,.16,.2),lay(O+f'gun_autoshotgun_0{i}.mp3',1,.45,.1,.15),boom(.3,.1,.12))

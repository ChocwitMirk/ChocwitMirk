# run it in the repository. bump.py <n> <server n> "<version comment>": version in the page, the server, TASKS.md and HANDOVER.md; date from the clock (Eastern)
import re,sys,subprocess
n,sv,com=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
d=lambda f:subprocess.run(['date','+'+f],env={'TZ':'America/New_York'},capture_output=True,text=True).stdout.strip()
P='games/looting-legends-playtest/index.html'; s=open(P,encoding='utf8').read()
for a,b in ((rf'Movement Lab — v0\.7\.{n-1} — [\d/]+',f'Movement Lab — v0.7.{n} — '+d('%m/%d/%Y')),(rf"const VERSION = '0\.7\.{n-1}';.*",f"const VERSION = '0.7.{n}';   // v0.7.{n}: {com}"),(r"const BUILD_DATE = '[\d/]+';",f"const BUILD_DATE = '{d('%m/%d/%y')}';")):
    s,c=re.subn(a,lambda m:b,s); assert c==1,(a,c)
open(P,'w',encoding='utf8').write(s)
def f(p,a,b,k=1):
    s=open(p,encoding='utf8').read(); assert s.count(a)==k,(p,a,s.count(a)); open(p,'w',encoding='utf8').write(s.replace(a,b))
f('server/package.json',f'"version": "0.0.{sv-1}"',f'"version": "0.0.{sv}"'); f('server/package-lock.json',f'"version": "0.0.{sv-1}"',f'"version": "0.0.{sv}"',2)
f('TASKS.md',f'| `main` | game v0.7.{n-1}, server 0.0.{sv-1} |',f'| `main` | game v0.7.{n}, server 0.0.{sv} |'); f('HANDOVER.md',f'game v0.7.{n-1} and server 0.0.{sv-1} hold',f'game v0.7.{n} and server 0.0.{sv} hold')

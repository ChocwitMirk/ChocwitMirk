# the exe's window, typed into as CM would: window.py <folder>
import os, pty, sys, time, threading, subprocess, re, urllib.request
F=sys.argv[1]; buf=[b'']; ansi=re.compile(rb'\x1b\[[0-9;?]*[A-Za-z]')
def start():
    buf[0]=b''; m,s=pty.openpty()
    p=subprocess.Popen(['env','-i','HOME=/tmp/wh','PATH='+os.environ['PATH'],'TZ=America/New_York','WINEDEBUG=-all','WINEPREFIX=/tmp/wp2','/usr/lib/wine/wine64','./LootingLegendsServer.exe'],stdin=s,stdout=s,stderr=s,start_new_session=True,cwd=F); os.close(s)
    def read():
        while True:
            try: d=os.read(m,4096)
            except OSError: return
            if not d: return
            buf[0]+=d
    threading.Thread(target=read,daemon=True).start()
    for _ in range(120):
        time.sleep(0.5)
        if b'is running. Open' in buf[0]: break
    return p,m
def text(frm=0): return ansi.sub(b'',buf[0][frm:]).decode('utf8','replace').replace('\r','')
def say(m,t,wait=2): n=len(buf[0]); os.write(m,t.encode()+b'\r'); time.sleep(wait); print('>',t,'\n   ',text(n).strip().replace('\n','\n    ')[:700]); return text(n)
def ended(p,s=12):
    try: return p.wait(s)
    except subprocess.TimeoutExpired: return None
mark=lambda: os.path.exists(F+'/data/running')
p,m=start(); print(text()[:1500]); print('time here in New York:',subprocess.run(['date'],env={'TZ':'America/New_York','PATH':os.environ['PATH']},capture_output=True,text=True).stdout.strip()); print('OK  ' if mark() else 'BAD ','data/running is there')
say(m,'help',1); say(m,'players',1); say(m,'backup',4); say(m,'backups'); say(m,'restore 1'); r=say(m,'restore 1 yes',9)
print('OK  ' if 'Press Enter' in r and p.poll() is None else 'BAD ','window waits after restore'); os.write(m,b'\r'); c=ended(p); print('OK  ' if c is not None else 'BAD ','Enter closes it, exit',c); print('data/running left:',mark())
p,m=start(); print('--- after restore\n',text()[:900]); say(m,'shutdown',1); c=ended(p); print('OK  ' if c is not None and 'Press Enter' not in text() else 'BAD ','shutdown closes it by itself, exit',c); print('OK  ' if not mark() else 'BAD ','data/running gone')
p,m=start(); print('OK  ' if 'cut off' not in text() else 'BAD ','no false cut-off warning'); 
os.killpg(p.pid,9); ended(p); subprocess.run(['env','-i','HOME=/tmp/wh','WINEPREFIX=/tmp/wp2','/usr/lib/wine/wine64','taskkill','/f','/im','LootingLegendsServer.exe'],capture_output=True); time.sleep(3)
p,m=start(); print('OK  ' if 'cut off' in text() else 'BAD ','cut off is told after a crash'); say(m,'shutdown',1); print('exit',ended(p)); print('data/running left:',mark())

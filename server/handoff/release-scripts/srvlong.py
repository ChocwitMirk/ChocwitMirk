# runs the exe on a terminal until /tmp/srv.stop appears (or 150 s), then types shutdown
import os, pty, sys, time, threading, subprocess
if os.path.exists('/tmp/srv.stop'): os.rename('/tmp/srv.stop', '/tmp/srv.stop.old')
os.system("sed 's/22/200/' /dev/null")
master, slave = pty.openpty()
p = subprocess.Popen(['bash','/tmp/winrun.sh','1600'], stdin=slave, stdout=slave, stderr=slave, start_new_session=True, cwd=sys.argv[1])
os.close(slave)
def read():
    while True:
        try: d = os.read(master, 4096)
        except OSError: return
        if not d: return
        sys.stdout.buffer.write(d); sys.stdout.flush()
threading.Thread(target=read, daemon=True).start()
t = time.time()
while not os.path.exists('/tmp/srv.stop') and time.time() - t < 1500: time.sleep(0.3)
os.write(master, b'shutdown\r')
print('\nexit', p.wait(20))

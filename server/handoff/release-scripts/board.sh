#!/bin/bash
# board.sh: puts the file $BOARD (/tmp/board.md) at the top of "Updates for helpers" in TASKS.md on main (only that file). @@T@@ becomes the time
set -e
W=/tmp/boardwt; export BOARD=${BOARD:-/tmp/board.md}; cd "${REPO:-/home/user/chocwitmirk}"
for try in 1 2 3; do
 git fetch -q origin main; rm -rf $W; git worktree prune; git worktree add -q --detach $W origin/main; cd $W
 python3 - <<'P'
import os,re,subprocess
t=open('TASKS.md',encoding='utf8').read(); b=open(os.environ['BOARD'],encoding='utf8').read().strip()
A,Z='<!-- right-now -->','<!-- /right-now -->'
strip=lambda s:re.sub(r'\(checked [^)]*\)','',s)
new=A+'\n'+b+'\n'+Z
m=re.search(re.escape(A)+'.*?'+re.escape(Z),t,re.S)
if m and strip(m[0])==strip(new.replace('@@T@@','x')): print('nothing new'); raise SystemExit
now=subprocess.run(['date','+%B %-d, %-I:%M %p'],env={'TZ':'America/New_York'},capture_output=True,text=True).stdout.strip()
new=new.replace('@@T@@',f'(checked {now} Eastern)')
if m: t=t[:m.start()]+new+t[m.end():]
else:
    a='Newest first. Read the ones with your name each time you start.\n\n'; assert t.count(a)==1; t=t.replace(a,new+'\n\n'+a)
open('TASKS.md','w',encoding='utf8').write(t)
P
 if git diff --quiet; then echo unchanged; exit 0; fi
 [ "$(git diff --name-only)" = TASKS.md ] || { echo "more than TASKS.md changed"; exit 1; }
 git commit -qam "Task board: who does what right now"; git push -q origin HEAD:main && { echo "pushed $(git rev-parse --short HEAD)"; exit 0; }
 cd "${REPO:-/home/user/chocwitmirk}"
done
echo FAILED; exit 1

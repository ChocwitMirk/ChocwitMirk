#!/bin/bash
# mainin.sh: merges main into the checked-out branch; a clash in CHANGELOG.md alone is settled by keeping both, ours on top
cd "${REPO:-/home/user/chocwitmirk}" || exit 1; git fetch -q origin main
if [ ! -f .git/MERGE_HEAD ]; then git merge -q --no-edit origin/main >/tmp/m 2>&1 && exit 0; fi
U=$(git diff --name-only --diff-filter=U); [ "$U" = CHANGELOG.md ] || { echo "clash: $U"; git merge --abort; exit 1; }
python3 - <<'P'
import re
f='CHANGELOG.md'; s=open(f,encoding='utf8').read()
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:m.group(1).rstrip('\n')+'\n\n'+m.group(2).lstrip('\n').rstrip('\n')+'\n',s,flags=re.S)
s=re.sub(r'([^\n])\n## 20',r'\1\n\n## 20',s); assert '<<<<<<<' not in s and '>>>>>>>' not in s; open(f,'w',encoding='utf8').write(s)
P
git add -A; git commit -qm "Merge main"

#!/bin/bash
# merge.sh <pr> <branch> <tested commit> <version>: merges when only the shared changelog moved
cd "${REPO:-/home/user/chocwitmirk}" || exit 1; R=repos/ChocwitMirk/ChocwitMirk; N=$1; B=$2; T=$3; V=$4; ok=0
G="games/looting-legends-playtest server TASKS.md HANDOVER.md"
for try in 1 2 3; do
 git fetch -q origin main
 if ! git merge-base --is-ancestor origin/main HEAD; then
  git merge --no-edit origin/main >/tmp/m 2>&1; U=$(git diff --name-only --diff-filter=U)
  if [ -n "$U" ] && [ "$U" != "CHANGELOG.md" ]; then echo "other conflict: $U"; git merge --abort; break; fi
  python3 - "$V" "$(git rev-parse --short origin/main)" <<'E'
import re,sys
f='CHANGELOG.md'; s=open(f,encoding='utf8').read()
s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:m.group(1).rstrip('\n')+'\n\n'+m.group(2).lstrip('\n'),s,flags=re.S)
i=s.index('Looting Legends v'+sys.argv[1]); s=s[:i]+re.sub(r'- Rollback revision: `\w+`\.','- Rollback revision: `%s`.'%sys.argv[2],s[i:],count=1); open(f,'w',encoding='utf8').write(s)
E
  grep -nE "^(<<<<<<<|=======$|>>>>>>>)" CHANGELOG.md && break
  git add -A; git commit -qm "Merge main into Looting Legends v$V"
 fi
 C=$(git diff --name-only $T HEAD -- $G | wc -l); echo "game files changed since the tests: $C"; [ "$C" = 0 ] || break
 git push -q origin HEAD:$B 2>&1 | grep -iE "error|reject"; H=$(git rev-parse HEAD)
 for i in 1 2 3 4 5 6 7 8; do sleep 4; m=$(gh api $R/pulls/$N --jq '"\(.mergeable) \(.head.sha)"'); [ "$m" = "true $H" ] && break; done; echo "$m"
 r=$(gh api -X PUT $R/pulls/$N/merge -f merge_method=merge -f sha=$H --jq '"merged=\(.merged) \(.sha)"' 2>&1); echo "$r"; case "$r" in merged=true*) ok=1; break;; esac
done
[ $ok = 1 ] || { echo NOT MERGED; exit 1; }
git fetch -q origin main; git show origin/main:games/looting-legends-playtest/index.html | grep -m1 -o "const VERSION = '[^']*'"

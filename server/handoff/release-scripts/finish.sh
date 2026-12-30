#!/bin/bash
# finish.sh <n, like 529> <"checked" line for the changelog> <title> <body file>: after all checks passed: log, pull request, release
V=0.7.$1; B=claude/looting-legends-v$V; T=$(cat /tmp/tested$1); O=${OUT:-/tmp/out}/v$1; S=$(cd "$(dirname "$0")" && pwd); R=repos/ChocwitMirk/ChocwitMirk
[ -f $O-done ] && grep -q "^# fail 0" $O-tests.tap && grep -q "saves exit 0" $O-saves.txt && grep -q "visit exit 0" $O-visit.txt && grep -q "names exit 0" $O-names.txt || { echo "checks not all green"; exit 1; }
cd "${REPO:-/home/user/chocwitmirk}" || exit 1
python3 - "$2" <<'P' || exit 1
import sys
p='CHANGELOG.md'; s=open(p,encoding='utf8').read(); assert s.count('@@CHECKED@@')==1
open(p,'w',encoding='utf8').write(s.replace('@@CHECKED@@',sys.argv[1]))
P
git commit -qam "Changelog of v$V: what was checked"; bash "$S/mainin.sh" || exit 1
git diff --quiet $T HEAD -- games/looting-legends-playtest server || { echo "code changed since the tests"; exit 1; }
git push -q origin HEAD:refs/heads/$B 2>/dev/null
[ -s /tmp/n$1 ] && N=$(cat /tmp/n$1) || N=$(gh api $R/pulls -f title="$3" -f head=$B -f base=main -F body=@$4 --jq .number); echo "pr $N"; echo $N > /tmp/n$1
bash "$S/live.sh" $N $B $T $V || exit 1
echo "live. Now say so on top of TASKS.md (board.sh)"

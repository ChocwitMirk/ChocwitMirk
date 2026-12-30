#!/bin/bash
# live.sh <pr> <branch> <tested commit> <version>: checks out the branch, merges, waits for the website
S=$(cd "$(dirname "$0")" && pwd); cd "${REPO:-/home/user/chocwitmirk}" || exit 1; R=repos/ChocwitMirk/ChocwitMirk
[ -z "$(git status --porcelain)" ] || { echo "working copy not clean"; exit 1; }
git fetch -q origin main "+refs/heads/$2:refs/x/live"; git checkout -q -B "$2" refs/x/live
git diff --quiet "$3" HEAD -- games/looting-legends-playtest server || { echo "code differs from the tested one"; exit 1; }
bash "$S/merge.sh" "$1" "$2" "$3" "$4" || exit 1
git fetch -q origin main; M=$(git rev-parse --short=8 origin/main)
for i in $(seq 1 24); do r=$(gh api "$R/actions/runs?per_page=6" --jq '.workflow_runs[]|select(.name=="pages build and deployment")|"\(.head_sha[0:8]) \(.status) \(.conclusion)"' | head -1); case "$r" in "$M completed"*) break;; esac; sleep 12; done; echo "website: $r"
git diff --quiet "$3" origin/main -- games/looting-legends-playtest server && echo "same as tested"

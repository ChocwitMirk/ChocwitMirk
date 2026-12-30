#!/bin/bash
# runchecks.sh <n> "<commit message>": commits and pushes everything, remembers what is tested, and starts all checks in the background
S=$(cd "$(dirname "$0")" && pwd); cd "${REPO:-/home/user/chocwitmirk}" || exit 1; O=${OUT:-/tmp/out}
git add -A; git commit -qm "$2"; git rev-parse HEAD > /tmp/tested$1; git push -q origin HEAD:refs/heads/claude/looting-legends-v0.7.$1; rm -f $O/v$1* /tmp/n$1
(setsid bash "$S/checks.sh" "$PWD" v$1 >/dev/null 2>&1 < /dev/null &); cat /tmp/tested$1

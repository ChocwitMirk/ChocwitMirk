#!/bin/bash
# checks.sh <repo folder> <tag>
cd "$1/server" || exit 1; T=$2; O=${OUT:-/tmp/out}; mkdir -p $O
: "${PLAYWRIGHT:?set it to the folder whose node_modules has playwright}"; export PLAYWRIGHT
[ -d node_modules/three ] || npm ci >/dev/null 2>&1
node --max-old-space-size=6000 tools/unknown-names.mjs /tmp/lint > $O/$T-names.txt 2>&1; echo "names exit $?" >> $O/$T-names.txt
npm run first-visit -- --browser "${CHROME:-/usr/bin/google-chrome}" --shots $O/$T-visit > $O/$T-visit.txt 2>&1; echo "visit exit $?" >> $O/$T-visit.txt
npm run saves -- --browser "${CHROME:-/usr/bin/google-chrome}" --at-once 2 > $O/$T-saves.txt 2>&1; echo "saves exit $?" >> $O/$T-saves.txt
node --test --test-concurrency=2 --test-reporter=tap --disable-warning=ExperimentalWarning "test/**/*.test.mjs" > $O/$T-tests.tap 2>&1; echo "tests exit $?" >> $O/$T-tests.tap
echo done > $O/$T-done

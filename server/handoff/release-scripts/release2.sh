# release2.sh <n>: like release.sh, with the independent parts side by side
cd /home/user/chocwitmirk && git fetch -q origin main || exit 1
cd /home/user/chocwitmirk; git checkout -q --no-track -B my-release origin/main || exit 1
cd server; V=$(node -p "require('./package.json').version"); git log -1 --format=%h; echo $V; grep -o "^const VERSION = '[0-9.]*'" ../games/looting-legends-playtest/index.html
npm ci --silent
Z=/tmp/LootingLegendsServer-$V.zip; D=/tmp/builds; mkdir -p $D
npm test > /tmp/t.txt 2>&1 & T=$!
(mv dist/windows /tmp/old-windows-build-$1; NODE_USE_ENV_PROXY=1 npm run build -- windows 2>&1 | tail -1; cd dist/windows && zip -q -r -1 $Z LootingLegendsServer) > /tmp/build.log 2>&1 & B=$!
wait $T; grep -E "^# (pass|fail|duration)|^not ok" /tmp/t.txt; wait $B; cat /tmp/build.log
cp $Z $D/ & C=$!
(NOSHOT=1 timeout 200 node --disable-warning=ExperimentalWarning /tmp/it2.mjs > /tmp/it2.log 2>&1) & I=$!
wait $I; grep -v " info " /tmp/it2.log | cut -c1-90   # it uses port 7171 too
[ -e /tmp/srv.stop ] && mv /tmp/srv.stop /tmp/srv.stop.old
(python3 /tmp/srv.py $PWD/dist/windows/LootingLegendsServer > /tmp/srv.log 2>&1 &)
for i in $(seq 60); do curl -s localhost:7171/api/info > /tmp/info && [ -s /tmp/info ] && break; sleep 1; done
node --disable-warning=ExperimentalWarning tools/smoke.mjs http://localhost:7171 2>&1 | tail -12
timeout 280 node /tmp/new2.mjs   # two newcomers: must say OK twice
echo x > /tmp/srv.stop
sleep 4; grep -a -i " warn\| error\|exit\|Goodbye" /tmp/srv.log | cut -c1-220 | tail
wait $C; sleep 10; sha256sum $Z $D/$(basename $Z); git status --short | head -3

# exerun.sh <folder> <secs> <script>: start the exe, run the script, stop
[ -e /tmp/srv.stop ] && mv /tmp/srv.stop /tmp/srv.stop.old
(setsid python3 /tmp/srvlong.py $1 > /tmp/srvx.log 2>&1 &); for i in $(seq 60); do curl -s localhost:7171/api/info | grep -q . && break; sleep 1; done
timeout $2 node $3 > /tmp/exe.log 2>&1; touch /tmp/srv.stop; sleep 6; grep -a -i " warn \| error \|exit" /tmp/srvx.log | cut -c1-300 | tail -8

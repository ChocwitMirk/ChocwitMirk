# mv.sh: render the man in the game's graphics and put him next to the picture
. /tmp/w/env.sh; export P=${P:-mn}; VW=${1:-fqsbhi} timeout 110 node g.mjs $G ./mn.mjs 2>&1 | grep -vE "GL Driver|AudioContext|^\]" | tail -4
/tmp/w/bv/bin/python /tmp/w/new/mv.py ${1:-fqsbhi}

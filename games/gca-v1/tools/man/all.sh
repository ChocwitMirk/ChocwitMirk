# all.sh: [body ->] head -> join -> unwrap -> bake, hair -> export
cd /tmp/w/new; PY=/tmp/w/bv/bin/python; [ "$1" = body ] && $PY body.py | tail -1; $PY head.py .0012 | tail -1; ($PY hair.py 2>&1 | grep -E "^(tufts|done)|Error" &
$PY asm.py 13000 2>&1 | grep -E "^(hi|lo)|Error" ; $PY bake.py 2048 u 2>&1 | grep -iE "^uv|error"; bash bk2.sh; wait); $PY exp.py; cp man.glb man_*.webp boxer_*.webp tee_*.webp jeans_*.webp shoe_*.webp hair_*.webp /home/user/chocwitmirk/games/gca-v1/assets/characters/man/; date

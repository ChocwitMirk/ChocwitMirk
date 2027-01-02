. /tmp/w/env.sh
export S='[["gca-top-none","bottoms-shorts"],["top-tank-black","bottoms-jeans",0]]' V='[["1",0,[-0.9,1.35,1.3],[0.1,0.98,0]],["2",1,[0.5,1.25,0.9],[0.1,1.0,0]]]'
(P=n timeout 80 node g.mjs $G ./cu.mjs >../n.log 2>&1)&  (P=r timeout 110 node g.mjs $G ./r2.mjs > ../r.log 2>&1)& wait; grep ERR ../n.log ../r.log
python3 /tmp/w/j.py

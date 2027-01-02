cd /tmp/w/new; /tmp/w/bv/bin/python bake.py 2048 u 2>&1 | grep -iE "^uv|error" ; (timeout 110 /tmp/w/bv/bin/python bake.py ${R:-2048} c & timeout 110 /tmp/w/bv/bin/python bake.py ${R:-2048} r & timeout 110 /tmp/w/bv/bin/python bake.py ${R:-2048} n & wait) 2>&1 | grep -E "^[cnra] |Error"; timeout 110 /tmp/w/bv/bin/python bake.py 1024 a 2>&1| grep -E "^[cnra] |Error"
/tmp/w/bv/bin/python - <<'P'
from PIL import Image
S='/tmp/w/new/tex_';o=Image.new('RGB',(2000,1000));o.paste(Image.open(S+'c.png').convert('RGB').resize((1000,1000)),(0,0));o.paste(Image.open(S+'n.png').convert('RGB').resize((1000,1000)),(1000,0));o.save('/tmp/w/shots/tex.jpg')
P

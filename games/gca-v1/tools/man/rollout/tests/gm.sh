# gm.sh id,id,id [id,id,id] : each list is its own game; sheet = hab.jpg
. /tmp/w/env.sh; rm -f ../shots/g[mn][0-9]*; i=0; for L in "$@"; do [ $i = 0 ] && p=gm || p=gn; P=$p IDS="$L" timeout 110 node g.mjs $G ./gm.mjs | grep -v "^\]\|GPU\|Audio\|log" & i=1; done; wait; cd ../shots; python3 -c "
from PIL import Image,glob
" 2>/dev/null; python3 -c "
from PIL import Image
import glob
f=sorted(glob.glob('g[mn][0-9]a.jpg'));W=560
w=Image.new('RGB',(W*len(f),2*W))
for i,a in enumerate(f):
  for j,n in enumerate((a,a.replace('a.jpg','b.jpg'))):
    im=Image.open(n);s=min(im.size);im=im.crop(((im.width-s)//2,(im.height-s)//2,(im.width+s)//2,(im.height+s)//2)) if im.width!=im.height else im
    w.paste(im.resize((W,W)),(i*W,j*W))
w.save('hab.jpg')"

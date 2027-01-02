# L1 L2 (js lists), common env in $3
. /tmp/w/env.sh; rm -f ../shots/ga.jpg ../shots/gb.jpg
(env $3 $4 L="$1" P=ga timeout 100 node g.mjs $G ./gl.mjs & env $3 $5 L="$2" P=gb timeout 100 node g.mjs $G ./gl.mjs & wait) 2>&1 | grep -v "Audio\|GPU\|^\]\|^log"; cd ../shots; python3 -c "
from PIL import Image
a=Image.open('ga.jpg');b=Image.open('gb.jpg');w=Image.new('RGB',(a.width,a.height+b.height));w.paste(a,(0,0));w.paste(b,(0,a.height));w.save('gab.jpg')"

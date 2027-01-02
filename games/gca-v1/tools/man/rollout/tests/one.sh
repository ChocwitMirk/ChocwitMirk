# one look L, two speeds/turns/cams: one.sh "$L" "ENV A" "ENV B"
. /tmp/w/env.sh; (eval "P=aa W=1000 H=800 $2 L=\"\$1\" timeout 100 node g.mjs $G ./gl.mjs" & eval "P=ab W=1000 H=800 $3 L=\"\$1\" timeout 100 node g.mjs $G ./gl.mjs" & wait) | grep -v "^\]\|GPU\|log\|Audio"; cd ../shots; python3 -c "
from PIL import Image
a=Image.open('aa.jpg');b=Image.open('ab.jpg');w=Image.new('RGB',(a.width*2,a.height));w.paste(a,(0,0));w.paste(b,(a.width,0));w.save('hab.jpg')"

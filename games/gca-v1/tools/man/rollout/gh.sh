# two sides of the same people, one over the other: gh.sh "ENV" -> hab.jpg
. /tmp/w/env.sh; (eval "P=ha CAM='[-1.6,1.1,3.3],[0,.95,.1],32' $1 timeout 100 node g.mjs $G ./gh.mjs" & eval "P=hb CAM='[2.2,1.15,2.8],[0,.95,.1],32' $1 $2 timeout 100 node g.mjs $G ./gh.mjs" & wait) | grep -v "Audio\|GPU\|^\]"; cd ../shots;python3 -c "
from PIL import Image
a=Image.open('ha.jpg');b=Image.open('hb.jpg');w=Image.new('RGB',(a.width,a.height+b.height));w.paste(a,(0,0));w.paste(b,(0,a.height));w.save('hab.jpg')"

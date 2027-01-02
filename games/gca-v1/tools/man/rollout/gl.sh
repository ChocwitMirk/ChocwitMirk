# two galleries at once: gl.sh "ENV1" "ENV2" -> shots/gab.jpg
. /tmp/w/env.sh; rm -f ../shots/ga.jpg ../shots/gb.jpg
(env $1 P=ga timeout 100 node g.mjs $G ./gl.mjs & env $2 P=gb timeout 100 node g.mjs $G ./gl.mjs & wait) 2>&1 | grep -v "Audio\|GPU\|^\]\|^log"; cd ../shots; python3 -c "
from PIL import Image
a=Image.open('ga.jpg');b=Image.open('gb.jpg');w=Image.new('RGB',(a.width,a.height+b.height));w.paste(a,(0,0));w.paste(b,(0,a.height));w.save('gab.jpg')"

. /tmp/w/env.sh; rm -f ../shots/f[pc][0-9].jpg; (P=fp W=fp timeout 110 node g.mjs $G ./fp.mjs & P=fc W=car timeout 110 node g.mjs $G ./fp.mjs & wait) | grep -v "^\]\|GPU\|Audio\|^log"; cd ../shots; python3 -c "
from PIL import Image
import glob
w=Image.new('RGB',(3200,900))
for r,k in enumerate('pc'):
  for i in range(4):
    try: w.paste(Image.open(f'f{k}{i}.jpg').resize((800,450)),(i*800,r*450))
    except Exception as e: print(e)
w.save('hab.jpg')"

. /tmp/w/env.sh; rm -f ../shots/f[bm][0-9].jpg; (P=fb W=car T=${1:-bike} timeout 110 node g.mjs $G ./fp.mjs & P=fm W=car T=${2:-mower} timeout 110 node g.mjs $G ./fp.mjs & wait) | grep -v "^\]\|GPU\|Audio\|^log"; cd ../shots; python3 -c "
from PIL import Image
w=Image.new('RGB',(1920,1080))
for r,k in enumerate('bm'):
  for i in range(2):
    try: w.paste(Image.open(f'f{k}{i}.jpg').resize((960,540)),(i*960,r*540))
    except Exception as e: print(e)
w.save('hab.jpg')"

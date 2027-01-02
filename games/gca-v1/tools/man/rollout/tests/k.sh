. /tmp/w/env.sh; V=$1 timeout 100 node g.mjs $G ./sh.mjs | grep -v "WebGL\|AudioC\|^\]\|loaded\|log \[" | cut -c1-900; cd /tmp/w/shots; python3 - $1 <<'P'
import sys;from PIL import Image
L=[Image.open('k'+k+'.jpg') for k in sys.argv[1].split(',')];h=max(i.height for i in L);r=(len(L)+1)//2;o=Image.new('RGB',(1800,h*r));[o.paste(i,(900*(k%2),h*(k//2))) for k,i in enumerate(L)];o.save('k.jpg')
P

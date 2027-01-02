. /tmp/w/env.sh; (P=rf timeout 110 node g.mjs $G ./ref.mjs | grep "ERR\|GCA")& timeout 100 node g.mjs $G ./zz.mjs | grep "ERR\|GCA"; wait; cd /tmp/w/shots; python3 -c "
from PIL import Image
o=Image.new('RGB',(1980,1120));[o.paste(Image.open('y'+k+w+'.jpg'),(660*i,560*j)) for i,k in enumerate('abc') for j,w in enumerate(('','w'))];o.save('z4.jpg')"

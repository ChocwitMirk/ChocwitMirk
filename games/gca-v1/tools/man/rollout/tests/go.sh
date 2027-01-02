python3 /tmp/w/$1.py && . /tmp/w/env.sh && P=rf timeout 110 node g.mjs $G ./ref.mjs | grep "ERR\|THREE\|rror\|GCA"; python3 /tmp/w/cmp.py rf | awk -F'|' 'NR>6&&NR%2'; cd /tmp/w/shots; python3 - <<'P'
from PIL import Image
o=Image.new('RGB',(2040,1000));[o.paste(Image.open(f'rf{k}.jpg').resize((680,657)).crop((0,0,680,657)),(680*i,0)) for i,k in enumerate('234')]
o.crop((0,0,2040,657)).save('z2.jpg')
P

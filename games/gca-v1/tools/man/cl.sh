cd /tmp/w; . /tmp/w/env.sh; P=cl timeout 100 node g.mjs $G ./cl.mjs 2>&1 | grep -E "rror|ok"
/tmp/w/bv/bin/python -c "
from PIL import Image
o=Image.new('RGB',(2700,1800))
for i,n in enumerate(('hair','back','face','thigh','blade','shoe')):o.paste(Image.open('/tmp/w/shots/cl%s.jpg'%n),(900*(i%3),900*(i//3)))
o.save('/tmp/w/shots/cl.jpg')"

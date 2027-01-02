cd /tmp/w/new; for v in f q s; do timeout 90 /tmp/w/bv/bin/python rb.py bb.npz bb 2 P$v >/dev/null 2>&1 & done; wait
/tmp/w/bv/bin/python - <<'P'
from PIL import Image
R=Image.open('/mnt/user-data/uploads/de9852f0-image.png').convert('RGB');o=Image.new('RGB',(2240,1016));o.paste(R.resize((560,1016)),(0,0))
for i,v in enumerate('fqs'):o.paste(Image.open('/tmp/w/shots/bb%s.jpg'%v),(560*(i+1),0))
o.crop((0,250,2240,1016)).save('/tmp/w/shots/bb_all.jpg')
P

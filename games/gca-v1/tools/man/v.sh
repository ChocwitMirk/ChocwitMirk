# v.sh file tag level
cd /tmp/w/new; for v in f s b q; do timeout 100 /tmp/w/bv/bin/python rb.py $1 $2 $3 P$v >/dev/null 2>&1 & done; wait; timeout 60 /tmp/w/bv/bin/python rb.py $1 $2 $3 h > /dev/null 2>&1
/tmp/w/bv/bin/python - $2 <<'P'
import sys;from PIL import Image
t=sys.argv[1];S='/tmp/w/shots/'+t
r=Image.open('/mnt/user-data/uploads/de9852f0-image.png').convert('RGB');k=1016/1690*1.0;r=r.resize((560,1016))
o=Image.new('RGB',(560*5,1016));o.paste(r,(0,0))
for i,v in enumerate('fqsb'):o.paste(Image.open(S+v+'.jpg'),(560*(i+1),0))
o.save(S+'_all.jpg');h=Image.open('/mnt/user-data/uploads/de9852f0-image.png').convert('RGB').crop((216,30,666,480)).resize((800,800));o=Image.new('RGB',(2400,800));o.paste(h,(0,0));o.paste(Image.open(S+'h.jpg'),(800,0));o.paste(Image.open(S+'i.jpg'),(1600,0));o.save(S+'_head.jpg')
P

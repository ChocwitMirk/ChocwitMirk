cd /tmp/w/new;(timeout 90 /tmp/w/bv/bin/python rh2.py h & timeout 90 /tmp/w/bv/bin/python rh2.py i & wait) 2>&1 | grep -i error; /tmp/w/bv/bin/python - w1 <<'P'
import sys;from PIL import Image
t=sys.argv[1];S='/tmp/w/shots/'+t
h=Image.open('/mnt/user-data/uploads/de9852f0-image.png').convert('RGB').crop((216,30,666,480)).resize((800,800));o=Image.new('RGB',(2400,800));o.paste(h,(0,0));o.paste(Image.open(S+'h.jpg'),(800,0));o.paste(Image.open(S+'i.jpg'),(1600,0));o.save(S+'_head.jpg')
P

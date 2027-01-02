from PIL import Image;import os,sys
S='/tmp/w/shots/'+os.environ['P'];W=sys.argv[1];R=Image.open('/mnt/user-data/uploads/de9852f0-image.png').convert('RGB');g=lambda v:Image.open(S+v+'.jpg')
b=[v for v in W if v in 'fqsb'];h=[v for v in W if v not in 'fqsb']
if b:
    o=Image.new('RGB',(560*(len(b)+1),1016));o.paste(R.resize((560,1016)),(0,0))
    for i,v in enumerate(b):o.paste(g(v),(560*(i+1),0))
    o.save(S+'_all.jpg')
if h:
    o=Image.new('RGB',(800*(len(h)+1),800));o.paste(R.crop((216,30,666,480)).resize((800,800)),(0,0))
    for i,v in enumerate(h):o.paste(g(v),(800*(i+1),0))
    o.save(S+'_head.jpg')

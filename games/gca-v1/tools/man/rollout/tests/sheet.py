from PIL import Image,ImageDraw,ImageFont
import os
S='/tmp/w/shots/';O='/mnt/project-files/gca/v1.0.318/';os.makedirs(O,exist_ok=True)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
def bar(w,t,x,y,W,s=34):
    d=ImageDraw.Draw(w);d.rectangle((x,y,x+W,y+s+22),fill=(24,28,36));tw=d.textlength(t,font=F(s));d.text((x+(W-tw)/2,y+8),t,font=F(s),fill='white')
a=Image.open(S+'po0.jpg').crop((40,170,2360,870));b=Image.open(S+'pn0.jpg').crop((40,170,2360,870));w=Image.new('RGB',(2320,1512))
w.paste(a,(0,56));w.paste(b,(0,812));bar(w,'The game now',0,0,2320);bar(w,'New: skinny, average, strong, heavy, woman, skinny woman',0,756,2320);w.save(O+'1-before-and-after.jpg',quality=92)
N=[('pg0','Rifle'),('pg1','Pistol'),('pg2','Shotgun'),('pg3','Bow'),('ph0','Bat'),('ph1','Light sword'),('ph2','Rocket launcher'),('ph3','Hammer')]
w=Image.new('RGB',(2400,2*(706+46)))
for i,(k,t) in enumerate(N): x=i%4*600;y=i//4*752;w.paste(Image.open(S+k+'.jpg').resize((600,706)),(x,y+46));bar(w,t,x,y,600,24)
w.save(O+'2-holding-things.jpg',quality=92)
w=Image.new('RGB',(2560,720))
for i,k in enumerate('AB'): w.paste(Image.open(S+f'l{k}.png').convert('RGB').resize((1280,720)),(i*1280,0))
w.save(O+'3-locker-body-tab.jpg',quality=92)

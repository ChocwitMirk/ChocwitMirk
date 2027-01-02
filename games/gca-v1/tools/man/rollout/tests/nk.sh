# necks close up while running and walking
. /tmp/w/env.sh
LK="[{look:{skin:'#e0a878',muscle:1,build:0},dd:{hair:'hair-buzz',top:'top-tank-white',bottoms:'bottoms-jeans',shoes:'shoes-white'}},{look:{skin:'#8a5a3a',muscle:0,build:-1},dd:{hair:'hair-buzz',top:'${T1:-top-white}',bottoms:'bottoms-shorts',shoes:'shoes-white'}},{female:true,look:{skin:'#f0c0a0',muscle:.3,build:0},dd:{hair:'hair-ponytail',top:'${T1:-top-white}',bottoms:'bottoms-jeans',shoes:'shoes-white'}}]"
C=${CAM:-"[0,1.2,2.6],[0,1.15,0],22"}; W=${W:-1900}
(P=aa L="$LK" ST=7 RY=-1.2 SP=.75 W=$W H=700 CAM="$C" timeout 100 node g.mjs $G ./gl.mjs & P=ab L="$LK" ST=${2:-7} RY=.3 SP=.75 W=$W H=700 CAM="$C" timeout 100 node g.mjs $G ./gl.mjs & wait) | grep -v "^\]\|GPU\|log\|Audio"; cd ../shots; python3 -c "
from PIL import Image
a=Image.open('aa.jpg');b=Image.open('ab.jpg');w=Image.new('RGB',(a.width,a.height*2));w.paste(a,(0,0));w.paste(b,(0,a.height));w.save('hab.jpg')"

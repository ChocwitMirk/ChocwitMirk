# close-ups of two hands: gh2.sh "ENV" "CAM1" "CAM2" ["CAM3"] -> hab.jpg side by side
. /tmp/w/env.sh; k=0; for c in "$2" "$3" "$4"; do [ -n "$c" ] && { eval "P=hc$k W=1000 H=900 CAM='$c' $1 timeout 100 node g.mjs $G ./gh.mjs" & k=$((k+1)); }; done; wait; cd ../shots; python3 -c "
from PIL import Image
import sys
a=[Image.open(f'hc{i}.jpg') for i in range($k)];w=Image.new('RGB',(sum(i.width for i in a),a[0].height));x=0
for i in a: w.paste(i,(x,0));x+=i.width
w.save('hab.jpg')"

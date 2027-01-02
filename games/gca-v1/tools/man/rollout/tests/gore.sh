. /tmp/w/env.sh; timeout 100 node g.mjs $G ./gore.mjs | grep -v "GPU\|Audio"; cd ../shots; python3 -c "
from PIL import Image
w=Image.new('RGB',(3000,600))
for i in range(5): w.paste(Image.open(f'go{i}.jpg').resize((600,600)),(i*600,0))
w.save('hab.jpg')"

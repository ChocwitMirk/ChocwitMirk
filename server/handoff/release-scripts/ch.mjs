const {p,b,errs,boot}=await import('./ah.mjs'); import fs from 'node:fs'; await boot();
const kinds=(process.argv[3]||'Chicken,Turkey,Troll,Rabbit,Pig,Goblin').split(',');
const r=await p.evaluate(async(kinds)=>{const T=__T,P=T.ctrl.pos,C=T.creatures,V=T.THREE.Vector3,out=[],made=[];T.hero.model.visible=false;
 for(const k of kinds){const n0=C.list.length;const c=await C.spawn(k.split(':')[0],P.x+3,P.z,0);if(k.split(':')[1])C.chickenLook(c,k.split(':')[1]);made.push(c);}
 for(let i=0;i<100&&made.some(c=>!c.model&&!c.type.proc);i++)await new Promise(r=>setTimeout(r,100));for(const c of C.list)c.root.visible=false;
 const cam=new T.THREE.PerspectiveCamera(30,1.6,0.02,400);
 for(const c of made){c.root.visible=true;c.root.position.set(P.x,P.y,P.z);c.x=P.x;c.z=P.z;c.y=P.y;c.yaw=0;c.root.rotation.y=0;c.speed=0;for(let k=0;k<8;k++)C._viewAnimate(c,0.033);const B=new T.THREE.Box3().setFromObject(c.body||c.root),h=Math.max(0.35,B.getSize(new V()).y);
  for(const a of (k0=>k0)(window.__A||[0.6])){cam.position.set(P.x+Math.sin(a)*h*2.5,P.y+h*0.95,P.z+Math.cos(a)*h*2.5);cam.lookAt(P.x,P.y+h*0.5,P.z);cam.updateMatrixWorld();window.__R(T.scene,cam);out.push(T.renderer.domElement.toDataURL('image/jpeg',0.92));}c.root.visible=false;}
 return out;},kinds);
r.forEach((d,i)=>fs.writeFileSync(`/tmp/ap/${process.env.V||''}h${String(i).padStart(2,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')));console.log(errs);await b.close();
const {execFileSync}=await import('node:child_process');execFileSync('python3',['-c',`
from PIL import Image,ImageDraw
import sys
N=int(sys.argv[2]);W=Image.new('RGB',(3*640,400*((N+2)//3)))
for i in range(N): W.paste(Image.open(f'/tmp/ap/${process.env.V||''}h{i:02d}.jpg').resize((640,400)),((i%3)*640,(i//3)*400))
W.save(sys.argv[1])`,process.argv[2],String(r.length)]);

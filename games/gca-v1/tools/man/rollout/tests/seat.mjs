// bots sitting on a jet ski, a boat and being towed
export default async(g,say)=>{await g.ru(60);for(let i=0;i<80&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,150));
for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await g.ru(5);
await g.ev(`window.St=new THREE.Scene();{const l=new THREE.DirectionalLight(0xffffff,2.5);St.background=new THREE.Color(0x88aacc);l.position.set(2,504,4);l.target.position.set(1,500,0);St.add(l,l.target,new THREE.HemisphereLight(0xffffff,0x888888,1.6));}
window.hs=[0,1].map(i=>{const b=gcaBots.body({look:{height:1,build:[0,-.8][i],skin:['#c68642','#ffcc99'][i],muscle:.5},female:i===1,dd:{hair:['hair-curtains','studio-hair-bob'][i],top:'top-white',bottoms:'bottoms-jeans',shoes:'shoes-white'}});b.view.update(1/60,{x:i*.7,y:500,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});b.root.visible=true;gcaSkin.now(b.model);St.add(b.root);return b});
window.MM=[gcaIsland.skiMesh(0x7048e8),gcaIsland.boatMesh(0x1971c2)];gcaIsland.skiLook(MM[0]);MM.forEach((m,i)=>{m.position.set(i*4,500,0);m.rotation.y=.0;St.add(m);m.updateMatrixWorld(true)});0`);
for(let i=0;i<6;i++){await g.ru(4);await new Promise(r=>setTimeout(r,120));}
await g.ev(`hs.forEach((b,i)=>{gcaIsland.seat(b.view,MM[i],0);gcaBody.set(b.model,'bar','bar');b.root.updateMatrixWorld(true)});0`);
for(const[n,x,d] of [['a',0,2.6],['b',4,3.4],['c',0,-1]])g.save(await g.ev(`(()=>{const c=new THREE.PerspectiveCamera(34,1.5,.05,60);c.position.set(${x}+${n==='c'?2.9:1.7},501.9,${n==='c'?.2:d});c.lookAt(${x},500.9,0.1);c.updateMatrixWorld(true);renderer.setSize(900,600);renderer.render(St,c);return renderer.domElement.toDataURL('image/jpeg',.92)})()`),'seat'+n);}

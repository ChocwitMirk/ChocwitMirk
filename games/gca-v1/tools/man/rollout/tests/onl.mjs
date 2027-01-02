// stand-ins for three online players, and gang hats
export default async(g,say)=>{await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));
await g.ev(`window.R=['r1','r2','r3'].map(i=>net._remote(i));0`);
for(let i=0;i<40&&!await g.ev('R.every(r=>r.applyLook)');i++)await new Promise(r=>setTimeout(r,250));
say(await g.ev('R.map(r=>[r.applyLook,!!r.view.model])'));
await g.ev(`{const me=JSON.parse(JSON.stringify(net._me()));const LK=[{height:1,build:-.85,skin:'#8a5a34',female:false},{height:.97,build:0,skin:'#ffcc99',female:true,muscle:.3},{height:1.05,build:.85,skin:'#e8b080',female:false}],H=['afro','long_straight','bowl'];
window.LT=(r,i)=>{const o=new DDW.DDWardrobe?0:0;r.info={...me,look:LK[i],dd:{...me.dd,hair:(DDW.DD_ITEMS||[]).length?me.dd.hair:me.dd.hair}};const v=r.view;r.look.set(r.info.look,v.model);r.clothes.apply(r.info.worn||{},true,true);dressRemote(r);};R.forEach((r,i)=>LT(r,i));}0`);
say(await g.ev(`R.map(r=>JSON.stringify(r.look.values))`),await g.ev('JSON.stringify(net._me()).slice(0,500)'));
await g.ev(`window.hs=[['beanie',0xb02020,0x501010],['bandana',0x2040b0,0x102050],['beanie',0x208040,0x104020]].map((h,i)=>{const b=gcaBots.body({look:{height:1,build:[0,-.8,.4][i],skin:'#c68642',muscle:.5},female:i===1,dd:{hair:['hair-bald','studio-hair-bob','hair-bald'][i],top:'top-white',bottoms:'bottoms-jeans',shoes:'shoes-white'}});gcaGangs.hat(b.model,h[0],h[1],h[2],b.height);return b});0`).catch(e=>say('hat',e.message.slice(0,200)));
await g.ev(`window.pl=()=>{const p=ctrl.pos;[...R.map(r=>r.view),...(window.hs||[]).map(b=>b.view)].forEach((v,i)=>{v.root.visible=true;v.update(1/60,{x:p.x-9+(i-2.5)*1.1,y:p.y,z:p.z+1,facing:Math.PI,speed:i%3?0:2,vx:0,vz:i%3?0:-2,vy:0,grounded:true,airTime:0,hideHead:false});});R.forEach((r,i)=>{r.gx={g:GU[i],pt:[0,.15,-.1][i]};gcaBR.remote(r,true);const q=r.grip||[null,null];gcaBody.set(r.view.model,q[0],q[1]);});(window.hs||[]).forEach(b=>gcaBody.set(b.model,null,null));};window.GU=${JSON.stringify((process.env.GU||'m4,glock,bat').split(','))};0`);
for(let i=0;i<26;i++){await g.ev('pl();pl();0');await g.ru(3);await new Promise(r=>setTimeout(r,80));}
for(const[n,Z] of [["a",6],["b",3.2]])g.save(await g.ev(`(()=>{pl();const p=ctrl.pos,c=new THREE.PerspectiveCamera(${Z>0?'34':'34'},2,.05,600);c.position.set(p.x-9,p.y+1.3,p.z+1-(${Z}));c.lookAt(p.x-9,p.y+.85,p.z+1);c.updateMatrixWorld(true);hero.root.visible=false;renderer.setSize(1600,800);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)})()`),'onl'+n);
say(await g.ev('R.map(r=>gcaSkin.of(r.view.model)&&gcaSkin.of(r.view.model).type)'));}

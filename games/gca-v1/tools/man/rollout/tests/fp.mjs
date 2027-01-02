// W=fp: own view with fists, rifle, pistol, looking down. W=car: sitting in the nearest car and on a bike, from outside and inside
export default async(g,say)=>{const P=process.env.P,W=process.env.W;
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));await g.ru(20);
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95,f=34)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600),p=q.position,t=q.rotation.y+a;c.position.set(p.x+Math.sin(t)*d,p.y+1.25,p.z+Math.cos(t)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.eye=()=>{renderer.render(scene,camera);gcaGun.vmRender();return renderer.domElement.toDataURL("image/jpeg",.92)};0`);
if(W==='fp'){await g.ev('rig.mode="first";0');await g.ru(50);g.save(await g.ev('eye()'),P+'0');
await g.ev('rig.pitch=-1.1;0');await g.ru(20);g.save(await g.ev('eye()'),P+'1');await g.ev('rig.pitch=0;0');
await g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('m4')})()`);await g.ru(40,true);g.save(await g.ev('eye()'),P+'2');
await g.ev('(async()=>{await selectCityWeapon("bat")})()');await g.ru(40,true);g.save(await g.ev('eye()'),P+'3');}
else{const L=await g.ev(`[...new Set((vehicles.list||vehicles.active||[]).map(c=>c.type))].join()`);say(L);
let k=0;for(const t of (process.env.T||'car,bike').split(',')){say(t,await g.ev(`(()=>{const c=(vehicles.list||vehicles.active||[]).filter(c=>!c.dead&&!c.wreck&&(${t==='mower'?'c.mow':t==='bike'?"/bike|moto|harley|chopper/i.test(c.type+(c.name||''))":"!/bike|moto|truck|van/i.test(c.type+(c.name||''))"})).sort((a,b)=>Math.hypot(a.x-ctrl.pos.x,a.z-ctrl.pos.z)-Math.hypot(b.x-ctrl.pos.x,b.z-ctrl.pos.z))[0];if(!c)return 'none';if(vehicles.driving)vehicles.exit();vehicles.exitLock=0;c.engineOn=true;vehicles.enter(c,true);window.C=c;return [c.type,c.name]})()`));await g.ev('rig.mode="third";0');await g.ru(50);
g.save(await g.ev('near(hero.root,2.1,.7,1)'),P+(k++));g.save(await g.ev('near(hero.root,1.5,-1.3,1.1,40)'),P+(k++));}}}

export default async(g,say)=>{const P=process.env.P;
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ev(`window.CAM=(p,l,f=35)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.near=(q,d=2.4,a=.5,u=.95)=>{const p=q.position,f=q.rotation.y+a;return CAM([p.x+Math.sin(f)*d,p.y+1.25,p.z+Math.cos(f)*d],[p.x,p.y+u,p.z],34)};rig.mode="third";0`);
const gun=id=>g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('${id}')})()`);
await gun('m4');await g.ru(40);g.save(await g.ev('near(hero.root,2.2,-.9)'),P+'1');
await gun('glock');await g.ru(30);g.save(await g.ev('near(hero.root,2.2,-.9)'),P+'2');
await g.ev('rig.mode="first";0');await g.ru(40,true);g.save(await g.ev('(()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL("image/jpeg",.9)})()'),P+'3');
await g.ev('rig.mode="third";selectCityWeapon("");0');
await g.ev(`window.CP=[gcaPolice.spawnCop(6,'chase'),gcaPolice.spawnCop(8,'chase',true)];0`);await g.ru(40);
say('cops',await g.ev('CP.map(c=>!!(c&&c.root))'));
g.save(await g.ev('near((CP[0]||{}).root||hero.root,2.6,.4)'),P+'4');
say('car',await g.ev(`(()=>{const c=(vehicles.list||vehicles.active||[]).filter(c=>!c.dead&&!c.wreck&&c.type!=='bike').sort((a,b)=>Math.hypot(a.x-ctrl.pos.x,a.z-ctrl.pos.z)-Math.hypot(b.x-ctrl.pos.x,b.z-ctrl.pos.z))[0];if(!c)return 'none';vehicles.enter(c,true);window.CAR=c;return c.type||c.key||'?'})()`).catch(e=>e.message.slice(0,200)));
await g.ru(50);say('drv',await g.ev('[!!vehicles.driving,hero.root.visible]'));
g.save(await g.ev('(()=>{const h=hero.headBone.getWorldPosition(new THREE.Vector3()),f=CAR.yaw!==undefined?CAR.yaw:hero.root.rotation.y;return CAM([h.x+Math.sin(f+.75)*3.4,h.y+.7,h.z+Math.cos(f+.75)*3.4],[h.x,h.y-.1,h.z],34)})()'),P+'5');
await g.ev('vehicles.exit&&vehicles.exit();0').catch(()=>0);
say('peds',await g.ev(`(()=>{const L=cityPedestrians.people.filter(p=>p.model&&p.root.visible&&!CP.includes(p));if(L[0])window.PD=L;return L.length})()`));
g.save(await g.ev('near(PD[0].root,2.6,.3)'),P+'6');g.save(await g.ev('near(PD[1].root,2.6,.3)'),P+'7');}

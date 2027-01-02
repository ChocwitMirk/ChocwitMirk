export default async(g,say)=>{const P=process.env.P;
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ru(60);
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95,f=34)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600),p=q.position,t=q.rotation.y+a;c.position.set(p.x+Math.sin(t)*d,p.y+1.0,p.z+Math.cos(t)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};0`);
g.save(await g.ev('near(hero.root,3,.4,.72)'),P+'1');g.save(await g.ev('near(hero.root,3,2.6,.72)'),P+'2');g.save(await g.ev('near(hero.root,2.2,.5,.2,20)'),P+'3');g.save(await g.ev('near(hero.root,2.2,.3,1.22,14)'),P+'4');
await g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('m4')})()`);await g.ev('rig.mode="first";0');await g.ru(50,true);g.save(await g.ev('(()=>{renderer.render(scene,camera);gcaGun.vmRender();return renderer.domElement.toDataURL("image/jpeg",.92)})()'),P+'5');
await g.ev('(async()=>{await selectCityWeapon("glock")})()');await g.ru(40,true);g.save(await g.ev('(()=>{renderer.render(scene,camera);gcaGun.vmRender();return renderer.domElement.toDataURL("image/jpeg",.92)})()'),P+'6');
say('tri',await g.ev('(()=>{renderer.info.autoReset=true;renderer.render(scene,camera);return [renderer.info.render.triangles,renderer.info.render.calls]})()'));}

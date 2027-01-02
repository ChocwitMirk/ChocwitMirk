export default async(g,say)=>{const P=process.env.P||'n1',W=process.env.W||'hero';
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));say('on',await g.ev('gcaSkin.on'));
await g.ev(`window.CAM=(p,l,f=35)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.near=(q,d=2.4,a=.5,u=.95)=>{const p=q.position,f=q.rotation.y+a;return CAM([p.x+Math.sin(f)*d,p.y+1.25,p.z+Math.cos(f)*d],[p.x,p.y+u,p.z],34)};rig.mode="third";0`);
await g.ru(60);
if(W==='hero'){say('H',await g.ev(`(()=>{const H=gcaSkin.of(hero.model);return H&&[H.bad,H.type,Object.keys(H.parts).join()]})()`));
g.save(await g.ev('near(hero.root,3,.4,.8)'),P+'1');g.save(await g.ev('near(hero.root,3,2.6,.8)'),P+'2');
const gun=id=>g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('${id}')})()`);
await gun('m4');await g.ru(40);g.save(await g.ev('near(hero.root,2.2,-.9)'),P+'3');await gun('glock');await g.ru(30);g.save(await g.ev('near(hero.root,2.2,-.9)'),P+'4');}
else{await g.ev(`window.CP=[gcaPolice.spawnCop(6,'chase'),gcaPolice.spawnCop(8,'chase',true)];0`);await g.ru(60);
g.save(await g.ev('near(CP[0].root,2.8,.3)'),P+'1');g.save(await g.ev('near(CP[1].root,2.8,.3)'),P+'2');
say('peds',await g.ev(`(()=>{const L=cityPedestrians.people.filter(p=>p.model&&p.root.visible&&!CP.includes(p));window.PD=L;return L.map(p=>{const H=gcaSkin.of(p.model);return [H&&H.type.join(),H&&H.worn.map(m=>m.name).join()]})})()`));
for(const i of [0,1,2,3])g.save(await g.ev(`near(PD[${i}%PD.length].root,2.8,.3)`),P+(3+i));}
say('tri',await g.ev('(()=>{renderer.info.autoReset=true;renderer.render(scene,camera);return [renderer.info.render.triangles,renderer.info.render.calls]})()'));}

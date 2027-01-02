// police and soldier close up
export default async(g,say)=>{await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95)=>{const c=new THREE.PerspectiveCamera(30,1,.05,600),p=q.position,f=q.rotation.y+a;c.position.set(p.x+Math.sin(f)*d,p.y+1.2,p.z+Math.cos(f)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.setSize(700,700);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.CP=[gcaPolice.spawnCop(5,'chase'),gcaPolice.spawnCop(6,'chase'),gcaPolice.spawnCop(7,'chase',true)];0`);
for(let i=0;i<30;i++){await g.ru(3);await new Promise(r=>setTimeout(r,80));}
for(const i of [0,1,2]){g.save(await g.ev(`near(CP[${i}].root,2.5,.45)`),'cp'+i);g.save(await g.ev(`near(CP[${i}].root,2.5,-1.3)`),'cq'+i);}
say(await g.ev(`CP.map(c=>[c.gun&&c.gun.visible,c.baton&&c.baton.visible,c.taserObj&&c.taserObj.visible,c.state])`));}

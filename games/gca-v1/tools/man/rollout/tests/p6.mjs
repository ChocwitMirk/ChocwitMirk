export default async(g,say)=>{const P=process.env.P;
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ev(`window.near=(q,d=2.4,a=.5,u=.95)=>{const c=new THREE.PerspectiveCamera(34,16/9,.05,600),p=q.position,f=q.rotation.y+a;c.position.set(p.x+Math.sin(f)*d,p.y+1.25,p.z+Math.cos(f)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.CP=[gcaPolice.spawnCop(6,'chase'),gcaPolice.spawnCop(8,'chase',true)];0`);await g.ru(40);
g.save(await g.ev('near(CP[0].root,2.6,.3)'),P+'1');g.save(await g.ev('near(CP[1].root,2.6,.3)'),P+'2');
say('rs',await g.ev('(()=>{const o=[];hero.root.traverse(m=>{if(m.isMesh&&m.visible)o.push([m.name||m.type,m.receiveShadow,m.isSkinnedMesh])});return JSON.stringify(o)})()'));say('peds',await g.ev(`(()=>{const L=cityPedestrians.people.filter(p=>p.model&&p.root.visible&&!CP.includes(p));window.PD=L;return L.map(p=>[p.headBone&&+p.headBone.scale.y.toFixed(2),!!p.gang,p.height])})()`));
for(const i of [0,1,2,3,4,5])g.save(await g.ev(`near(PD[${i}%PD.length].root,2.5,.3)`),P+(3+i));
say('hs',await g.ev(`(()=>{const o={};scene.traverse(b=>{if(b.isBone&&b.name==='spine005'){const k=b.scale.y.toFixed(2);o[k]=(o[k]||0)+1}});return o})()`));}

// the player with each of IDS in the real game: front right and left, close
export default async(g,say)=>{const P=process.env.P||'gm',ids=(process.env.IDS||'bat').split(',');
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40&&!await g.ev('gcaSkin.on');i++)await new Promise(r=>setTimeout(r,250));
await g.ev(`window.CAM=(p,l,f=35)=>{const c=new THREE.PerspectiveCamera(f,1,.05,600);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};window.near=(q,d=2.4,a=.5,u=.95)=>{const p=q.position,f=q.rotation.y+a;return CAM([p.x+Math.sin(f)*d,p.y+1.25,p.z+Math.cos(f)*d],[p.x,p.y+u,p.z],34)};rig.mode="third";0`);await g.ru(30);
let k=0;for(const id of ids){if(id[0]==='!')await g.ev(id.slice(1).replace(/;/g,',')+';0');else await g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('${id}')})()`);await g.ru(+process.env.F||40);
g.save(await g.ev('near(hero.root,2.3,-.7)'),P+k+'a');g.save(await g.ev('near(hero.root,2.3,.9)'),P+k+'b');say(id,await g.ev('[cityEquipped,gcaSkin.of(hero.model).pose]'));k++;}}

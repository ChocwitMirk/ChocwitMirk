import fs from 'fs';
export default async(g,say)=>{const s=fs.readFileSync('/tmp/w/node/play.mjs','utf8');
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
say('ids',await g.ev('Object.keys(GCA_GUN).join()'));
await g.ev(`window.CAM=(p,l,f=35)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};rig.mode="third";0`);
let n=0;for(const id of ['m4','shotgun','glock'])for(const a of [0,1]){await g.ev(`(async()=>{const h=gcaArms.has;gcaArms.has=()=>true;await selectCityWeapon('${id}');})()`).catch(e=>say(e.message.slice(0,90)));await g.ev(`input.mouse=input.mouse||{};gcaGun.forceAim=${a};0`);await g.ru(40);if(!a)say(id,await g.ev('[cityEquipped,gcaGun.hold]'));
if(!a)g.save(await g.ev(`(()=>{const p=ctrl.pos,f=hero.root.rotation.y-.9;return CAM([p.x+Math.sin(f)*2.4,p.y+1.3,p.z+Math.cos(f)*2.4],[p.x,p.y+.85,p.z],36)})()`),'gun'+(n++));}}

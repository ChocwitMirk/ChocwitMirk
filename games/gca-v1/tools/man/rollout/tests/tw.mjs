import fs from 'fs';
export default async(g,say)=>{const P=process.env.P||'tw';
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ru(40);say('town');
await g.ev(fs.readFileSync('/tmp/w/new/man.js','utf8').replace('const gcaMan =','window.gcaMan =')+';0');await g.ev(`(async()=>{await gcaMan.load();return 1})()`);
await g.ev(`window.OLDM=[];hero.root.traverse(o=>{if(o.isMesh)OLDM.push(o)});window.MAN=gcaMan.dress(hero.root,{wear:${process.env.WEAR||"{jeans:'#3f4d66',tee:'#c9c6bf',shoe:'#c8202a'}"}});window.NEWM=Object.values(MAN.parts).concat(MAN.eyes);window.sw=n=>{for(const o of OLDM)o.layers.set(n?30:0);for(const o of NEWM)o.layers.set(n?0:30)};
window.near=(q,d=2.4,a=.5,u=.95,f=34,h=1.0)=>{const c=new THREE.PerspectiveCamera(f,1280/900,.05,600),p=q.position,t=q.rotation.y+a;c.position.set(p.x+Math.sin(t)*d,p.y+h,p.z+Math.cos(t)*d);c.lookAt(p.x,p.y+u,p.z);c.updateMatrixWorld(true);const o=new THREE.Vector2();renderer.getSize(o);renderer.setSize(1280,900,false);renderer.shadowMap.needsUpdate=true;renderer.render(scene,c);const s=renderer.domElement.toDataURL('image/jpeg',.93);renderer.setSize(o.x,o.y,false);return s};0`);
const two=async(n,...a)=>{for(const k of [0,1]){await g.ev(`sw(${k});0`);g.save(await g.ev(`near(hero.root,${a.join()})`),P+n+k)}};

await g.ev(`(async()=>{gcaArms.has=()=>true;await selectCityWeapon('m4')})()`);await g.ru(40);await g.ev('MAN.hands("grip");0');await two('g',4.4,-.55,.72,22);say('tri',await g.ev('renderer.info.render.triangles'));
}

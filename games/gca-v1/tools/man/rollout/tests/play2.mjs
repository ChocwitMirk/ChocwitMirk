// in the real game: town animals near the hero, then the farm
export default async(g,say)=>{const PP=process.env.P||'pl';await g.ev('{const n=document.getElementById("pname");if(n){n.value="Tester";n.dispatchEvent(new Event("input",{bubbles:true}));n.dispatchEvent(new Event("change",{bubbles:true}));}gcaHome.go?0:0;gcaHome.play();}0');
const fr=async(n,d)=>{for(let i=0;i<n;i+=8){await g.ru(Math.min(8,n-i),d&&i+8>=n);}};
await g.ev(`window.land=()=>{const p=ctrl.pos;return {x:p.x,y:p.y,z:p.z,dr:!!gcaDrop.on,g:ctrl.grounded}};0`);
for(let i=0;i<90;i++){await fr(24);const l=await g.ev('land()');if(i%5===0)say('wait',await g.ev('({s:hud.started,home:gcaHome.on,x:ctrl.pos.x,y:ctrl.pos.y,z:ctrl.pos.z,t:performance.now()|0,hero:hero.root.visible})'));await new Promise(r=>setTimeout(r,60));if(i>6&&l.g&&!l.dr&&await g.ev('hud.started&&!gcaHome.on')){say('landed',l);break;}}
await g.ev(`window.AN=[];(async()=>{for(const [k,b] of [['dog','husky'],['dog','corgi'],['cat','tabby'],['dog','dalmatian'],['cat','siamese']]){let a=null;for(let i=0;i<30&&!a;i++)a=await gcaCritters.spawn(k,undefined,undefined,0,b);AN.push(a);}})()`);
say('an',await g.ev('AN.map(a=>a&&a.breed)'));
await g.ev(`window.dir=()=>{const d=camera.getWorldDirection(new THREE.Vector3());return Math.atan2(d.x,d.z)};0`);say('cam',await g.ev('({yaw:rig.yaw,d:dir(),mode:rig.mode,blend:rig.blend})'));await g.ev('rig.mode="third";0');await fr(40);
await g.ev(`AN.forEach((a,i)=>{if(!a)return;const u=(i-2)*.75,y=dir(),d=2.6;a.x=ctrl.pos.x+Math.sin(y)*d+Math.cos(y)*u;a.z=ctrl.pos.z+Math.cos(y)*d-Math.sin(y)*u;a.y=world.surfaceAt(a.x,a.z,ctrl.pos.y+1).h;a.yaw=a.goal=y+Math.PI+.5;a.state=['sit','idle','sit','idle','graze'][i];a.timer=9;});window.C0=gcaCritters.debug();0`);
await fr(70);
await g.ev(`window.CAM=(p,l,f=35)=>{const c=new THREE.PerspectiveCamera(f,16/9,.05,600);c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld(true);renderer.render(scene,c);return renderer.domElement.toDataURL('image/jpeg',.92)};0`);
const P=PP;
g.save(await g.ev('(()=>{const y=dir(),p=ctrl.pos,s=Math.sin(y),c=Math.cos(y);return CAM([p.x+s*.3-c*.2,p.y+.75,p.z+c*.3+s*.2],[p.x+s*2.7,p.y+.18,p.z+c*2.7],46)})()'),P+'1');
g.save(await g.ev('(()=>{const y=dir(),p=ctrl.pos,s=Math.sin(y),c=Math.cos(y);return CAM([p.x+s*2.6+c*.9,p.y+1.3,p.z+c*2.6-s*.9],[p.x,p.y+.85,p.z],40)})()'),P+'2');
say('dbg',await g.ev('gcaCritters.debug().animals.map(a=>a.kind+" "+a.state)'));
await g.ev('gcaCritters.hitAnimal(AN[0],2,4,1,8,{x:ctrl.pos.x,z:ctrl.pos.z},null)');for(let i=0;i<30;i++){await fr(16);if(!await g.ev('!!AN[0].rag'))break;}say('up',await g.ev('AN[0].state'));
// with a gun, aiming and not; then everyone in town nearby
await g.ev('selectCityWeapon("pistol");0');await fr(40);
g.save(await g.ev('(()=>{const y=dir(),p=ctrl.pos,s=Math.sin(y),c=Math.cos(y);return CAM([p.x+s*2.2+c*1.3,p.y+1.3,p.z+c*2.2-s*1.3],[p.x,p.y+.85,p.z],40)})()'),P+'3');
await g.ev('rig.mode="first";0');await fr(40,true);g.save(await g.ev('(()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL("image/jpeg",.9)})()'),P+'4');await g.ev('rig.mode="third";selectCityWeapon("");0');
say('peds',await g.ev('cityPedestrians.people.filter(p=>p.model&&p.root.visible).length'));
g.save(await g.ev('(()=>{const L=cityPedestrians.people.filter(p=>p.model&&p.root.visible).sort((a,b)=>Math.hypot(a.root.position.x-ctrl.pos.x,a.root.position.z-ctrl.pos.z)-Math.hypot(b.root.position.x-ctrl.pos.x,b.root.position.z-ctrl.pos.z));const p=L[0].root,f=p.rotation.y;return CAM([p.position.x+Math.sin(f+.4)*3,p.position.y+1.3,p.position.z+Math.cos(f+.4)*3],[p.position.x,p.position.y+.8,p.position.z],40)})()'),P+'5');
await g.ev(`ctrl.reset({x:gcaFarm.CX-14*1.2,y:world.terrainHeight(gcaFarm.CX,gcaFarm.CZ)+.1,z:gcaFarm.CZ+10},.6);0`);for(let i=0;i<30&&await g.ev('gcaFarm.F.animals.length')<10;i++)await fr(8);await fr(30);
await g.ev(`gcaFarm.F.animals.forEach((A,i)=>{const u=((i%5)-2)*2.1,d=i<5?0:-3.2;A.x=ctrl.pos.x-gcaFarm.CX+u;A.z=ctrl.pos.z-gcaFarm.CZ-5+d;A.hx=A.x;A.hz=A.z;A.yaw=A.way=(i%2?.6:-.6);A.state='idle';A.t=9;});0`);await fr(40);
g.save(await g.ev('CAM([ctrl.pos.x,ctrl.pos.y+1.9,ctrl.pos.z+3.5],[ctrl.pos.x,ctrl.pos.y+.55,ctrl.pos.z-6],46)'),P+'6');
}

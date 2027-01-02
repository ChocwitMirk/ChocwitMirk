// in the real game: town animals near the hero, then the farm
export default async(g,say)=>{const PP=process.env.P||'pl';await g.ev('{const n=document.getElementById("pname");if(n){n.value="Tester";n.dispatchEvent(new Event("input",{bubbles:true}));n.dispatchEvent(new Event("change",{bubbles:true}));}gcaHome.go?0:0;gcaHome.play();}0');
const fr=async(n,d)=>{for(let i=0;i<n;i+=8){await g.ru(Math.min(8,n-i),d&&i+8>=n);}};
await g.ev(`window.land=()=>{const p=ctrl.pos;return {x:p.x,y:p.y,z:p.z,dr:!!gcaDrop.on,g:ctrl.grounded}};0`);
for(let i=0;i<90;i++){await fr(24);const l=await g.ev('land()');if(i%5===0)say('wait',await g.ev('({s:hud.started,home:gcaHome.on,x:ctrl.pos.x,y:ctrl.pos.y,z:ctrl.pos.z,t:performance.now()|0,hero:hero.root.visible})'));await new Promise(r=>setTimeout(r,60));if(i>6&&l.g&&!l.dr&&await g.ev('hud.started&&!gcaHome.on')){say('landed',l);break;}}
await g.ev(`window.AN=[];(async()=>{for(const [k,b] of [['dog','husky'],['dog','corgi'],['cat','tabby'],['dog','dalmatian'],['cat','siamese']]){let a=null;for(let i=0;i<30&&!a;i++)a=await gcaCritters.spawn(k,undefined,undefined,0,b);AN.push(a);}})()`);
say('an',await g.ev('AN.map(a=>a&&a.breed)'));
await g.ev(`window.dir=()=>{const d=camera.getWorldDirection(new THREE.Vector3());return Math.atan2(d.x,d.z)};0`);say('cam',await g.ev('({yaw:rig.yaw,d:dir(),mode:rig.mode,blend:rig.blend})'));await g.ev('rig.mode="third";0');await fr(40);
await g.ev(`AN.forEach((a,i)=>{if(!a)return;const u=(i-2)*.75,y=dir(),d=2.6;a.x=ctrl.pos.x+Math.sin(y)*d+Math.cos(y)*u;a.z=ctrl.pos.z+Math.cos(y)*d-Math.sin(y)*u;a.y=world.surfaceAt(a.x,a.z,ctrl.pos.y+1).h;a.yaw=a.goal=y+Math.PI+.5;a.state=['sit','idle','sit','idle','graze'][i];a.timer=9;});window.C0=gcaCritters.debug();0`);
await fr(70);const snap=async n=>g.save(await g.ev('(()=>{renderer.render(scene,camera);return renderer.domElement.toDataURL("image/jpeg",.9)})()'),PP+n);await snap('1');
say('dbg',await g.ev('gcaCritters.debug()'));
// knock one over, let it get up and run
await g.ev('gcaCritters.hitAnimal(AN[0],2,4,1,8,{x:ctrl.pos.x,z:ctrl.pos.z},null)');await fr(24);await snap('2');for(let i=0;i<40;i++){await fr(16);if(!await g.ev('!!AN[0].rag'))break;}await fr(40);say('clock',await g.ev('({age:AN[0].rag&&AN[0].rag.age,sl:AN[0].rag&&AN[0].rag.sleep,down:AN[0].rag&&AN[0].rag.down})'));say('up',await g.ev('({rag:!!AN[0].rag,st:AN[0].state,hipY:AN[0].beast.b.Hips.position.y,d:Math.hypot(AN[0].x-ctrl.pos.x,AN[0].z-ctrl.pos.z)})'));
// the farm
await g.ev(`ctrl.reset({x:gcaFarm.CX-14*1.2,y:world.terrainHeight(gcaFarm.CX,gcaFarm.CZ)+.1,z:gcaFarm.CZ+10},.6);rig.yaw=.9;rig.pitch=-.1;0`);for(let i=0;i<30&&await g.ev('gcaFarm.F.animals.length')<10;i++)await fr(8);
await g.ev(`gcaFarm.F.animals.forEach((A,i)=>{const y=dir(),u=((i%5)-2)*2.2,d=i<5?5.5:8.5;A.x=ctrl.pos.x-gcaFarm.CX+Math.sin(y)*d+Math.cos(y)*u;A.z=ctrl.pos.z-gcaFarm.CZ+Math.cos(y)*d-Math.sin(y)*u;A.hx=A.x;A.hz=A.z;A.yaw=A.way=y+Math.PI+(i%2?.8:-.7);A.state=i%3?'idle':'walk';A.t=3;});0`);await fr(60);await snap('3');
say('farm',await g.ev('gcaFarm.F.animals.map(a=>[a.a.name,a.state,+a.x.toFixed(1),+a.z.toFixed(1)])'));
}

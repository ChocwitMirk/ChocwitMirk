// a busy street: triangles, draw calls, time per frame; old and new side by side
export default async(g,say)=>{await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
for(let i=0;i<40;i++){await g.ru(6);await new Promise(r=>setTimeout(r,60));}
await g.ev(`gcaBots.prepare();{let q=5;const R=Math.random;Math.random=()=>(q=q*16807%2147483647)/2147483647;window.hs=gcaBots.deal(16).map(C=>gcaBots.body(C));Math.random=R}
window.pl=()=>{const p=ctrl.pos;hs.forEach((b,i)=>{b.root.visible=true;const a=rig.yaw,f=3+i*2.6,s=(i%3-1)*1.6;b.view.update(1/60,{x:p.x+Math.sin(a)*f+Math.cos(a)*s,y:p.y,z:p.z+Math.cos(a)*f-Math.sin(a)*s,facing:a+Math.PI,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});gcaBody.set(b.model,null,null)})};0`);
for(let i=0;i<30;i++){await g.ev('pl();0');await g.ru(2);await new Promise(r=>setTimeout(r,60));}
const f=v=>g.ev(`(()=>{const r=renderer;hs.forEach(b=>b.root.visible=${v});r.info.autoReset=false;r.info.reset();r.render(scene,camera);const o=[r.info.render.triangles,r.info.render.calls];r.info.autoReset=true;return o})()`);
const a=await f(true),b=await f(false);say(process.env.P,'with 16 people',a,'without',b,'each',[(a[0]-b[0])/16|0,(a[1]-b[1])/16]);
await f(true);say(process.env.P,'js ms/frame',await g.ev(`(()=>{const t=Date.now();for(let i=0;i<60;i++){pl();gcaBody.tick(1/60)}return (Date.now()-t)/60})()`));
g.save(await g.ev('renderer.setSize(1600,900),renderer.render(scene,camera),renderer.domElement.toDataURL("image/jpeg",.92)'),process.env.P);}

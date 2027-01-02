// story mode, live: fake sound clock that follows the game's clock
export default async(g,say)=>{
await g.ev('{const n=document.getElementById("pname");n.value="Tester";gcaHome.S;settings.data.gcaMatch=Object.assign(settings.data.gcaMatch||{},{mode:"story",who:"bots"});gcaHome.refresh();gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
say('town',await g.ev('({story:gcaFolk.S.story,t:gcaFolk.S.t,next:gcaFolk.S.next,ctx:!!sfx.ctx,free:hud.started})'));
// voice stand-in: same class, clock = game clock
await g.ev(`{const V=gcaFolk.Voice.prototype;Object.defineProperty(V,'at',{get(){return this.on?this.pos+(performance.now()-this.t0)/1000:this.pos}});V.play=function(){if(this.on)return false;this.t0=performance.now();this.on=true;this.end=null;return true};V.stop=function(to){if(!this.on)return;this.pos=to!==undefined?to:this.at;this.on=false};const T=V.tick;V.tick=function(p,dt){if(!this.on)return;const a=this.at;if(this.end&&a>=this.end[0]){this.stop(this.end[1]);return}if(a>=this.len-.05)this.stop(this.len)};}0`);
await g.ev(`window.near=(x,y,z,d,a,h,u,f)=>{const c=new THREE.PerspectiveCamera(f,1280/800,.05,900);c.position.set(x+Math.sin(a)*d,y+h,z+Math.cos(a)*d);c.lookAt(x,y+u,z);c.updateMatrixWorld(true);const o=new THREE.Vector2();renderer.getSize(o);renderer.setSize(1440,900,false);renderer.shadowMap.needsUpdate=true;renderer.render(scene,c);const s=renderer.domElement.toDataURL('image/jpeg',.94);renderer.setSize(o.x,o.y,false);return s};0`);
const st=()=>g.ev(`{const p=gcaFolk.now;if(!p)({t:+gcaFolk.S.t.toFixed(1),made:Object.keys(gcaFolk.S.made),next:gcaFolk.S.next[0]});else{if(p.f.v)p.f.v.buf=1;({k:p.folk,mode:p.mode,d:+Math.hypot(p.x-ctrl.pos.x,p.z-ctrl.pos.z).toFixed(1),y:+(p.y-ctrl.pos.y).toFixed(2),v:p.f.v&&[p.f.v.on,+p.f.v.at.toFixed(1)],stuck:+p.f.stuck.toFixed(1),cool:p.f.cool,done:p.f.done,dog:p.f.dog&&+Math.hypot(p.f.dog.x-p.x,p.f.dog.z-p.z).toFixed(2)})}}`);
await g.ev('if(!sfx.ctx)sfx.ctx={currentTime:0,decodeAudioData:async()=>1};0').catch(e=>say('ctx',e.message));
let n=0;for(let i=0;i<40;i++){await g.ru(20);const q=await st();if(q.v&&q.v[0]&&++n==2)break}await g.ev('window.Q=gcaFolk.now;0');say(await st());
const pic=async n=>{for(const[k,d,a,h,u,f]of[['a',2.4,-.3,.9,.6,38],['b',1.3,-.9,.75,.62,38],['c',2.2,-2.2,1,.5,40]])g.save(await g.ev(`near(Q.x-Math.cos(Q.yaw)*.35,Q.y,Q.z+Math.sin(Q.yaw)*.35,${d},Q.yaw+${a},${h},${u},${f})`),'le'+n+k)};
await pic(0);await g.ru(240);await pic(1);
// somebody else with a dog
say(await g.ev(`(async()=>{for(let i=0;i<40;i++){const d=cityPedestrians.dogs.find(d=>d.owner&&d.r&&d.r.root);if(d){window.Q=d.owner;window.DD=d;return 'dog walker'}await new Promise(r=>setTimeout(r,50))}const p=cityPedestrians.people.find(p=>p.civ&&!p.f&&!p.dog);if(p&&cityPedestrians._walkDog){window.Q=p;await cityPedestrians._walkDog(p);window.DD=p.dog;return 'made'}return 'none'})()`));
await g.ru(200);await pic(2);
}

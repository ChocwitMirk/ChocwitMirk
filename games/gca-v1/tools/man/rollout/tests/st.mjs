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
let n=0,gone=0;for(let i=0;i<60;i++){await g.ru(30);const s=await st();if(s.v&&s.v[0]){n++;if(n===1)say('talks after',i/2,s);if(n===4){await g.ev('window.Q=gcaFolk.now;0');
for(const[n,d,a,h,u,f]of[['a',3.2,.5,1.1,.72,34],['b',2.2,-.9,.8,.6,40],['c',1.5,.3,1.35,1.18,34],['d',2.6,.35,1.25,.95,34]])g.save(await g.ev(`near(Q.x,Q.y,Q.z,${d},Q.yaw+${a},${h},${u},${f})`),'st'+n);say('shots')}
if(n===8){await g.ev('window.K0={x:ctrl.pos.x,z:ctrl.pos.z};ctrl.pos.x+=16;0');say('walked off',await st())}
if(n>8)n=100;}
if(i>20&&n>=8&&!gone&&s.v&&!s.v[0]){gone=1;say('paused',s);await g.ev('ctrl.pos.x=K0.x;ctrl.pos.z=K0.z;0');for(let k=0;k<20;k++){await g.ru(30);const q=await st();if(q.v&&q.v[0]){say('goes on',q);break}}
await g.ev('menu.show(true);0');await g.ru(30);say('menu',await st());await g.ev('menu.show(false);0');await g.ru(240);say('back',await st());
await g.ev('gcaFolk.now.f.v.stop(gcaFolk.now.f.v.len);0');await g.ru(200);say('over',await st());for(let k=0;k<50;k++){await g.ru(60);const q=await st();if(q.k!=='flood'){say('next one',k,q);if(q.k)break}}break}}
}

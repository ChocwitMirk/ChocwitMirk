import fs from 'fs';
export default async(g,say)=>{let src=fs.readFileSync('/tmp/w/node/st.mjs','utf8');
await g.ev('{const n=document.getElementById("pname");n.value="Tester";settings.data.gcaMatch=Object.assign(settings.data.gcaMatch||{},{mode:"story",who:"bots"});gcaHome.refresh();gcaHome.play();}0');
for(let i=0;i<90;i++){await g.ru(24);if(i>6&&await g.ev('hud.started&&!gcaHome.on&&!gcaDrop.on&&ctrl.grounded'))break;}
await g.ev(src.match(/await g\.ev\(`(\{const V=gcaFolk[\s\S]*?\}0)`\)/)[1]);
for(let i=0;i<8&&!await g.ev('!!gcaFolk.now');i++)await g.ru(60);
// how long until he talks, from many starts
for(let k=0;k<9;k++){let T=0;await g.ev(`{const p=gcaFolk.now;p.f.v.buf=1;const a=${k}>0&&gcaFolk._spot();if(a){p.x=a.x;p.y=a.y;p.z=a.z}p.f.v.stop(0);p.f.v.pos=0;p.f.stuck=0;p.f.cool=0;p.f.follow=9;p.f.walk=false;window.D0=Math.hypot(p.x-ctrl.pos.x,p.z-ctrl.pos.z)}0`);
for(;T<32;T++){await g.ru(60);if(await g.ev('gcaFolk.now.f.v.on'))break;}say(k,T,await g.ev('[+D0.toFixed(1),+Math.hypot(gcaFolk.now.x-ctrl.pos.x,gcaFolk.now.z-ctrl.pos.z).toFixed(1),gcaFolk.now.mode,gcaFolk.now.f.stuck]'));}
}

import {PAGE} from './gal.mjs';
// running / crouching people and every costume
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{let q=11;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647;}}window.B=[];{const L=gcaBots.deal(24),C=DDW.ITEMS.filter(i=>i.slot==='costume'&&i.id!=='costume-none').map(i=>i.id);window.CN=C;L.forEach((l,i)=>{if(i>=12){if(!C[i-12])return;l.dd.costume=C[i-12];}else{l.look.build=[-1,0,1][i%3];if(i%4===3)l.dd.top='top-hoodie-pink';if(i%4===2)l.dd.bottoms='bottoms-briefs';}const p=G.body(l,(i%6-2.5)*1.1,i<12?-60*(i/6|0):-120-60*((i-12)/6|0),.5*(i%3-1));B.push(p);});}0`);
await new Promise(r=>setTimeout(r,1500));
await g.ev(`for(let f=0;f<40;f++)B.forEach((p,i)=>{const r=i<12?5:0;p.view.update(.025,{x:p.root.position.x,y:0,z:p.root.position.z,facing:p.root.rotation.y,speed:r,vx:Math.sin(p.root.rotation.y)*r,vz:Math.cos(p.root.rotation.y)*r,vy:0,grounded:true,airTime:0});});for(const p of B)p.root.updateMatrixWorld(true);0`);
say('costumes',await g.ev('CN.join()'));
for(let k=0;k<4;k++)g.save(await g.ev(`B.forEach((p,i)=>p.root.visible=(i/6|0)===${k});G.shot(1900,720,[0,.95,${-60*k+6}],[0,.68,${-60*k}],24)`),(process.env.P||'')+'r'+k);for(const [n,i] of [['rz1',9],['rz2',10]]){await g.ev('B.forEach((p,k)=>p.root.visible=k==='+i+');0');g.save(await g.ev(`(()=>{const p=B[${i}].root.position;return G.shot(1000,700,[p.x+.3,1.5,p.z+1.9],[p.x,.95,p.z],26)})()`),(process.env.P||'')+n);}say('shot')}

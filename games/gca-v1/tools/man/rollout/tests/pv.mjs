// vests, and beards
import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<80&&!await g.ev('gcaSkin.on&&gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
const mk=(L)=>`{for(const p of window.B||[])G.S.remove(p.root);window.B=[];const L=[${L.join()}];L.forEach((C,i)=>{const p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;for(let k=0;k<30;k++)p.view.update(1/60,{x:(i-2)*.9,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});gcaSkin.now(p.model);p.root.updateMatrixWorld(true);gcaBody.set(p.model,null,null);p.root.updateMatrixWorld(true);B.push(p)})}0`;
const o=(f,b,m,j,t,x={},face={})=>`{female:${f},look:{skin:'#d09a70',build:${b},height:1,muscle:${m}},dd:{costume:'${x.c||'costume-none'}',jacket:'${j}',top:'${t}',bottoms:'bottoms-jeans',shoes:'shoes-white',extras:'extras-none',hair:'hair-buzz',hairColor:'#2a1c14',face:gcaFace.clean(${JSON.stringify(face)})}}`;
await g.ev(mk([o(false,0,1,'jacket-none','top-white',{c:'costume-cop'}),o(false,1,0,'jacket-none','top-white',{c:'costume-cop'}),o(false,0,0,'jacket-denim','top-white'),o(true,0,0,'jacket-punk','top-black'),o(false,-.9,0,'jacket-leopard','top-hoodie-grey')]));
await g.ev('G.shot(400,200,[0,.95,6.2],[0,.75,0],23)');await new Promise(r=>setTimeout(r,2500));
g.save(await g.ev(`G.shot(2000,700,[.6,1.15,5.2],[0,.85,0],19)`),'pv0');
await g.ev(mk(['stubble','moustache','goatee','full','strap'].map(b=>o(false,0,0,'jacket-none','top-white',{},{eyes:'almond',brows:'thick',nose:'straight',mouth:'calm',beard:b}))));
await g.ev('G.shot(400,200,[0,.95,6.2],[0,.75,0],23)');await new Promise(r=>setTimeout(r,1000));
g.save(await g.ev(`G.shot(2000,500,[.3,1.2,5],[0,1.14,0],13)`),'pv1');say('ok');}

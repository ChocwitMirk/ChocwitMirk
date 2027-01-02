import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{let q=11;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647;}}window.B=[];{const L=gcaBots.deal(6);L.forEach((l,i)=>{l.look.build=[-1,0,1][i%3];l.dd.top='top-tank-black';l.dd.costume='costume-none';l.dd.jacket='jacket-none';l.dd.extras='extras-none';B.push(G.body(l,(i%3-1)*1.3,i<3?0:-60,0))})}0`);
await new Promise(r=>setTimeout(r,1200));
await g.ev(`for(let f=0;f<40;f++)B.forEach((p,i)=>{if(f<28+i*2){const r=i<3?1.5:5;p.view.update(.025,{x:p.root.position.x,y:0,z:p.root.position.z,facing:0,speed:r,vx:0,vz:r,vy:0,grounded:true,airTime:0})}});for(const p of B)p.root.updateMatrixWorld(true);0`);
for(const k of [0,1])g.save(await g.ev(`G.shot(1500,560,[0,1.1,${-60*k+4.4}],[0,.95,${-60*k}],15)`),process.env.P+k)}

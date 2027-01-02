import {PAGE} from './gal.mjs';
// close looks at a few bodies: S = JSON of [top,bottoms,build,extras,ry,x-target offsets...]; V = [[name, i, [dx,y,dz], [lx,ly,lz], fov]]
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`window.B=[];{let q=7;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};const L=gcaBots.deal(6);${process.env.S}.forEach((o,i)=>{const l=L[i];l.look.build=o[2]||0;l.look.height=1;const X=o[3]==='CHAIN'?DDW.ITEMS.find(i=>i.slot==='extras'&&i.value&&i.value.goldchain).id:o[3]||'extras-none';Object.assign(l.dd,{costume:o[5]||'costume-none',hair:o[6]||'hair-bald',top:o[0],bottoms:o[1],extras:X,jacket:o[4]||'jacket-none'});B.push(G.body(l,i*3,0,0))})}0`);
await new Promise(r=>setTimeout(r,800));
await g.ev(`for(const p of B){p.view.update(.016,{x:p.root.position.x,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
for(const [n,i,d,l,f] of JSON.parse(process.env.V))g.save(await g.ev(`G.shot(800,560,[${i*3+d[0]},${d[1]},${d[2]}],[${i*3+l[0]},${l[1]},${l[2]}],${f||24})`),process.env.P+n)}

import mn from './mn.mjs';
// a short film: turn round standing, walk, run, in boxers or dressed
export default async(g,say)=>{process.env.VW='';await mn(g,say);const P=process.env.P||'mo';
await g.ev(`window.STEP=(o)=>{B.view.update(1/24,Object.assign({x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0},o));B.root.position.x=B.root.position.z=0;B.root.updateMatrixWorld(true);0};0`);
let n=0;const seg=[[72,{}],[48,{speed:2,vz:2}],[48,{speed:6.5,vz:6.5}]];let a=-.3;
for(const [k,o] of seg)for(let i=0;i<k;i++){a+=k===72?6.283/72:.014;g.save(await g.ev(`(STEP(${JSON.stringify(o)}),G.shot(600,760,[${(Math.sin(a)*7).toFixed(3)},1.1,${(Math.cos(a)*7).toFixed(3)}],[0,.69,0],13.5))`),'f/'+P+String(n++).padStart(3,'0'))}
say('ok',n)}

import mn from './mn.mjs';
export default async(g,say)=>{process.env.VW='';await mn(g,say);const P=process.env.P||'an';
await g.ev(`window.STEP=(n,o)=>{for(let i=0;i<n;i++){B.view.update(1/60,Object.assign({x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0},o));B.root.updateMatrixWorld(true)}B.root.position.set(0,B.root.position.y,0);B.root.updateMatrixWorld(true);0};0`);
const S=[['walk',{speed:2,vz:2},37],['run',{speed:6.5,vz:6.5},41],['run2',{speed:6.5,vz:6.5},11],['jump',{grounded:false,airTime:.3,vy:3},30],['aim',{speed:0,armed:true,aiming:true},40]];
for(const [n,o,k] of S){await g.ev(`STEP(${k},${JSON.stringify(o)})`);for(const [v,p] of [['a',[3.2,1.0,5]],['b',[-5,1.1,-2.6]]])g.save(await g.ev(`G.shot(560,760,${JSON.stringify(p)},[0,.68,0],16)`),P+n+v)}
say('ok')}

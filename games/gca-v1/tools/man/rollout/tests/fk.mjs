import {PAGE} from './gal.mjs';
// the six people in a row, and the dog close up
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev('gcaBeasts.load().then(()=>{window.BR=1});0');
say(await g.ev(`{window.B=[];let i=0;for(const k in gcaFolk.WHO){const W=gcaFolk.WHO[k],C={female:!!W.female,elder:!!W.elder,look:W.look,shirt:W.shirt,dd:{...W.dd,face:gcaFace.clean(W.dd.face)}},p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;p.root.position.set((i-2.5)*.95,0,0);B.push(p);i++}B.length}`));
await new Promise(r=>setTimeout(r,1800));
await g.ev(`for(const p of B){p.view.update(.016,{x:p.root.position.x,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(1900,800,[0,.95,6.2],[0,.75,0],23)`),'fk0');
g.save(await g.ev(`G.shot(1900,800,[-2.37+.35,1.15,2.6],[-2.37+.35,1,0],23)`),'fk1');
for(const[n,x,a,y,d]of[['fk2',0,.9,1.18,1.5],['fk3',0,2.9,1.18,1.5],['fk4',5,-.3,1.25,1.6],['fk5',3,.4,1.1,2]])g.save(await g.ev(`{const x=B[${x}].root.position.x;G.shot(950,800,[x+Math.sin(${a})*${d},${y+.1},Math.cos(${a})*${d}],[x,${y-.12},0],26)}`),n);say('ok')}

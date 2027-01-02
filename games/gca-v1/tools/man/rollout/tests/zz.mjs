import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{const l=gcaBots.deal(1)[0];l.look.build=0;l.look.height=1;l.look.skin='#f0b98a';Object.assign(l.dd,{costume:'costume-none',hair:'hair-bald',top:'gca-top-none',bottoms:'bottoms-briefs',extras:'extras-none',jacket:'jacket-none'});window.B=G.body(l,0,0,0);window.BB=null;B.root.traverse(o=>{if(!BB&&o.isSkinnedMesh&&!o.userData.outfit)BB=o})}0`);await new Promise(r=>setTimeout(r,600));
await g.ev(`B.view.update(.016,{x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});B.root.updateMatrixWorld(true);0`);
const v=[['a',[.3,1.05,1.2],[.14,.93,0],14],['b',[.5,1.4,.9],[.22,1.0,0],14],['c',[.1,1.1,-1.3],[.14,.95,0],16]];
for(const [n,p,l,f] of v)g.save(await g.ev(`G.shot(660,560,${JSON.stringify(p)},${JSON.stringify(l)},${f})`),'y'+n);
await g.ev(`[].concat(BB.material).forEach(m=>{m.wireframe=true});0`);for(const [n,p,l,f] of v)g.save(await g.ev(`G.shot(660,560,${JSON.stringify(p)},${JSON.stringify(l)},${f})`),'y'+n+'w');
}

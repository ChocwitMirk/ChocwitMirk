// the shoulder of a vest, close
import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<80&&!await g.ev('gcaSkin.on&&gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{const C={look:{skin:'#d09a70',build:0,height:1,muscle:1},dd:{costume:'costume-none',jacket:'jacket-leopard',top:'top-white',bottoms:'bottoms-jeans',shoes:'shoes-white',extras:'extras-none',hair:'hair-buzz',face:gcaFace.clean({})}},p=gcaBots.body(C);window.p=p;G.S.add(p.root);p.root.visible=true;for(let k=0;k<30;k++)p.view.update(1/60,{x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});gcaSkin.now(p.model);p.root.updateMatrixWorld(true);gcaBody.set(p.model,null,null);p.root.updateMatrixWorld(true)}0`);
await g.ev('G.shot(400,200,[0,.95,6.2],[0,.75,0],23)');await new Promise(r=>setTimeout(r,2000));
g.save(await g.ev(`G.shot(900,700,[1.2,1.7,2.2],[.1,.95,0],14)`),'ps0');g.save(await g.ev(`G.shot(900,700,[1,1.7,-2.4],[.05,.95,0],14)`),'ps1');
say(await g.ev(`gcaSkin.of(p.model)?Object.entries(gcaSkin.of(p.model).parts).map(([n,m])=>n+':'+m.geometry.index.count/3).join(' '):0`));}

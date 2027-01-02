import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));say('ready');
await g.ev(`window.LK=(dd,look)=>({look:{skin:'#e0a878',build:0,height:1,...look},dd:{hair:'studio-hair-short_crop',hairColor:'#3b2a1e',costume:'costume-none',top:'gca-top-none',jacket:'jacket-none',bottoms:'gca-bottoms-none',shoes:'gca-shoes-none',extras:'extras-none',...dd}});0`);
say('items',await g.ev(`DDW.ITEMS.filter(i=>i.slot!=='hair').map(i=>i.slot[0]+':'+i.id).join(' ')`));
await g.ev(`window.B=[];{const L=gcaBots.deal(12);L.forEach((l,i)=>{const p=G.body(l,(i%6-2.5)*.95,i<6?0:-60,.15*(i%3-1));B.push(p);});}0`);
await new Promise(r=>setTimeout(r,1500));
await g.ev(`for(const p of B){p.view.update(.016,{x:p.root.position.x,y:0,z:p.root.position.z,facing:p.root.rotation.y,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(1800,760,[0,1.1,8.2],[0,.85,0],22)`),process.env.P+'a');
g.save(await g.ev(`G.shot(1500,900,[-1.9,1.15,3.2],[-1.9,1.05,0],32)`),process.env.P+'b');
g.save(await g.ev(`G.shot(1500,900,[1.9,1.15,3.2],[1.9,1.05,0],32)`),process.env.P+'c');
say('shot')}

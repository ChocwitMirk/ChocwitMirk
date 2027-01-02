// pictures for the owner: the same people, old and new
import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);const N=process.env.P==='pn';for(let i=0;i<80&&!await g.ev(N?'gcaSkin.on&&gcaBots.prepare()':'gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
const f=(o)=>`gcaFace.clean(${JSON.stringify(o)})`;
const P=[
 [{look:{skin:'#e8b58c',build:-.9,height:1.02,muscle:0}},{hair:'hair-curtains',hairColor:'#5a3a22',top:'top-stripe',bottoms:'bottoms-jeans',shoes:'shoes-white'},{eyes:'almond',brows:'soft',nose:'straight',mouth:'smile'}],
 [{look:{skin:'#c98a5a',build:0,height:1,muscle:0}},{hair:'hair-buzz',hairColor:'#1d1512',top:'top-flannel-blue',bottoms:'bottoms-cargo',shoes:'shoes-red'},{eyes:'almond',brows:'thick',nose:'wide',mouth:'calm',beard:'stubble'}],
 [{look:{skin:'#f0bd92',build:0,height:1.03,muscle:1}},{hair:'hair-pompadour',hairColor:'#2a1c14',top:'top-tank-white',bottoms:'bottoms-black-jeans',shoes:'shoes-white'},{eyes:'almond',brows:'thick',nose:'straight',mouth:'calm',eyeColor:'#3f86b8'}],
 [{look:{skin:'#8a5530',build:1,height:1,muscle:0}},{hair:'hair-afro',hairColor:'#17110d',top:'top-hoodie-grey',bottoms:'bottoms-jeans',shoes:'shoes-white'},{eyes:'sleepy',brows:'soft',nose:'wide',mouth:'smile',beard:'full'}],
 [{female:true,look:{skin:'#f3c6a0',build:0,height:.97,muscle:.3}},{hair:'studio-hair-long_straight',hairColor:'#8a4a25',top:'top-black',bottoms:'bottoms-jeans',shoes:'shoes-white'},{eyes:'up',brows:'arched',nose:'small',mouth:'full',lashes:'long'}],
 [{female:true,look:{skin:'#7c4a2a',build:-.9,height:1,muscle:0}},{hair:'studio-hair-bob',hairColor:'#1d1512',top:'top-polo-pink',bottoms:'bottoms-jorts',shoes:'shoes-white'},{eyes:'almond',brows:'soft',nose:'button',mouth:'smile',lashes:'long'}]];
await g.ev(`{window.B=[];const L=[${P.map(([c,d,fc])=>`{...${JSON.stringify(c)},dd:{costume:'costume-none',jacket:'jacket-none',extras:'extras-none',...${JSON.stringify(d)},face:${f(fc)}}}`).join()}];L.forEach((C,i)=>{const p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;for(let k=0;k<30;k++)p.view.update(1/60,{x:(i-2.5)*.92,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});if(window.gcaSkin)gcaSkin.now(p.model);p.root.updateMatrixWorld(true);gcaBody.set(p.model,null,null);p.root.updateMatrixWorld(true);B.push(p)})}0`);
await g.ev('G.shot(400,200,[0,.95,6.2],[0,.75,0],23)');await new Promise(r=>setTimeout(r,3500));
if(process.env.BG)await g.ev(`G.S.background=new THREE.Color(0x${process.env.BG});0`);
g.save(await g.ev(`G.shot(2400,1000,[0,1.05,6.6],[0,.78,0],21)`),process.env.P+'0');
g.save(await g.ev(`G.shot(2400,1000,[0,1.2,3.1],[0,1.03,0],20)`),process.env.P+'1');say('ok')}

import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);const PP=process.env.P;await g.ev('gcaHome.play();0');
for(let i=0;i<40;i++){await g.ru(4);await new Promise(r=>setTimeout(r,150));if(await g.ev('gcaFarm.F.animals.length>=10&&!!gcaFarm.F.m'))break;}
say('farm',await g.ev(`(()=>{const F=gcaFarm.F;window.FA=F.animals;FA.forEach((a,i)=>{G.S.add(a.root);a.root.visible=true;a.root.position.set((i%5-2)*2,0,i<5?0:-2.8);a.root.rotation.set(0,.6,0);a.body.position.y=0;a.body.rotation.set(0,0,0);});G.S.add(F.m.root);F.m.root.visible=true;F.m.root.position.set(5.8,0,-1);F.m.root.rotation.y=-.2;return FA.map(a=>[a.a.name,a.a.kind,a.a.h,a.a.r,a.legs.length]);})()`));
g.save(await g.ev(`G.shot(1900,800,[0,3.2,11],[.6,.5,-1],27)`),PP+'fa1');
g.save(await g.ev(`G.shot(1500,800,[-2,1.5,5],[-2,.5,-.5],36)`),PP+'fa2');
g.save(await g.ev(`G.shot(1500,800,[2.4,1.5,5],[2.4,.5,-.5],36)`),PP+'fa3');
}

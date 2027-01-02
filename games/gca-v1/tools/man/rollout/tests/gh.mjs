// guns in the hands of a match bot body, in the studio: IDS list; each from two sides
import {PAGE} from './gal.mjs';
export default async(g,say)=>{const E=process.env,ids=(E.IDS||'m4,glock').split(',');
for(let i=0;i<80&&!await g.ev('gcaSkin.on&&gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,150));await g.ev(PAGE);
await g.ev(`window.B=[];for(let i=0;i<${ids.length};i++){const p=gcaBots.body({look:{skin:'#e0a878',muscle:${E.MU||1},build:0},dd:{hair:'hair-buzz',top:'top-tank-white',bottoms:'bottoms-jeans',shoes:'shoes-white'}});G.S.add(p.root);p.root.visible=true;p.root.position.set((i-${(ids.length-1)/2})*${E.SP||1.15},0,0);B.push(p)}0`);
await g.ev(`(async()=>{const ids=${JSON.stringify(ids)};for(let f=0;f<14;f++){B.forEach((p,i)=>{const ry=${E.RY||0},x=p.root.position.x;p.view.update(.03,{x,y:0,z:0,facing:ry,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0,strafe:true});p.root.updateMatrixWorld(true);gcaBots.hold(p,ids[i]);if(p.gunG){G.S.add(p.gunG);p.gunG.visible=true;const dir=new THREE.Vector3(Math.sin(ry),0,Math.cos(ry));const L=gcaGun.carry(p.view,p,ry,new THREE.Vector3(x,1.1,0).addScaledVector(dir,20),${E.UP||1},.03);p.hl=L;gcaBody.set(p.model,L,'grip');}p.root.updateMatrixWorld(true);});}})()`);
say(await g.ev('B.map(p=>[p.hl,gcaSkin.of(p.model).pose])'),await g.ev(`gcaSkin.curl('grip').concat(gcaSkin.curl('cup')).map(q=>q.map(v=>+v.toFixed(2)).join())`));
g.save(await g.ev(`G.shot(${E.W||1900},${E.H||900},${E.CAM||'[-2.2,1.2,3.4],[0,.95,0],26'})`),E.P||'gh');}

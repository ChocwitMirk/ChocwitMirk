import {PAGE} from './gal.mjs';import fs from 'fs';
// old characters next to the same ones moved onto the new man
const SETS={a:['randy','gerald','tony'],b:['flood','mildred','tiffany']};
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(fs.readFileSync('/tmp/w/new/man.js','utf8').replace('const gcaMan =','window.gcaMan =')+';0');await g.ev(fs.readFileSync('/tmp/w/new/skin.js','utf8')+';0');await g.ev('(async()=>{await gcaMan.load();await gcaSkin.load();return 1})()');
const S=SETS[process.env.SET||'a'],st=process.env.ST||'0';
await g.ev(`window.B=[];for(const[i,k]of ${JSON.stringify(S)}.entries())for(const nw of[0,1]){const W=gcaFolk.WHO[k],look={...W.look,build:${process.env.BUILD||0}},C={female:0,look,shirt:W.shirt,dd:{...W.dd,face:gcaFace.clean(W.dd.face)}},p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;p.root.position.set((i*2+nw-2.5)*.95,0,0);p.root.rotation.y=${process.env.RY||0};B.push(p);
if(nw){gcaSkin.put(p.model);p.model.traverse(o=>{if(o.isMesh&&(/^gca-(face|eye|hand)/.test(o.name)||o.name==='Mesh_0'))o.visible=false});p.man=gcaMan.dress(p.model,{skin:look.skin,hair:'none',wear:{}});}}0`);
await new Promise(r=>setTimeout(r,900));
await g.ev(`for(let f=0;f<${+st?40:2};f++)for(const p of B){const r=${+st};p.view.update(.025,{x:p.root.position.x,y:0,z:0,facing:${process.env.RY||0},speed:r,vx:0,vz:r,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(1900,800,[0,1.0,6.2],[0,.7,0],23)`),process.env.P||'sk');}

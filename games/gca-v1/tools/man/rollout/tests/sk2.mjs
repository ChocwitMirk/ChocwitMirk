import {PAGE} from './gal.mjs';import fs from 'fs';
const SETS={a:['randy','gerald','tony','flood'],b:['mildred','tiffany','randy','gerald']};
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(fs.readFileSync('/tmp/w/new/man.js','utf8').replace('const gcaMan =','window.gcaMan =')+';0');await g.ev(fs.readFileSync('/tmp/w/new/skin.js','utf8')+';0');await g.ev('gcaSkin.load()');
const S=SETS[process.env.SET||'a'],BD=JSON.parse(process.env.BUILD||'[-1,-0.4,0,1]'),RY=process.env.RY||0,st=+(process.env.ST||0);
say(JSON.stringify(await g.ev(`(()=>{window.B=[];const out=[];window.gcaDD=__M['gca/dd-src.js'];for(const[i,k]of ${JSON.stringify(S)}.entries()){const W=gcaFolk.WHO[k],fem=/mildred|tiffany/.test(k),b=${JSON.stringify(BD)}[i],look={...W.look,build:0},C={female:0,look,shirt:W.shirt,dd:{...W.dd,...(${process.env.DD||'{}'}),face:gcaFace.clean(W.dd.face)}},p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;p.root.position.set((i-1.5)*1.15,0,0);p.root.rotation.y=${RY};B.push(p);const t=performance.now();
p.man=gcaSkin.put(p.model,{skin:look.skin,build:b,muscle:${process.env.MU||0},female:fem,look:p.info.lk});out.push([k,Math.round(performance.now()-t)+'ms',p.man.type,p.man.parts.body.geometry.index.count/3|0]);}return out})()`)));
await new Promise(r=>setTimeout(r,900));
await g.ev(`for(let f=0;f<${st?40:2};f++)for(const p of B){p.view.update(.025,{x:p.root.position.x,y:0,z:0,facing:${RY},speed:${st},vx:0,vz:${st},vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(1900,900,[0,1.0,5.6],[0,.68,0],23)`),process.env.P||'sk');}

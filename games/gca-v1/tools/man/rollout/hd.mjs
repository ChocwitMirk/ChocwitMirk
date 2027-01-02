import {PAGE} from './gal.mjs';import fs from 'fs';
// heads close up. SET, FACE = json list of face options laid over the people's own
const SETS={a:['randy','gerald','tony','flood'],b:['mildred','tiffany','randy','tiffany']};
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(fs.readFileSync('/tmp/w/new/man.js','utf8').replace('const gcaMan =','window.gcaMan =')+';0');await g.ev(fs.readFileSync('/tmp/w/new/skin.js','utf8')+';0');if(fs.existsSync('/tmp/w/new/face.js'))await g.ev(fs.readFileSync('/tmp/w/new/face.js','utf8')+';0');await g.ev('gcaSkin.load()');
const S=SETS[process.env.SET||'a'],F=JSON.parse(process.env.FACE||'[{},{},{},{}]'),RY=process.env.RY||0;
await g.ev(`(()=>{try{window.B=[];window.gcaDD=__M['gca/dd-src.js'];for(const[i,k]of ${JSON.stringify(S)}.entries()){const W=gcaFolk.WHO[k],ff=${JSON.stringify(F)}[i]||{},fem=ff.female!=null?ff.female:/mildred|tiffany/.test(k),look={...W.look,build:0,height:1},C={female:0,look,shirt:W.shirt,dd:{...W.dd,...(ff.dd||{}),face:gcaFace.clean({...W.dd.face,...ff})}};if(ff.skin)look.skin=ff.skin;const p=gcaBots.body(C);G.S.add(p.root);p.root.visible=true;p.root.position.set((i-1.5)*.52,0,0);p.root.rotation.y=${RY};B.push(p);
p.man=gcaSkin.put(p.model,{skin:look.skin,build:0,muscle:0,female:fem,elder:ff.elder||/gerald|mildred/.test(k),look:p.info.lk,dd:p.info.dd});}}catch(e){console.warn("STACK "+e.stack.slice(0,900))}return 0})()`);
await new Promise(r=>setTimeout(r,1200));
await g.ev(`for(let f=0;f<2;f++)for(const p of B){p.view.update(.025,{x:p.root.position.x,y:0,z:0,facing:${RY},speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(2000,620,[0,1.33,3.1],[0,1.26,0],12.5)`),process.env.P||'hd');}

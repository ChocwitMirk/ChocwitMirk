import {PAGE} from './gal.mjs';import fs from 'fs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{let q=7;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};window.L=gcaBots.deal(4);0}0`);
await g.ev(fs.readFileSync(process.env.MAN||'/tmp/w/new/man.js','utf8').replace('const gcaMan =','window.gcaMan =')+';0');await g.ev(`(async()=>{await gcaMan.load();return 1})()`);
await g.ev(`G.S.background=new THREE.Color(0x5b6070);G.S.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=.55;if(o.isDirectionalLight){o.intensity=2.2;o.position.set(-3.5,6,6);o.shadow.camera.left=-2;o.shadow.camera.right=2;o.shadow.camera.top=2;o.shadow.camera.bottom=-2;o.shadow.camera.updateProjectionMatrix()}if(o.isMesh)o.material.color.set(0x5b6070)});
{const l=JSON.parse(JSON.stringify(L[0]));l.look.build=0;l.look.height=1;Object.assign(l.dd,{costume:'costume-none',hair:'hair-none',top:'gca-top-none',bottoms:'bottoms-briefs',extras:'extras-none',jacket:'jacket-none'});window.B=G.body(l,0,0,0);}0`);
await new Promise(r=>setTimeout(r,500));
await g.ev(`{B.view.update(.016,{x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});window.MAN=gcaMan.dress(B.root,${process.env.WEAR?`{wear:${process.env.WEAR}}`:'{}'});const keep=new Set(Object.values(MAN.parts).concat(MAN.eyes,MAN.extra||[]));B.root.traverse(o=>{if(o.isMesh&&!keep.has(o))o.layers.set(30)});B.root.updateMatrixWorld(true);}0`);
const P=process.env.P||'mn',V=(process.env.VW||'fqsbhi').split('');const sh=async(n,w,h,p,l,f)=>g.save(await g.ev(`G.shot(${w},${h},${JSON.stringify(p)},${JSON.stringify(l)},${f})`),P+n);
const A={f:[560,1016,[0,.80,7],[0,.686,0],11.9],q:[560,1016,[4.5,.8,5.4],[0,.686,0],11.9],s:[560,1016,[7,.8,0],[0,.686,0],11.9],b:[560,1016,[0,.8,-7],[0,.686,0],11.9],h:[800,800,[0,1.15,4],[0,1.196,0],5.56],i:[800,800,[3.2,1.25,2.4],[0,1.2,0],5.6],k:[800,800,[1.6,.7,2],[.3,.55,.05],9],t:[800,800,[1.6,.9,3.2],[.02,.09,.12],8.5],c:[800,800,[0,.9,4],[0,.85,0],7]};
for(const v of V)await sh(v,...A[v]);say('ok',await g.ev('renderer.info.render.triangles'));
}

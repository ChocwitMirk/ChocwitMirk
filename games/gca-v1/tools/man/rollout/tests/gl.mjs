import {PAGE} from './gal.mjs';
// gallery: people of gcaBots in a studio. L = js list of looks; or N random ones with SEED. CAM: pos/look/fov
export default async(g,say)=>{const E=process.env;
for(let i=0;i<80&&!await g.ev('gcaSkin.on&&gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,150));await g.ev(PAGE);
await g.ev(`{let q=${E.SEED||5};Math.random=()=>(q=q*16807%2147483647)/2147483647;window.B=[];0}`);
const ry=+(E.RY||0),st=+(E.ST||0),sp=+(E.SP||1.05);
say(JSON.stringify(await g.ev(`(()=>{const L=${E.L||`gcaBots.deal(${E.N||8})`},t=[];const row=${E.ROW||8};L.forEach((C,i)=>{const t0=Date.now(),p=gcaBots.body(C);if(!p)return t.push('no');G.S.add(p.root);p.root.visible=true;const k=i%row,j=i/row|0,n=Math.min(row,L.length-j*row);p.root.position.set((k-(n-1)/2)*${sp},0,-j*1.8);p.root.rotation.y=${ry};B.push(p);const H=gcaSkin.of(p.model);t.push([Date.now()-t0,H&&H.type.join(),Object.values(H.parts).reduce((a,m)=>a+(m.geometry.index||m.geometry.attributes.position).count/3,0)|0]);});return t})()`)));
await new Promise(r=>setTimeout(r,1200));
await g.ev(`for(let f=0;f<${st?44:3};f++)for(const p of B){p.view.update(.025,{x:p.root.position.x,y:0,z:p.root.position.z,facing:${ry},speed:${st},vx:0,vz:${st},vy:0,grounded:true,airTime:0});}for(const p of B){gcaSkin.now(p.model);gcaBody.set(p.model,null,null);${E.JS||''};p.root.updateMatrixWorld(true);}0`);
g.save(await g.ev(`G.shot(${E.W||1900},${E.H||800},${E.CAM||'[0,1.1,5.6],[0,.74,0],24'})`),E.P||'gl');}

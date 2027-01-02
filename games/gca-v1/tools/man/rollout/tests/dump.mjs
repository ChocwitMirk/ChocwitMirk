import {PAGE} from './gal.mjs';import fs from 'fs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
await g.ev(`{let q=7;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};window.L=gcaBots.deal(4);0}0`);
await g.ev(`{const l=JSON.parse(JSON.stringify(L[0]));l.look.build=0;l.look.height=1;Object.assign(l.dd,{costume:'costume-none',hair:'hair-buzz',top:'gca-top-none',bottoms:'bottoms-briefs',extras:'extras-none',jacket:'jacket-none'});window.B=G.body(l,0,0,0);}0`);
await new Promise(r=>setTimeout(r,800));
await g.ev(`B.view.update(.016,{x:0,y:0,z:0,facing:0,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});B.root.updateMatrixWorld(true);0`);
const o=await g.ev(`{let b=null;B.root.traverse(o=>{if(!b&&o.isSkinnedMesh&&!o.userData.outfit)b=o});const all=[];B.root.traverse(o=>{if(o.isBone||o===b.parent)all.push({n:o.name,p:o.parent&&o.parent.name,t:o.type,w:o.matrixWorld.toArray(),l:[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]})});const V=[],v=new THREE.Vector3();for(let i=0;i<b.geometry.attributes.position.count;i++){b.getVertexPosition(i,v);v.applyMatrix4(b.matrixWorld);V.push(+v.x.toFixed(4),+v.y.toFixed(4),+v.z.toFixed(4))}
const tree=[];B.root.traverse(o=>{let d=0,q=o;while(q&&q!==B.root){d++;q=q.parent}if(!o.isBone)tree.push('  '.repeat(d)+o.type+' '+o.name+' '+(o.geometry?o.geometry.attributes.position.count+'v '+(o.geometry.index?o.geometry.index.count/3:0)+'t':'')+' '+(o.material?[].concat(o.material).map(m=>m.type+':'+m.name).join():''))});
window.__o={bones:all,inv:b.skeleton.boneInverses.map(m=>m.toArray()),names:b.skeleton.bones.map(x=>x.name),bm:b.bindMatrix.toArray(),mw:b.matrixWorld.toArray(),V,I:Array.from(b.geometry.index.array),tree,rend:{tm:renderer.toneMapping,exp:renderer.toneMappingExposure,cs:renderer.outputColorSpace,sh:renderer.shadowMap.type}};0}JSON.stringify(window.__o)`);
fs.writeFileSync('/tmp/w/new/dump.json',o);const j=JSON.parse(o);say(j.names.join(' '));for(const b of j.bones)say(b.n,b.p,b.w.slice(12,15).map(x=>+x.toFixed(3)).join());say(j.tree.join('\n'));say(j.rend);
}

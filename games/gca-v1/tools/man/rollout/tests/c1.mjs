import {PAGE} from './gal.mjs';
// chosen outfits: front and back. W = which set
const SETS={a:[['top-white','bottoms-jeans','extras-none',0],['top-sharkbait','bottoms-track','extras-none',.9],['top-tank-black','bottoms-black-jeans','BANDS',0],['top-flannel','bottoms-cargo','extras-none',-1],['top-grim','bottoms-plaid-pants','CHAIN',1]],
b:[['top-hoodie-grey','bottoms-jeans','extras-none',0],['top-skull','bottoms-plaid-pants','CHAIN',0],['top-none','bottoms-briefs','extras-none',0],['top-ddlogo','bottoms-shorts','BANDS',.6],['gca-top-none','gca-bottoms-none','extras-none',0]]};
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));
const set=SETS[process.env.W||'a'];
say('ex',await g.ev(`DDW.ITEMS.filter(i=>i.slot==='extras').map(i=>i.id+':'+JSON.stringify(i.value)).join(' ')`));
await g.ev(`{let q=+'${process.env.SEED||7}';const R=Math.random;window.RR=R;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647;}}window.B=[];{const L=gcaBots.deal(10),ex=k=>{if(k==='extras-none')return k;const w=k==='BANDS'?'bands':'goldchain';return DDW.ITEMS.find(i=>i.slot==='extras'&&i.value&&i.value[w]).id};${JSON.stringify(set)}.forEach(([t,b,x,f],i)=>{for(const k of [0,1]){const l=JSON.parse(JSON.stringify(L[i]));l.look.build=f;l.look.height=1;Object.assign(l.dd,{costume:'costume-none',hair:'hair-buzz',top:t,bottoms:b,extras:ex(x),jacket:'${process.env.J||'jacket-none'}'});if(!DDW.ITEM[l.dd.hair])l.dd.hair='hair-bald';B.push(G.body(l,(i-2)*.95,k?-50:0,k?Math.PI:.12*(i%3-1)));}});}0`);
await new Promise(r=>setTimeout(r,1500));
await g.ev(`for(const p of B){p.view.update(.016,{x:p.root.position.x,y:0,z:p.root.position.z,facing:p.root.rotation.y,speed:0,vx:0,vz:0,vy:0,grounded:true,airTime:0});p.root.updateMatrixWorld(true);}0`);
const P=process.env.P;
g.save(await g.ev(`G.shot(1900,800,[0,.85,5.2],[0,.62,0],23)`),P+'f');
g.save(await g.ev(`B.forEach((p,i)=>{if(i%2===0)p.root.visible=false});G.shot(1900,800,[0,.85,-44.8],[0,.62,-50],23)`),P+'b');if(process.env.Z){await g.ev('B.forEach((p,i)=>p.root.visible=true);0');for(const [n,x,y,d] of JSON.parse(process.env.Z))g.save(await g.ev(`G.shot(1000,700,[${x},${y+.08},${d}],[${x},${y},0],24)`),P+n);}say('shot')}

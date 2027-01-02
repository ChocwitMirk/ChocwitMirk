import {PAGE} from './gal.mjs';import fs from 'fs';
export default async(g,say)=>{await g.ev(PAGE);await g.evaluate(c=>{const s=document.createElement('script');},0);
await g.ev(`(async()=>{const r=await fetch('/tmp-animals.bin');0})()`);
if(!await g.ev('!!window.gcaBeasts'))await g.ev('window.gcaBeasts=(0,eval)?undefined:0;0');
const MOD=fs.readFileSync('/tmp/w/beasts.js','utf8').replace(/const gcaBeasts =/,'window.gcaBeasts =').replace('window.gcaBeasts = gcaBeasts;','');
if(!await g.ev('!!window.gcaBeasts'))await g.ev(MOD+';0');
await g.ev('gcaBeasts.load().then(()=>0)');
const L=(process.env.L||'husky,beagle,corgi,golden,dalmatian,bulldog').split(','),gap=+(process.env.GAP||.95);
await g.ev(`window.Z=[];${JSON.stringify(L)}.forEach((n,i,l)=>{const [k,c]=n.split(':'),s=gcaBeasts.spec(k),A=gcaBeasts.make(k,s.coats&&s.coats[+c||0]);A.g.position.set((i-(l.length-1)/2)*${gap},0,0);A.g.rotation.y=${process.env.RY||.75};G.S.add(A.g);Z.push(A);});0`);
const ms=(process.env.M||'stand').split(',');for(const m of ms){const [mode,sp]=m.split('@');await g.ev(`for(const A of Z)for(let i=0;i<${process.env.N||97};i++)gcaBeasts.step(A,1/60,{mode:'${mode}',sp:${+sp||0},look:${process.env.LOOK||'[0,0]'}});0`);
const W=+(process.env.W||1800),H=+(process.env.HH||640),c=(process.env.CAM||'0,.75,5.2,0,.3,0,22').split(',').map(Number);
g.save(await g.ev(`G.shot(${W},${H},[${c.slice(0,3)}],[${c.slice(3,6)}],${c[6]})`),(process.env.P||'b')+'_'+m.replace('@',''));}
say('tris',await g.ev('Z.map(a=>a.m.geometry.index.count/3)'));}

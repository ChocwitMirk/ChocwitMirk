import {PAGE} from './gal.mjs';
export default async(g,say)=>{await g.ev(PAGE);for(let i=0;i<60&&!await g.ev('gcaBots.prepare()');i++)await new Promise(r=>setTimeout(r,200));await g.ev(`{let q=7;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};window.L=gcaBots.deal(4);0}0`);say(JSON.stringify(await g.ev('L')));say(JSON.stringify(await g.ev('gcaFace.clean({})')))}

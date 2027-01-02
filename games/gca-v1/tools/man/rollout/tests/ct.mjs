import mn from './mn.mjs';
export default async(g,say)=>{process.env.VW='';await mn(g,say);const P='ct';
const S={back:[[-.6,1.0,-3.5],[0,.8,0],8.5],front:[[.8,.9,3.5],[0,.72,0],9],hem:[[1.4,.5,2.4],[.2,.14,.06],10]};
for(const k in S)g.save(await g.ev(`G.shot(900,900,...${JSON.stringify(S[k])})`),P+k);say('ok')}

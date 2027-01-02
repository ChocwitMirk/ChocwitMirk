import mn from './mn.mjs';
export default async(g,say)=>{process.env.VW='';await mn(g,say);const P=process.env.P||'cl';
const S={hair:[[1.2,1.75,2.6],[0,1.25,0],7.2],back:[[-1.0,1.5,-3],[0,1.22,0],7.2],face:[[0,1.2,4],[0,1.16,0],3.4],thigh:[[-3,.6,1.2],[-.17,.4,0],8],blade:[[-1.5,1.2,-3],[-.1,.9,0],7],shoe:[[1.5,.7,2.2],[.25,.08,.13],8.5]};
for(const k in S)g.save(await g.ev(`G.shot(900,900,...${JSON.stringify(S[k])})`),P+k);say('ok')}

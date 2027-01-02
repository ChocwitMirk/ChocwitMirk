export default async(g,say)=>{const s=await g.ev(`JSON.stringify(globalThis.__D||0)`);const fs=await import('fs');fs.writeFileSync('/tmp/w/wt.json',s);say(s.length)}

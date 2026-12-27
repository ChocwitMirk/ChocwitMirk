import {startTunnel} from '/home/user/chocwitmirk/server/tools/tunnel.mjs';
import {spawn} from 'node:child_process';
let n=0; const seen=new WeakMap(); const tun=await startTunnel({to:'http://localhost:7171',port:7272,who:(r)=>{if(!seen.has(r.socket))seen.set(r.socket,`203.0.113.${1+n++%200}`);return seen.get(r.socket);}});
const run=(...a)=>new Promise(d=>{const p=spawn('node',['--disable-warning=ExperimentalWarning','tools/bots/index.mjs','--url','http://localhost:7272','--count','10','--seconds','40',...a],{cwd:'/home/user/chocwitmirk/server',stdio:'inherit'});p.on('exit',c=>{console.log('== exit',c,a.join(' '));d();});});
await run();
console.log(JSON.stringify(await (await fetch('http://localhost:7171/api/info')).json())); process.exit(0);

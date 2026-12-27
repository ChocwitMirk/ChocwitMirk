import {spawn} from 'node:child_process';
await Promise.all(['0','1'].map(FAST=>new Promise(d=>{let o='';const p=spawn('node',['/tmp/web2.cjs'],{env:{...process.env,FAST,STOP:'0'}});p.stdout.on('data',x=>o+=x);p.stderr.on('data',x=>o+=x);p.on('exit',()=>{console.log('== FAST',FAST);console.log(o);d();});})));

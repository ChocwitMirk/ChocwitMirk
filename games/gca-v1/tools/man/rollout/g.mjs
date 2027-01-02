// node g.mjs <html> <scriptfile> : boots one game, runs script with {ev,run,shot}
import fs from 'fs';import p from 'puppeteer-core';
const [,,HTML,SCR]=process.argv,ROOT='/home/user/chocwitmirk/',mime={js:'text/javascript',html:'text/html',webp:'image/webp',png:'image/png',jpg:'image/jpeg',css:'text/css',json:'application/json'};
const b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--disable-dev-shm-usage'],protocolTimeout:170000});
const log=[];const g=await b.newPage();await g.setViewport({width:1280,height:720});
g.on('pageerror',e=>log.push('PAGEERR '+e.message));g.on('console',m=>{if(['error','warn','warning'].includes(m.type())&&!/Failed to load|404/.test(m.text()))log.push(m.text().slice(0,400));});
await g.setRequestInterception(true);g.on('request',r=>{const u=new URL(r.url()),send=(f,t)=>fs.existsSync(f)&&fs.statSync(f).isFile()?r.respond({status:200,contentType:mime[f.split('.').pop()]||'application/octet-stream',headers:{'access-control-allow-origin':'*'},body:t?t(fs.readFileSync(f,'utf8')):fs.readFileSync(f)}):r.respond({status:404,body:''});
 if(u.host==='g.test'){let f=decodeURIComponent(u.pathname);if(f.endsWith('/'))f+='index.html';return f==='/games/gca-v1/index.html'?send(HTML,h=>{const k=h.lastIndexOf('requestAnimationFrame(frame);');return h.slice(0,k)+'window.__T={ev:c=>eval(c),step(n,draw){const r=renderer.render;if(!draw)renderer.render=()=>{};try{for(let i=0;i<n;i++){if(draw&&i===n-1)renderer.render=r;window.__now+=1000/60;frame(window.__now);}}finally{renderer.render=r;}}};'+h.slice(k);}):send(ROOT+f);}
 if(u.host==='cdn.jsdelivr.net'&&u.pathname.startsWith('/npm/three@0.160.0/'))return send('/tmp/w/node/node_modules/three/'+u.pathname.slice(19));
 if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();r.abort();});
await g.evaluateOnNewDocument(()=>{window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=()=>0;});
const T0=Date.now(),say=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(0)+'s',...a.map(x=>typeof x==='string'?x:JSON.stringify(x)));
const kill=setTimeout(async()=>{console.log('TIMEOUT',log.slice(0,20));await b.close();process.exit(1);},280000);
g.ev=c=>g.evaluate(async c=>{const v=await window.__T.ev(c);return v===undefined?null:v;},c);
g.ru=(n,d)=>g.evaluate(async(n,d)=>{for(let i=0;i<n;i++){__T.step(1,d&&i===n-1);if(i%4===3)await new Promise(r=>setTimeout(r,0));}},n,d);
g.save=(u,f)=>fs.writeFileSync('/tmp/w/shots/'+f+'.jpg',Buffer.from(u.split(',')[1],'base64'));
try{await g.goto('http://g.test/games/gca-v1/',{waitUntil:'domcontentloaded'});
await g.waitForFunction(()=>window.__T&&__T.ev('!!(world&&hero.loaded)'),{timeout:120000,polling:200});say('loaded');
await (await import(SCR)).default(g,say);}catch(e){console.log('ERR',e.message);}
console.log('log',[...new Set(log)].slice(0,15));clearTimeout(kill);await b.close();process.exit(0);

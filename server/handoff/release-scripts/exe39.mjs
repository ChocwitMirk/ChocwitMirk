import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/tmp/x.js')('playwright');
const t0=Date.now(), log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+'s',...a);
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests'] });

const base=`http://localhost:${process.env.PORT}/`, wait=(ms)=>new Promise(r=>setTimeout(r,ms)), errs=[];
const until=async(what,fn,ms=12000)=>{const t=Date.now();for(;;){let v;try{v=await fn();}catch(e){v=null;until.e=e;}if(v){log('OK  ',what,typeof v==='object'?JSON.stringify(v).slice(0,260):v===true?'':String(v).slice(0,260));return v;}if(Date.now()-t>ms){log('FAIL',what,until.e?until.e.message.slice(0,200):'');until.e=null;return null;}await wait(150);}};
async function person(name,voc){
  const j=async(m,q,b,t)=>{const r=await fetch(base+q,{method:m,body:JSON.stringify(b),headers:t?{Authorization:'Bearer '+t}:{}});const x=await r.json();if(!r.ok)throw Error(JSON.stringify(x));return x;};
  const account='exe_'+name.toLowerCase(),password='longpass-exe'; const {token}=await j('POST','api/login',{account,password,serverPassword:process.env.JOIN}); 
  const p=await (await b.newContext({viewport:{width:480,height:270}})).newPage();
  p.on('pageerror',e=>errs.push(name+' PAGE '+e.message.slice(0,300)+(e.stack||'').slice(0,300))); p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GL|GPU|THREE/.test(m.text()))errs.push(name+' '+m.text().slice(0,200));});
  await p.route(/^https:\/\//,(r)=>{ const u=r.request().url(); let f=null,m=/npm\/three@0\.160\.0\/(.*?)(\?|$)/.exec(u); if(m) f='/tmp/cdn/three/package/'+m[1]; m=/npm\/peerjs@1\.5\.4\/(.*?)(\?|$)/.exec(u); if(m) f='/tmp/cdn/peer/package/'+m[1]; return f&&fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.abort(); });
  await p.route(base, async (r)=>{ const res=await r.fetch(); let t=await res.text(); t=t.replace("window.__lab = {","window.__T = { build, input, item:(id)=>itemById(id), world:()=>world, runes, get kit(){return 0}, craftDo:()=>craftDo(), openCraft:()=>openCraft(), craftUI, CRAFT, craftItem:(r)=>craftItem(r), upgradeItem:(q)=>upgradeItem(q), closeCraft:()=>closeCraft(), get lev(){return lev}, sup, phx, bridgesHere, get kaz(){return kazChests}, get quest(){return questChests}, get areaKey(){return areaKey}, combat, MOVES, creatures, magic, castSpell:(x)=>castSpell(x), useRuneNow:(r)=>useRuneNow(r), RUNES, party:(a)=>onPartyAction(a), partyHtml:()=>partyHtml(), interaction:()=>interaction(), get mount(){return mount}, mountEnd:(q)=>mountEnd(q), petList:()=>petList(), rig, aim:(x,z)=>{ctrl.facing=Math.atan2(x-ctrl.pos.x,z-ctrl.pos.z);rig.yaw=ctrl.facing;combat.facing=ctrl.facing;}, draw:(on)=>{ const r=renderer; r.__r=r.__r||r.render; r.render=on?r.__r:()=>{}; }, get net(){return net}, inv, invUI, npcs, carry, ctrl, hud, health, takeWorldItem:(o)=>takeWorldItem(o), useItem:(i,it)=>useItem(i,it), toggleInventory, stand:(x,z,f)=>{ctrl.reset({x,y:world.surfaceAt(x,z,ctrl.pos.y+2).h,z},f||0);prev=ctrl.snapshot();} };\nwindow.__lab = {"); const h={...res.headers()}; delete h['content-encoding']; delete h['content-length']; r.fulfill({status:200,headers:h,body:t}); });
  await p.goto(base,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForFunction(()=>window.__T&&__T.net,null,{timeout:90000});
  await p.evaluate(()=>__T.draw(false));
  const click=(s)=>p.evaluate(q=>document.querySelector(q).click(),s),fill=(s,v)=>p.evaluate(([q,x])=>{const e=document.querySelector(q);e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));},[s,v]);
  await click('[data-act=enter]'); await p.waitForSelector('#home input[name=account]',{timeout:30000}); await fill('#home input[name=account]',account); await fill('#home input[name=password]',password); log(name,'join box shown',await p.evaluate(()=>!document.querySelector('#home [data-join]').hidden)); await fill('#home input[name=join]',process.env.JOIN); await click('#home .ol form button[type=submit]');
  await p.waitForSelector('#home li button',{timeout:30000}); await click('#home .ol form button[type=submit]');
  await p.waitForFunction(()=>__T.net.on,null,{timeout:120000}); log(name,'in the world'); await p.evaluate(()=>{window.__toasts=[];const t=__T.hud.toast;__T.hud.toast=function(m,...a){__toasts.push(String(m));return t.call(this,m,...a);};});
  const o={name,p,ev:(f,a)=>p.evaluate(f,a),toasts:()=>p.evaluate(()=>__toasts.splice(0))}; 
  o.shot=async(n)=>{await p.evaluate(()=>__T.draw(true));await wait(2500);await p.screenshot({path:`/tmp/duo_${n}.jpg`,type:'jpeg',quality:80,timeout:60000}).catch(e=>log('shot',e.message.slice(0,60)));await p.evaluate(()=>__T.draw(false));};
  o.goto=(q)=>p.evaluate(q=>__T.net.request({t:'chat',ch:'say',text:'/goto '+q}),q);
  return o;
}
try {
  const {startTunnel}=await import('/home/user/chocwitmirk/server/tools/tunnel.mjs'); const tun=await startTunnel({to:'http://localhost:7171',port:7272,who:()=>'203.0.113.7'});





  const [A,B]=await Promise.all([person('Anna'),person('Bertil')]);
  const st=(o)=>o.ev(()=>{const I=__T.inv,L=I.L;return {area:__T.areaKey,x:Math.round(__T.ctrl.pos.x),z:Math.round(__T.ctrl.pos.z),lvl:I.level,exp:L.exp,gold:I.gold,skills:JSON.stringify([L.attackSkill,L.mlvl,L.skills]),bag:L.bag.join(),stack:JSON.stringify(L.stack),equip:JSON.stringify(L.equip),chest:JSON.stringify(I.data?.chest),house:__T.build.pieces.map(p=>p.tier+' '+p.kind).sort().join()};});
  await wait(3000); const now={a:await st(A),b:await st(B)}; fs.writeFileSync('/tmp/state-'+process.env.TAG+'.json',JSON.stringify(now,null,1)); log(process.env.TAG,await (await fetch(base+'api/info')).text().then(t=>t.slice(0,200)),JSON.stringify(now));
  const near=(o)=>o.ev(()=>{const p=__T.ctrl.pos;return (__T.creatures.list||[]).filter(c=>!c.dead&&!/^Sleeping|Rabbit|Chicken|Deer|Sheep|Pig|Bird|Cow/.test(c.kind)).map(c=>({nid:c.nid??c.netId??c.mirror?.nid,k:c.kind,hp:c.hp,x:c.root.position.x,y:c.root.position.y,z:c.root.position.z,d:Math.hypot(c.root.position.x-p.x,c.root.position.z-p.z)})).sort((a,b)=>a.d-b.d)[0];});
  const post=async(u,b)=>{const r=await fetch(base+u,{method:'POST',body:JSON.stringify(b)});return r.status+' '+((await r.json()).message||'ok');};
  log('no join password:',await post('api/login',{account:'exe_anna',password:'longpass-exe'})); log('wrong one:',await post('api/register',{account:'friend_1',password:'longpass-exe',serverPassword:'nope'})); log('new friend:',await post('api/register',{account:'friend_1',password:'longpass-exe',serverPassword:process.env.JOIN}));
  log('login from the old version:',(await fetch(base+'api/characters',{headers:{Authorization:'Bearer '+fs.readFileSync('/tmp/oldtoken','utf8')}})).status);
  log('at home, without the tunnel:',(await fetch('http://localhost:7171/api/info')).status,(await fetch('http://localhost:7171/')).status);
  await B.p.keyboard.press('Escape'); await A.p.keyboard.press('Escape'); await B.p.setViewportSize({width:640,height:400}); await B.goto('rookgaard -120 -160'); await wait(6000); await B.p.keyboard.press('Escape'); await wait(800);
  const e0=await B.ev(()=>__T.inv.L.exp); let n=0; for(;n<40&&await B.ev(()=>__T.inv.L.exp)===e0;n++){const c=await near(B);if(!c)break;await B.ev(q=>__T.aim(q.x,q.z),c);if(c.d>2.2)await B.goto(`rookgaard ${(c.x+0.9).toFixed(1)} ${c.z.toFixed(1)} ${c.y.toFixed(1)}`);await B.p.mouse.move(320,200);await B.p.mouse.down();await wait(120);await B.p.mouse.up();await wait(600);} log('swings',n,'exp',await B.ev(()=>__T.inv.L.exp)-e0);
  await A.ev(()=>{window.__old=__T.net.ws;}); tun.cut(); await until('line cut in the tunnel',()=>A.ev(()=>!__T.net.on)); await until('back by herself',()=>A.ev(()=>__T.net.on&&__T.net.ws!==__old),40000);
  await A.p.close(); await B.p.close(); await wait(2500);
} catch(e){log('FAILED',e.stack.slice(0,700));}
console.log('errors:',[...new Set(errs)].slice(0,14)); await b.close(); process.exit(0);

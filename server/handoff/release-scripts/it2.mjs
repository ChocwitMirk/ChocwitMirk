import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/tmp/x.js')('playwright');
const S='/home/user/chocwitmirk/server/';
const { change, inventoryOf } = await import(S+'src/inventory.mjs');
const main = await import(S+'src/main.mjs');
const dir = fs.mkdtempSync('/tmp/llsrv-');
fs.writeFileSync(dir+'/server.ini', fs.readFileSync(S+'server.example.ini','utf8').replace(/^start_area.*$/m,'start_area = rookgaard'));
const { ctx } = await main.run({ home: dir });
const t0=Date.now(), log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+'s',...a);
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests'] });
const p = await (await b.newContext({ viewport:{width:640,height:360} })).newPage(); const errs=[];
p.on('pageerror',(e)=>errs.push('PAGE '+e.message.slice(0,300))); p.on('console',(m)=>{ if(m.type()==='error') errs.push(m.text().slice(0,200)); });
await p.route(/^https:\/\//,(r)=>{ const u=r.request().url(); let f=null,m=/npm\/three@0\.160\.0\/(.*?)(\?|$)/.exec(u); if(m) f='/tmp/cdn/three/package/'+m[1]; m=/npm\/peerjs@1\.5\.4\/(.*?)(\?|$)/.exec(u); if(m) f='/tmp/cdn/peer/package/'+m[1];
  return f&&fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.abort(); });
const base=process.env.URL_||'http://localhost:7171/';
await p.route(base, async (r)=>{ const res=await r.fetch(); let t=await res.text(); t=t.replace("window.__lab = {","window.__T = { draw:(on)=>{ const r=renderer; r.__r=r.__r||r.render; r.render=on?r.__r:()=>{}; }, get net(){return net}, inv, invUI, npcs, carry, ctrl, hud, health, takeWorldItem:(o)=>takeWorldItem(o), useItem:(i,it)=>useItem(i,it), toggleInventory, stand:(x,z,f)=>{ctrl.reset({x,y:world.surfaceAt(x,z,ctrl.pos.y+2).h,z},f||0);prev=ctrl.snapshot();} };\nwindow.__lab = {"); const h={...res.headers()}; delete h['content-encoding']; delete h['content-length']; r.fulfill({status:200,headers:h,body:t}); });
const shot=async(n)=>{ if(process.env.NOSHOT) return; await T(()=>window.__T&&__T.draw(true)).catch(()=>{}); await wait(1500); await shot0(n); await T(()=>window.__T&&__T.draw(false)).catch(()=>{}); };
const shot0=(n)=>p.screenshot({path:`/tmp/it_${n}.jpg`,type:'jpeg',quality:80,timeout:60000}).catch((e)=>log('shot',e.message.slice(0,80)));
const wait=(ms)=>p.waitForTimeout(ms);
const T=(f,a)=>p.evaluate(f,a);
const state=()=>T(()=>{const {inv,npcs,carry,hud}=__T; return {bag:inv.L.bag,stack:inv.L.stack,equip:inv.L.equip,chest:inv.data.chest,gold:inv.gold,bank:inv.bank,ground:carry.objs.filter(o=>o.gid!==undefined).map(o=>[o.gid,o.item,o.n]),talk:npcs.talking&&npcs.talking.name,words:npcs.words,shopping:npcs.shopping,log:(npcs.log||[]).slice(-2).map(l=>l.who+': '+l.text),toast:document.querySelector('#toast')?.textContent}});
const srv=()=>{const s=[...ctx.players.values()][0],i=inventoryOf(ctx,s);return {bag:i.L.bag,stack:i.L.stack,equip:i.L.equip,chest:i.data.chest}};
const same=async(n)=>{let a,z,ok;for(let k=0;k<12;k++){a=await state();z=srv(); ok=['bag','equip','chest'].every(k=>JSON.stringify(a[k])===JSON.stringify(z[k]))&&JSON.stringify(a.stack||{})===JSON.stringify(z.stack||{}); if(ok)break; await wait(300);} log(ok?'OK  ':'DIFF',n,JSON.stringify(a),ok?'':JSON.stringify(z));return a;};
try {
  await p.goto(base,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForSelector('[data-act=enter]',{state:'visible',timeout:90000});
  const click=(s)=>T((q)=>document.querySelector(q).click(),s), fill=(s,v)=>p.evaluate(([q,x])=>{const e=document.querySelector(q);e.value=x;e.dispatchEvent(new Event('input',{bubbles:true}));},[s,v]);
  const word=Array.from({length:6},()=>String.fromCharCode(97+Math.random()*26|0)).join('');
  await click('[data-act=enter]'); await p.waitForSelector('[data-go=register]',{timeout:60000}); await click('[data-go=register]');
  await fill('#home input[name=account]','w_'+word); await fill('#home input[name=password]','longpass-'+word); await fill('#home input[name=again]','longpass-'+word); await click('#home .ol form button[type=submit]');
  await p.waitForSelector('#home input[name=name]',{timeout:30000}); await fill('#home input[name=name]','Web '+word); await click('#home .ol form button[type=submit]');
  await p.waitForSelector('#home li button',{timeout:30000}); await click('#home .ol form button[type=submit]');
  await p.waitForFunction(()=>window.__T&&__T.net&&__T.net.on,null,{timeout:120000}); log('in the world'); await T(()=>__T.draw(false)); await wait(1500); await same('fresh');
  const s=[...ctx.players.values()][0], give=(l)=>change(ctx,[s],()=>{const i=inventoryOf(ctx,s); i.L.exp=20000; i.L.equip.pack=1988; for(const [a,n] of l) if(!i.give(a,n)) log('give failed',a);});
  give([[2148,100],[2152,20],[2376,1],[2666,5],[7618,3],[2544,50]]); await wait(900); await same('server gave things');
  { const near=(await import(S+'src/world/index.mjs'))&&ctx.world.spawnPoint('rookgaard'); }
  log('chest: ',JSON.stringify(await T(()=>{__T.inv.toChest(0);})));await wait(500);await same('chest away from depot');
  // connection lost and made again
  await T(()=>__T.net.ws.close()); await wait(6000); log('again', await T(()=>__T.net.on)); await same('after reconnect'); await T(()=>__T.inv.equipFromBag(__T.inv.L.bag.indexOf(2376))); await wait(500); await same('still works');
} catch(e){ log('FAILED',e.stack.slice(0,600)); await shot('fail'); }
console.log('errors:',[...new Set(errs)].slice(0,12)); await b.close(); process.exit(0);
